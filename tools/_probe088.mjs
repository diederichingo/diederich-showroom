import { launch, bootShowroom } from './pw.mjs';
const phone = process.argv[3] === 'phone';
const b = await launch(); const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
const tag = phone ? 'p' : 'd';
const poses = JSON.parse(process.argv[2]);
for (const p of poses) {
  if (p.story) {
    await page.evaluate(() => { const s = __showroom; Object.assign(s.walk, { x: -11, z: -28.6, yaw: 0.62, yawT: 0.62, vx: 0, vz: 0 }); });
    await page.waitForTimeout(800);
    await page.evaluate(() => __showroom.startStory('platform'));
    const tt = await page.evaluate(() => { const st = __showroom.stories().platform; return st.timing.t.map((t, i) => t + st.timing.len[i] * 0.72); });
    for (const T of (p.story === 'all' ? tt : p.story)) { await page.evaluate((T) => { __showroom.SP.T = T; __showroom.SP.paused = true; }, T); await page.waitForTimeout(1200); await page.screenshot({ path: `scratch/v088/story-${Math.round(T)}-${tag}.png`, timeout: 60000, animations: 'disabled' }); }
    console.log('story', JSON.stringify(await page.evaluate(() => ({ dur: __showroom.SP && __showroom.story && 0, ui: __showroom.S.ui, cur: __showroom.SP.cur }))));
    continue;
  }
  const [n, x, z, yaw, pitch] = p;
  await page.evaluate(([x, z, yaw, pitch]) => { const s = __showroom; Object.assign(s.walk, { x, z, yaw, yawT: yaw, pitch: pitch || 0, pitchT: pitch || 0, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `scratch/v088/${n}-${tag}.png`, timeout: 60000, animations: 'disabled' });
  const info = await page.evaluate(() => ({ calls: __showroom.tier && window.__showroom.renderer ? 0 : 0 }));
}
console.log('logs', JSON.stringify(logs.filter((l) => /PAGEERR|error/i.test(l)).slice(0, 8)));
console.log('zones', JSON.stringify(await page.evaluate(() => __showroom.W.zones.map((z) => z.id + ':' + [z.x0, z.x1, z.z0, z.z1].join(',')))));
await b.close();
