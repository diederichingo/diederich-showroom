// temporary v0.9.2 probe: house design wall screen + "show an example" story steps. node tools/_anim092.mjs
import fs from 'fs';
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/', OUT = process.env.OUT || 'screens/v092/probe', TAG = process.env.TAG || 'after';
const phone = !process.env.DESK; fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await ctx.addInitScript(() => { const st = { calls: 0 }; window.__perf = st; const wrap = (P) => { for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[fn]; if (o) P[fn] = function (...a) { st.calls++; return o.apply(this, a); }; } }; if (window.WebGL2RenderingContext) wrap(WebGL2RenderingContext.prototype); if (window.WebGLRenderingContext) wrap(WebGLRenderingContext.prototype); });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector('#landing button[data-l="en"]'); await page.click('#landing button[data-l="en"]');
await page.waitForFunction(() => window.__showroom && window.__showroom.S.ui === 'free' && document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.click('#jFree'); await page.waitForTimeout(800);
await page.evaluate(() => { __showroom.setMuted(true); __showroom.teleportPose({ x: -13.0, z: -22.5, yaw: -Math.PI / 2, pitch: 0.05 }, 'design'); });
await page.waitForTimeout(4000);
const calls = (ms = 1500) => page.evaluate((ms) => new Promise((ok) => { const p = window.__perf; let f = 0; const c0 = p.calls, s = performance.now(); const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else ok(Math.round((p.calls - c0) / f)); }; requestAnimationFrame(step); }), ms);
console.log('wall', JSON.stringify(await page.evaluate(() => (__showroom.animScreen && __showroom.animScreen()))), 'calls', await calls());
await page.screenshot({ path: `${OUT}/${TAG}-wall.png` });
if (process.env.TIMES) for (const u of process.env.TIMES.split(',')) { await page.evaluate((u) => { const s = __showroom.W.anim.screen; s.setStory({ u: +u, cam: 'orbit', t: 3 }); }, u); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/${TAG}-u${u}.png` }); }
await page.evaluate(() => __showroom.W.anim.screen && __showroom.W.anim.screen.setStory(null));
await page.evaluate(() => __showroom.startStory('animation'));
await page.waitForTimeout(1500);
for (const T of [2, 7, 13, 19, 25]) { await page.evaluate((T) => { __showroom.SP.T = T; }, T); await page.waitForTimeout(1800);
  const st = await page.evaluate(() => ({ T: +__showroom.SP.T.toFixed(1), ui: __showroom.S.ui, scr: (__showroom.animScreen && __showroom.animScreen()), sceneKids: __showroom.W.scene.children.length }));
  console.log('T' + T, JSON.stringify(st), 'calls', await calls(1000)); await page.screenshot({ path: `${OUT}/${TAG}-T${T}.png` }); }
await page.evaluate(() => __showroom.endStory && __showroom.endStory()); await page.waitForTimeout(1500);
console.log('after end', JSON.stringify(await page.evaluate(() => ({ ui: __showroom.S.ui, scr: (__showroom.animScreen && __showroom.animScreen()) }))));
console.log('errs', errs.join(' | '));
await b.close();
