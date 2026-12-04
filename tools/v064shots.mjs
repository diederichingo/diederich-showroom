// v0.6.4 screenshots: deep panel website button, in-plaza 365 pages, speaker toggle, 365 door close-ups
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const TAG = process.env.TAG || 'local';
const OUT = process.env.OUTD || 'screens/v064';
const VIEWS = (process.env.VIEWS || 'desktop,phone').split(',');
const VP = { desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }, phone: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true } };
fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
for (const v of VIEWS) {
  const o = VP[v];
  const ctx = await b.newContext({ viewport: o.viewport, deviceScaleFactor: o.deviceScaleFactor, isMobile: o.isMobile, hasTouch: o.hasTouch });
  const page = await ctx.newPage();
  const logs = await bootShowroom(page, (v === 'phone' ? 'lang=pt&quality=fast&touch=1' : 'lang=pt&quality=fast'));
  const shot = (name) => page.screenshot({ path: `${OUT}/${TAG}_${v}_${name}.png` });

  await teleport(page, 'days', 800);
  await page.evaluate(() => { if (__showroom.S.ui !== 'cards') __showroom.openCards(0); });
  await page.waitForFunction(() => __showroom.cardsState().open && !__showroom.cardsState().busy, null, { timeout: 20000 });
  await page.waitForTimeout(1800);
  await shot('1_cards_speaker');

  await page.evaluate(() => __showroom.cardsOpenDeep());
  await page.waitForTimeout(900);
  await shot('2_deep_panel_site_btn');

  await page.evaluate(() => __showroom.openDaysSite('days_hero'));
  await page.waitForFunction(() => __showroom.daysSite.isOpen() && document.getElementById('daysSite').classList.contains('in'), null, { timeout: 15000 });
  await page.waitForTimeout(700);
  await shot('3_inplaza_home');
  await page.click('.dsTabs [data-tab="news"]');
  await page.waitForTimeout(700);
  await shot('4_inplaza_news');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !__showroom.daysSite.isOpen(), null, { timeout: 10000 });
  await page.evaluate(() => { __showroom.closePanel(); __showroom.closeCards(); });
  await page.waitForTimeout(800);

  // story bar speaker (Design room)
  await teleport(page, 'design', 600);
  await page.evaluate(() => __showroom.startStory('design'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 15000 });
  await page.waitForTimeout(800);
  await shot('5_story_speaker');
  await page.evaluate(() => __showroom.endStory(true));
  await page.waitForTimeout(400);

  // z-fighting close-ups: 365 door and a wall board, several angles
  await teleport(page, 'days', 500);
  // Door is a slider on x=9, z -7.2 to -4.8. yaw = PI/2 looks toward -X (the door).
  const poses = [
    { name: '6_zfight_door_front', x: 10.35, z: -6.0, yaw: Math.PI / 2 },
    { name: '7_zfight_door_oblique', x: 11.1, z: -5.15, yaw: Math.PI / 2 + 0.35 },
    { name: '8_zfight_door_side', x: 10.6, z: -7.35, yaw: Math.PI / 2 - 0.45 },
    { name: '9_zfight_boards', x: 15.4, z: -6.5, yaw: 0 },
  ];
  for (const p of poses) {
    await page.evaluate((p) => {
      Object.assign(__showroom.walk, { x: p.x, z: p.z, yaw: p.yaw, yawT: p.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0 });
      __showroom.S.ui = 'free';
      __showroom.S.mode = 'walk';
    }, p);
    await page.waitForTimeout(700);
    await shot(p.name);
  }
  console.log(v, logs.length ? logs.join(' | ') : 'no errors');
  await ctx.close();
}
await b.close();
