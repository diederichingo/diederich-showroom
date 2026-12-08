// temporary v0.9.1 start-panel layout shots. node tools/_start091.mjs
import fs from 'fs';
import { launch } from './pw.mjs';
const dir = process.env.DIR || 'screens/v091'; fs.mkdirSync(dir, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await launch();
const shots = JSON.parse(process.env.SHOTLIST || '[["p412","en",412,860],["p412","pt",412,860],["p360","en",360,740],["p360","pt",360,740],["tab","en",1024,768],["tab","pt",1024,768],["desktop","en",1280,720],["desktop","pt",1280,720]]');
for (const [tag, lang, w, h] of shots) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700 }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector(`#landing button[data-l="${lang}"]`, { timeout: 90000 });
  await page.click(`#landing button[data-l="${lang}"]`);
  await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show') && window.__showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  const name = `start-${tag}-${lang}`;
  await page.screenshot({ path: `${dir}/${name}.png`, timeout: 60000, animations: 'disabled' });
  const m = await page.evaluate(() => { const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; }; return { brand: r('#brand'), lang: r('#lang'), basket: r('#basketBtn'), box: r('#journeyPick .jbox'), places: r('#startPlaces'), chips: [...document.querySelectorAll('.jChip')].map((c) => { const q = c.getBoundingClientRect(); return [c.dataset.k || 'all', Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }) }; });
  console.log(name, JSON.stringify(m), errs.join('|'));
  await ctx.close();
}
await b.close();
