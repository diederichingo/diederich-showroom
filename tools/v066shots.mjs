// v0.6.6 screenshots: final follow-the-journey card, desktop + phone
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const TAG = process.env.TAG || 'local';
const OUT = process.env.OUTD || 'screens/v066';
const VIEWS = (process.env.VIEWS || 'desktop,phone').split(',');
const VP = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  phone: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
for (const v of VIEWS) {
  const o = VP[v];
  const ctx = await b.newContext({ viewport: o.viewport, deviceScaleFactor: o.deviceScaleFactor, isMobile: o.isMobile, hasTouch: o.hasTouch });
  const page = await ctx.newPage();
  await bootShowroom(page, (v === 'phone' ? 'lang=pt&quality=fast&touch=1&nocards' : 'lang=en&quality=fast&nocards'));
  await page.evaluate(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {} });
  await teleport(page, 'days', 600);
  await page.evaluate(() => { __showroom.S.ui = 'free'; __showroom.setMuted(true); __showroom.openCards(0); });
  await page.waitForFunction(() => __showroom.cardsState().open && !__showroom.cardsState().busy, null, { timeout: 20000 });
  await page.evaluate(() => { const n = __showroom.cardsState().n; __showroom.cards.go(n - 1, false); });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${TAG}_${v}_follow_card.png` });
  // also the site plaque just before it, for context
  await page.evaluate(() => { const n = __showroom.cardsState().n; __showroom.cards.go(n - 2, false); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${TAG}_${v}_site_card.png` });
  console.log('shot', v);
  await ctx.close();
}
await b.close();
console.log('wrote', OUT);
