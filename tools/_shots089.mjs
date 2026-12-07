// temporary: v0.8.9 screenshots. node tools/_shots089.mjs [only]
import fs from 'fs';
import { launch } from './pw.mjs';
const dir = 'screens/v089'; fs.mkdirSync(dir, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await launch();
async function startLayout(vp, lang, name, extra = {}) {
  const ctx = await b.newContext(Object.assign({ viewport: vp, deviceScaleFactor: 2, isMobile: vp.width < 700, hasTouch: vp.width < 700 }, extra)); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector(`#landing button[data-l="${lang}"]`, { timeout: 90000 });
  await page.click(`#landing button[data-l="${lang}"]`);
  await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show') && window.__showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${dir}/${name}.png`, timeout: 60000, animations: 'disabled' });
  const m = await page.evaluate(() => { const r = (id) => { const e = document.querySelector(id); const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }; return { box: r('#journeyPick .jbox'), brand: r('#brand'), chips: [...document.querySelectorAll('.jChip')].map((c) => { const q = c.getBoundingClientRect(); return [c.dataset.k || 'all', Math.round(q.width), Math.round(q.height), q.bottom <= innerHeight, c.scrollWidth > c.clientWidth + 1]; }), vw: innerWidth, vh: innerHeight }; });
  console.log(name, JSON.stringify(m), errs.join('|'));
  return { ctx, page };
}
const only = process.argv[2];
if (!only || only === 'start') {
  for (const [vp, tag] of [[{ width: 412, height: 860 }, 'p412'], [{ width: 360, height: 740 }, 'p360']]) for (const l of ['en', 'pt']) { const { ctx } = await startLayout(vp, l, `start-${tag}-${l}`); await ctx.close(); }
  const { ctx } = await startLayout({ width: 1280, height: 720 }, 'en', 'start-desktop-en'); await ctx.close();
}
if (!only || only === 'room') {
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const page = await ctx.newPage();
  const { bootShowroom } = await import('./pw.mjs');
  const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
  await page.evaluate(() => __showroom.teleportTo('hall')); await page.waitForTimeout(3500);
  await page.screenshot({ path: `${dir}/badge-room-hall-p.png`, timeout: 60000, animations: 'disabled' });
  await page.click('#brandBoard'); await page.waitForFunction(() => __showroom.S.panel === 'board', null, { timeout: 8000 }); await page.waitForTimeout(900);
  await page.screenshot({ path: `${dir}/board-open-p.png`, timeout: 60000, animations: 'disabled' });
  await page.click('#bdClose'); await page.waitForTimeout(600);
  await page.evaluate(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); }); await page.evaluate(() => __showroom.teleportTo('platform')); await page.waitForTimeout(3500);
  await page.screenshot({ path: `${dir}/badge-room-platform-pt-p.png`, timeout: 60000, animations: 'disabled' });
  await page.tap('#brandBoard'); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${dir}/board-open-pt-p.png`, timeout: 60000, animations: 'disabled' });
  console.log('room errs', JSON.stringify(logs.filter((l) => /PAGEERR/.test(l))));
  await ctx.close();
  const c2 = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p2 = await c2.newPage(); await bootShowroom(p2, 'lang=en&nocards&nolanding');
  await p2.evaluate(() => __showroom.teleportTo('reception')); await p2.waitForTimeout(3000);
  await p2.screenshot({ path: `${dir}/badge-room-reception-desktop.png`, timeout: 60000, animations: 'disabled' });
}
await b.close();
