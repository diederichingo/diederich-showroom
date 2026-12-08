import { launch, blockAutoplay } from './pw.mjs';
const BASE = 'http://127.0.0.1:8765/';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await blockAutoplay(ctx);
const page = await ctx.newPage();
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector('#landing button[data-l="en"]');
await page.tap('#landing button[data-l="en"]');
await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.waitForTimeout(6000);
await page.tap('#brandBoard'); await page.waitForSelector('#bdList .bdItem[data-k="platform"]'); await page.tap('#bdList .bdItem[data-k="platform"]');
for (let i = 0; i < 16; i++) {
  const r = await page.evaluate(() => { const s = __showroom.speakState(); const z = __showroom.W && null; return { ui: __showroom.S.ui, mode: __showroom.S.mode, preset: __showroom.S.preset, id: s.id, t: +(s.currentTime||0).toFixed(2), blocked: s.blocked, spk: s.speaking, J: __showroom.J.on, pick: __showroom.J.pickShown, cam: [__showroom.camera.position.x.toFixed(1), __showroom.camera.position.z.toFixed(1)] }; });
  console.log(i, JSON.stringify(r));
  await page.waitForTimeout(700);
}
await b.close();
