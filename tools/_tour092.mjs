import { launch } from './pw.mjs';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:8765/index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector('#landing button[data-l="en"]'); await page.click('#landing button[data-l="en"]');
await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.click('#jFree'); await page.waitForTimeout(600);
await page.evaluate(() => { __showroom.setMuted(true); __showroom.startStory('hall'); }); await page.waitForTimeout(2000);
const caps = await page.evaluate(() => __showroom.tour.caps.map((c) => [c.id, c.t, c.en]));
console.log(JSON.stringify(caps));
const c5 = caps.find((c) => c[0] === 'tour-05-3d');
for (const dt of [1, 3, 5]) { await page.evaluate((T) => { __showroom.SP.T = T; __showroom.SP.paused = true; }, c5[1] + dt); await page.waitForTimeout(1800); await page.screenshot({ path: `screens/v092/probe/tour-3d-${dt}.png` }); console.log(dt, await page.evaluate(() => (document.getElementById('caption') || {}).textContent)); }
await b.close();
