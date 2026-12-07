import { launch, bootShowroom } from './pw.mjs';
const b = await launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
const poses = JSON.parse(process.argv[2]);
for (const [n, x, z, yaw, pitch] of poses) {
  await page.evaluate(([x, z, yaw, pitch]) => { const s = __showroom; Object.assign(s.walk, { x, z, yaw, yawT: yaw, pitch: pitch || 0, pitchT: pitch || 0, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `scratch/v088/${n}.png`, timeout: 60000, animations: 'disabled' });
}
console.log(JSON.stringify(await page.evaluate(() => __showroom.W.zones)));
await b.close();
