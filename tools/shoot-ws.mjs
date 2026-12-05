// usage: node tools/shoot-ws.mjs tag x z yaw [pitch] [phone] -> screens/v080/<tag>.png (workshop viewpoints)
import { launch, bootShowroom, teleport } from './pw.mjs';
const [tag, x, z, yaw, pitch = '0', phone = ''] = process.argv.slice(2);
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'workshop', 1500);
await page.evaluate(([x, z, yaw, pitch]) => { const s = __showroom; Object.assign(s.walk, { x: +x, z: +z, yaw: +yaw, yawT: +yaw, pitch: +pitch, pitchT: +pitch, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
await page.waitForTimeout(900);
await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
await page.screenshot({ path: `screens/v080/${tag}.png` });
await b.close();
