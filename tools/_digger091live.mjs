// temporary v0.9.1 digger panel shots
import fs from 'fs';
import { launch } from './pw.mjs';
const dir = 'scratch/v091/livetmp'; fs.mkdirSync(dir, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await launch();
for (const lang of ['en', 'pt']) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector(`#landing button[data-l="${lang}"]`, { timeout: 90000 });
  await page.click(`#landing button[data-l="${lang}"]`);
  await page.waitForFunction(() => window.__showroom && window.__showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.evaluate(() => { __showroom.teleportTo('work'); });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { __showroom.openPanel('work'); });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${dir}/live-digger-p-${lang}.png`, timeout: 60000, animations: 'disabled' });
  const txt = await page.evaluate(() => document.getElementById('panelBody').innerText.slice(0, 700));
  console.log(lang, JSON.stringify(txt));
  await ctx.close();
}
await b.close();
