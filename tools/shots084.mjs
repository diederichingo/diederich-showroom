// v0.8.4 pose shots: node tools/shots084.mjs <spec.json> [phone]   spec = [{ name, room, x, z, yaw, pitch, wait? }]
// Writes SHOTS/<name>-d|p.png and prints draw calls per shot.
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), phone = process.argv[3] === 'phone', tag = phone ? 'p' : 'd';
const dir = process.env.SHOTS || 'screens/v084'; fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await ctx.addInitScript(() => {
  const st = { calls: 0 }; window.__perf = st;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype;
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[fn]; if (o) P[fn] = function (...a) { st.calls++; return o.apply(this, a); }; } }
});
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding' + (process.env.QS ? '&' + process.env.QS : ''));
let room = null;
for (const s of spec) {
  if (s.room && s.room !== room) { await teleport(page, s.room, 900); room = s.room; }
  if (s.x != null) {
    await page.evaluate((s) => { Object.assign(__showroom.walk, { x: s.x, z: s.z, yaw: s.yaw, yawT: s.yaw, pitch: s.pitch || 0, pitchT: s.pitch || 0, vx: 0, vz: 0 }); __showroom.camera.position.x = s.x; __showroom.camera.position.z = s.z; }, s);
  }
  if (s.eval) await page.evaluate(s.eval);
  await page.waitForTimeout(s.wait || 1600);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const calls = await page.evaluate(() => new Promise((ok) => { const p = window.__perf; if (!p) return ok(null); let f = 0; const c0 = p.calls, t0 = performance.now(); const step = () => { f++; if (performance.now() - t0 < 1000) requestAnimationFrame(step); else ok(Math.round((p.calls - c0) / f)); }; requestAnimationFrame(step); }));
  await page.screenshot({ path: `${dir}/${s.name}-${tag}.png` });
  console.log('shot', s.name, 'calls', calls);
}
console.log('page errors', logs.filter((l) => /PAGEERR/.test(l)).length, logs.filter((l) => /PAGEERR/.test(l)).slice(0, 3).join(' | '));
await b.close();
