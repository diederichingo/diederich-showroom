// v0.5.1: roundhouse portal in the Design & 3D room + roundhouse viewer overlay. Desktop + phone; no console errors.
// usage: node tools/v051.mjs desktop|phone   (URL base via BASE=http://127.0.0.1:8765/ ; screenshots to screens/v051/)
import fs from 'fs';
import { launch, bootShowroom, teleport } from './pw.mjs';
const vpn = process.argv[2] || 'desktop'; const phone = vpn === 'phone';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const outd = process.env.OUTD || '/workspace/diederich-showroom/screens/v051/'; fs.mkdirSync(outd, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en' + (process.env.QUALITY ? '&quality=' + process.env.QUALITY : ''));
const results = {};
const shot = async (n, ms = 900) => { await page.waitForTimeout(ms); await page.screenshot({ path: `${outd}${vpn}_${n}.png`, timeout: 180000 }); };
const frame = () => page.frames().find((f) => /assets\/roundhouse\/index\.html/.test(f.url()));

// 1. the door in the Design room
await teleport(page, 'design', 1500);
await page.evaluate(() => { const w = __showroom.walk, yaw = 0; Object.assign(w, { x: -12.6, z: -6.6, yaw, yawT: yaw, pitch: 0.05, pitchT: 0.05 }); __showroom.camera.position.set(-12.6, 1.7, -6.6); });
await shot('1_design_room_portal');
// 2. tap the portal -> zoom card
await page.evaluate(() => __showroom.zoomTo('roundhouse'));
await page.waitForFunction(() => __showroom.S.ui === 'zoom', null, { timeout: 20000 });
await shot('2_portal_card', 1500);
results.cardTitle = await page.textContent('#cardTitle'); results.cardOpen = await page.textContent('#cardOpen'); results.cardDetails = await page.textContent('#cardGuide');
// 3. details panel
await page.click('#cardGuide'); await page.waitForTimeout(600); await shot('3_details_panel');
results.panelHasNames = /Els\b|Tom\b|Ingo|Penamacor|Monsanto/.test(await page.textContent('#panelBody'));
await page.click('#panelClose'); await page.waitForTimeout(500);
// 4. open the viewer
await page.click('#cardOpen');
await page.waitForFunction(() => !document.getElementById('rhOverlay').classList.contains('hidden'), null, { timeout: 10000 });
await page.waitForFunction(() => { const f = document.getElementById('rhFrame'); return f && f.contentWindow && f.contentWindow.__rhEmbed; }, null, { timeout: 120000 });
await page.waitForTimeout(1500);
await shot('4_viewer_home', 600);
const fr = frame();
fr.on?.('console', () => {});
results.viewerTitle = await fr.textContent('#rhT1');
// 5. orbit / zoom by gesture
const c0 = await fr.evaluate(() => __rhEmbed.cam());
if (phone) {
  const cdp = await ctx.newCDPSession(page);
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
  // one-finger swipe rotates
  await touch('touchStart', [[120, 300]]); for (let i = 1; i <= 10; i++) { await touch('touchMove', [[120 + i * 18, 300]]); await page.waitForTimeout(30); } await touch('touchEnd', []);
  await page.waitForTimeout(400);
  results.afterSwipe = await fr.evaluate(() => __rhEmbed.cam());
  // pinch out (zoom in)
  await touch('touchStart', [[180, 330], [210, 330]]);
  for (let i = 1; i <= 12; i++) { await touch('touchMove', [[180 - i * 9, 330], [210 + i * 9, 330]]); await page.waitForTimeout(30); }
  await touch('touchEnd', []); await page.waitForTimeout(500);
  results.afterPinchOut = await fr.evaluate(() => __rhEmbed.cam());
  await shot('5_viewer_zoomed_in', 400);
  await touch('touchStart', [[60, 330], [330, 330]]);
  for (let i = 1; i <= 12; i++) { await touch('touchMove', [[60 + i * 9, 330], [330 - i * 9, 330]]); await page.waitForTimeout(30); }
  await touch('touchEnd', []); await page.waitForTimeout(500);
  results.afterPinchIn = await fr.evaluate(() => __rhEmbed.cam());
} else {
  await page.mouse.move(640, 300); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(640 + i * 20, 300); await page.waitForTimeout(30); } await page.mouse.up();
  await page.waitForTimeout(400); results.afterDrag = await fr.evaluate(() => __rhEmbed.cam());
  for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(60); }
  await page.waitForTimeout(500); results.afterWheelIn = await fr.evaluate(() => __rhEmbed.cam());
  await shot('5_viewer_zoomed_in', 400);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(60); }
  await page.waitForTimeout(500); results.afterWheelOut = await fr.evaluate(() => __rhEmbed.cam());
}
results.cam0 = c0;
// 6. animation
await fr.evaluate(() => __rhEmbed.goView('home', 0, true));
await fr.evaluate(() => __rhEmbed.play());
for (const [n, t] of [['6a_anim_posts', 4.5], ['6b_anim_roof', 9.5], ['6c_anim_walls', 13], ['6d_anim_sun', 19], ['6e_anim_doors', 25.5]]) { await fr.evaluate((t) => __rhEmbed.seek(t), t); await page.waitForTimeout(500); await shot(n, 700); }
await fr.evaluate(() => __rhEmbed.seek(40)); await fr.waitForFunction(() => __rhEmbed.state().play.done, null, { timeout: 60000 }).catch(() => {});
results.playDone = await fr.evaluate(() => __rhEmbed.state().play.done);
// 7. how it's done
for (let i = 0; i < 4; i++) { await fr.evaluate((i) => __rhEmbed.openStep(i), i); await shot('7' + 'abcd'[i] + '_step_' + ['measured', 'designed', 'modelled', 'alive'][i], 1500); }
await fr.evaluate(() => __rhEmbed.closeSteps());
// 8. walk inside, then back to orbit
await fr.click('#btnWalk'); await page.waitForTimeout(1500); await shot('8_walk_inside', 600);
results.walkMode = await fr.evaluate(() => __rhEmbed.cam().mode);
await fr.click('#btnOrbit'); await page.waitForTimeout(800);
results.backToOrbit = await fr.evaluate(() => __rhEmbed.cam().mode);
// 9. Portuguese
await page.evaluate(() => { document.querySelector('#lang button[data-l="pt"]')?.click(); });
await page.waitForTimeout(700);
results.ptTitle = await fr.textContent('#rhT1'); results.ptPlay = await fr.textContent('#rhPlay');
await fr.evaluate(() => __rhEmbed.openStep(2)); await shot('9_viewer_pt_step', 1500);
await fr.evaluate(() => __rhEmbed.closeSteps(true));
// time menu
await fr.click('#btnTime'); await page.waitForTimeout(400); await shot('9b_viewer_sun_menu', 300); await fr.click('#btnTime');
// 10. close, back in the showroom
await page.click('#rhBack'); await page.waitForTimeout(800);
results.overlayHidden = await page.evaluate(() => document.getElementById('rhOverlay').classList.contains('hidden'));
results.showroomUi = await page.evaluate(() => __showroom.S.ui);
await shot('10_back_in_room', 800);
console.log(JSON.stringify(results, null, 1));
console.log(logs.length ? 'LOGS:\n' + logs.slice(0, 15).join('\n') : 'no console errors in the showroom');
await b.close();
