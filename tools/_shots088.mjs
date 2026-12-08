// temporary: phone screenshots for Tom (v0.8.8, local only)
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const dir = 'screens/v088'; fs.mkdirSync(dir, { recursive: true });
const b = await launch(); const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
const shot = (n) => page.screenshot({ path: `${dir}/${n}.png`, timeout: 60000, animations: 'disabled' });
const pose = async (x, z, yaw, pitch = 0, ms = 2600) => { await page.evaluate(([x, z, yaw, pitch]) => __showroom.teleportPose({ x, z, yaw, pitch }), [x, z, yaw, pitch]); await page.waitForTimeout(ms); };
await page.waitForTimeout(1500);
// 1 info board, then the Aperto Platform entry
await page.evaluate(() => __showroom.openBoard()); await page.waitForTimeout(1500); await shot('01-info-board');
await page.evaluate(() => { const el = [...document.querySelectorAll('#bdList .bdItem')].find((e) => /Aperto Platform/.test(e.textContent)); el && el.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(600); await shot('02-info-board-platform-entry');
await page.evaluate(() => __showroom.boardGo('platform')); await page.waitForTimeout(3500); await shot('03-platform-room-arrival');
// 2 the room from its door (hall side, door open as you walk up), and just inside
await pose(-11.0, -23.2, 0.0, 0.02, 4000); await shot('04-platform-door-from-hall');
await pose(-11.0, -27.9, 0.82, -0.05); await shot('05-platform-room-inside');
// 3 the story
await page.evaluate(() => __showroom.startStory('platform')); await page.waitForTimeout(800);
const names = ['06-story-1-post', '07-story-2-talk', '08-story-3-protected-account', '09-story-4-trust', '10-story-5-release', '11-compare-cheap-help', '12-compare-real-craftsman', '13-story-8-everyone'];
for (let i = 0; i < 8; i++) { await page.evaluate((i) => { const st = __showroom.stories().platform; __showroom.SP.T = st.timing.t[i] + st.timing.len[i] * 0.72; __showroom.SP.paused = true; }, i); await page.waitForTimeout(1300); await shot(names[i]); }
await page.evaluate(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); }); await page.waitForTimeout(400);
for (const i of [2, 6]) { await page.evaluate((i) => { const st = __showroom.stories().platform; __showroom.SP.T = st.timing.t[i] + st.timing.len[i] * 0.72; }, i); await page.waitForTimeout(1300); await shot(`14-PT-${names[i].slice(3)}`); }
await page.evaluate(() => { __showroom.S.lang = 'en'; __showroom.applyLang(); __showroom.SP.paused = false; __showroom.endStory(true); }); await page.waitForTimeout(2500);
// 4 the smaller roundhouse room
await pose(-15.3, -6.5, 0.0, -0.08); await shot('15-roundhouse-room-from-entrance');
await pose(-10.6, -12.5, 0.55, -0.1); await shot('16-roundhouse-room-towards-partition');
await page.evaluate(() => __showroom.boardGo('roundhouse')); await page.waitForTimeout(3500); await shot('17-roundhouse-board-destination');
console.log('errors', JSON.stringify(logs.filter((l) => /PAGEERR/.test(l))));
await b.close();
