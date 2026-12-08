// v0.9.3 rental desk: phone/desktop shots of the desk, the panel (EN/PT) and the delivery simulation at chosen times.
// node tools/rental-shots.mjs   env: BASE, OUT, TAG, TIMES=2,8,.. , DESK=1, LANGX=en|pt, PANEL=1
import fs from 'fs';
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8861/', OUT = process.env.OUT || 'screens/v093-rental', TAG = process.env.TAG || 'x';
const LANGX = process.env.LANGX || 'en', phone = !process.env.DESK; fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await ctx.addInitScript(() => { const st = { calls: 0 }; window.__perf = st; const wrap = (P) => { for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[fn]; if (o) P[fn] = function (...a) { st.calls++; return o.apply(this, a); }; } }; if (window.WebGL2RenderingContext) wrap(WebGL2RenderingContext.prototype); if (window.WebGLRenderingContext) wrap(WebGLRenderingContext.prototype); });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('console: ' + m.text()); });
await page.goto(BASE + 'index.html?nocards&' + (process.env.Q || '') + '_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector(`#landing button[data-l="${LANGX}"]`, { timeout: 150000 }); await page.click(`#landing button[data-l="${LANGX}"]`);
await page.waitForFunction(() => window.__showroom && window.__showroom.S.ui === 'free' && document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.click('#jFree'); await page.waitForTimeout(800);
const calls = (ms = 1200) => page.evaluate((ms) => new Promise((ok) => { const p = window.__perf; let f = 0; const c0 = p.calls, s = performance.now(); const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else ok(Math.round((p.calls - c0) / f)); }; requestAnimationFrame(step); }), ms);
await page.evaluate(() => { __showroom.setMuted(true); __showroom.teleportTo('rental'); });
await page.waitForFunction(() => __showroom.S.preset === 'rental' && __showroom.S.ui === 'free', null, { timeout: 120000 }); await page.waitForTimeout(2500);
console.log('desk calls', await calls());
await page.screenshot({ path: `${OUT}/${TAG}-desk.png` });
if (process.env.PANEL) { await page.evaluate(() => __showroom.openPanel('rental')); await page.waitForTimeout(1200); await page.screenshot({ path: `${OUT}/${TAG}-panel-${LANGX}.png` }); await page.evaluate(() => { const b = document.getElementById('panelBody'); const h = [...b.querySelectorAll('*')].find((e) => /^(How the rental works|Como funciona o aluguer)/i.test((e.textContent || '').trim().slice(0, 40))); if (h) h.scrollIntoView({ block: 'start' }); else b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/${TAG}-panel-how-${LANGX}.png` }); console.log('panel', JSON.stringify(await page.evaluate(() => document.getElementById('panelBody').innerText.slice(0, 1400)))); await page.evaluate(() => __showroom.closePanel()); await page.waitForTimeout(800); }
if (process.env.TIMES) {
  await page.evaluate(() => __showroom.startStory('rental')); await page.waitForTimeout(1500);
  for (const T of process.env.TIMES.split(',').map(Number)) { await page.evaluate((T) => { __showroom.SP.paused = true; __showroom.SP.T = T; }, T); await page.waitForTimeout(1600);
    const c = await calls(900); console.log('T' + T, 'calls', c, JSON.stringify(await page.evaluate(() => document.getElementById('caption')?.innerText))); await page.screenshot({ path: `${OUT}/${TAG}-T${String(T).padStart(2, '0')}.png` }); }
  await page.evaluate(() => __showroom.endStory && __showroom.endStory()); await page.waitForTimeout(1500);
}
console.log('errs', errs.join(' | '));
await b.close();
