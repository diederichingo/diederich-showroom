// v0.8.2 screenshots of cleared doorways: node tools/door-shots.mjs [phone]  (SHOTS dir, default screens/v082)
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v082';
fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
await page.evaluate(() => { __showroom.S.mode = 'walk'; });
const shot = async (name, x, z, yaw, pitch = -0.08) => {
  await page.evaluate(([x, z, yaw, pitch]) => { Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
  await page.waitForFunction(([x, z]) => Math.hypot(__showroom.camera.position.x - x, __showroom.camera.position.z - z) < 0.1, [x, z], { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${dir}/${name}-${tag}.png` }); console.log('shot', name);
};
await teleport(page, 'workshop', 600);
await shot('digger-door-path-outside', 23.6, -32.2, Math.PI / 2);          // outside the yard door looking in (west)
await shot('digger-door-path-inside', 18.9, -32.2, -Math.PI / 2);          // from the workshop looking out through the door (east)
await shot('courtyard-doorway-lobby', 0, -7.6, 0, -0.05);                  // lobby back door, looking out to the courtyard (south)
await shot('courtyard-doorway-wing', 6.9, -18.5, -Math.PI / 2, -0.05);     // courtyard looking at the east-wing door (shopCourt)
await shot('courtyard-doorway-wing2', 6.9, -33.0, -Math.PI / 2, -0.05);    // courtyard looking at the digger-rental / yardCourt door
await b.close();
