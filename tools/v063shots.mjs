// v0.6.3 screenshots: landing / journey start, info point, 365 room (+ cards and deep panel when present)
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const TAG = process.env.TAG || 'after';
const OUT = process.env.OUTD || 'screens/v063';
const VIEWS = (process.env.VIEWS || 'desktop,phone').split(',');
const VP = { desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, qs: 'tier=high' }, phone: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, qs: 'tier=mid&adapt=0' } };
const b = await launch();
for (const v of VIEWS) {
  const o = VP[v]; const ctx = await b.newContext({ viewport: o.viewport, deviceScaleFactor: o.deviceScaleFactor, isMobile: !!o.isMobile, hasTouch: !!o.hasTouch });
  const page = await ctx.newPage(); const logs = [];
  page.on('pageerror', (e) => logs.push('PAGEERR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) logs.push(m.text()); });
  await page.goto(BASE + 'index.html?' + o.qs + '&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'landing', null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${TAG}_${v}_1_landing.png` });
  await page.evaluate(() => __showroom.chooseLang('pt'));
  await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('help')?.classList.add('hidden'));
  await page.screenshot({ path: `${OUT}/${TAG}_${v}_2_journey_choice.png` });
  const hasJ = await page.evaluate(() => !!__showroom.startJourney);
  if (hasJ) {
    await page.click('#jStart');
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_2b_journey_glide.png` });
    for (let k = 0; k < 6; k++) { await page.evaluate(() => __showroom.skipMotion()); await page.waitForTimeout(700); if (await page.evaluate(() => __showroom.S.ui === 'zoom' || (__showroom.S.ui === 'flying' && __showroom.S.item === 'info'))) break; }
    await page.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.S.item === 'info', null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_3_info_point.png` });
    await page.evaluate(() => __showroom.selectRoom('days')); await page.evaluate(() => document.getElementById('card').classList.remove('hidden'));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_4_info_choice.png` });
    await page.evaluate(() => __showroom.teleportTo('days'));
  } else {
    await page.evaluate(() => __showroom.zoomTo('info')); await page.waitForTimeout(2200);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_3_info_point.png` });
    await page.evaluate(() => { __showroom.selectRoom('days'); document.getElementById('card').classList.remove('hidden'); }); await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_4_info_choice.png` });
    await page.evaluate(() => __showroom.teleportTo('days'));
  }
  await page.waitForFunction(() => __showroom.S.preset === 'days' && (__showroom.S.ui === 'free' || __showroom.S.ui === 'cards'), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${TAG}_${v}_5_days_enter.png` });
  if (await page.evaluate(() => !!__showroom.openCards)) {
    await page.waitForTimeout(500);
    await page.evaluate(() => { if (__showroom.S.ui !== 'cards') __showroom.openCards(); });
    await page.waitForTimeout(2600);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_6_days_cards.png` });
    await page.evaluate(() => __showroom.cardsGo(1)); await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_7_days_cards_next.png` });
    await page.evaluate(() => __showroom.cardsOpenDeep()); await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_8_deep_panel.png` });
    await page.evaluate(() => __showroom.closePanel()); await page.waitForTimeout(600);
    await page.evaluate(() => __showroom.closeCards()); await page.waitForTimeout(+(process.env.RET_MS || 700));
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_9_cards_returning.png` });
    await page.waitForTimeout(1600);
  } else {
    await page.evaluate(() => __showroom.openPanel('days_week')); await page.waitForTimeout(1000);
    await page.screenshot({ path: `${OUT}/${TAG}_${v}_8_deep_panel.png` });
  }
  console.log(v, 'ui=' + await page.evaluate(() => __showroom.S.ui), logs.length ? logs.join(' | ') : 'no errors');
  await ctx.close();
}
await b.close();
