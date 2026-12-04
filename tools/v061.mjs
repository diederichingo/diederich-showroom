// v0.6.1 visual polish: same camera views before/after + perf (fps, draw calls, triangles, download).
// usage: BASE=http://127.0.0.1:8765/ TAG=after node tools/v060.mjs desktop|phone
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const vpn = process.argv[2] || 'desktop'; const phone = vpn === 'phone';
const TAG = process.env.TAG || 'after';
const outd = '/workspace/diederich-showroom/screens/v061/'; fs.mkdirSync(outd, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2.75, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
await ctx.addInitScript(() => {
  const st = { calls: 0, tris: 0 }; window.__perf = st;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype;
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = P[fn]; if (!o) continue;
      P[fn] = function (...a) { st.calls++; const mode = a[0]; const cnt = fn.startsWith('drawElements') ? a[1] : a[2]; const inst = fn.endsWith('Instanced') ? a[fn === 'drawElementsInstanced' ? 4 : 3] : 1; if (mode === 4) st.tris += (cnt / 3) * inst; return o.apply(this, a); };
    }
  }
});
let bytes = 0; const seen = new Set();
ctx.on('response', async (r) => { try { const u = r.url(); if (seen.has(u) || u.startsWith('data:')) return; seen.add(u); const bd = await r.body(); bytes += bd.length; } catch (e) { /* ignore */ } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en' + (process.env.QUALITY ? '&quality=' + process.env.QUALITY : '') + (process.env.QS ? '&' + process.env.QS : ''));
await page.waitForTimeout(2500);
const res = { tag: TAG, vp: vpn, views: {} };
async function measure(ms = 4000) {
  return page.evaluate((ms) => new Promise((ok) => {
    const p = window.__perf; let f = 0; const c0 = p.calls, t0 = p.tris; const s = performance.now();
    const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else { const el = (performance.now() - s) / 1000; ok({ fps: +(f / el).toFixed(1), callsPerFrame: Math.round((p.calls - c0) / f), trisPerFrame: Math.round((p.tris - t0) / f), dpr: devicePixelRatio, buf: (() => { const c = document.getElementById('gl'); return c.width + 'x' + c.height; })(), tier: window.__showroom?.tier?.() ?? null }); } };
    requestAnimationFrame(step);
  }), ms);
}
async function pose(x, z, yaw, pitch) {
  await page.evaluate(([x, z, yaw, pitch]) => { const w = __showroom.walk; Object.assign(w, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 }); __showroom.camera.position.set(x, 1.75, z); }, [x, z, yaw, pitch]);
}
const views = [
  ['forecourt', async () => { const H = await page.evaluate(() => { const h = __showroom.heroPose(); return [h.x, h.z, h.yaw, h.pitch]; }); await pose(...H); }],
  ['entrance', async () => pose(0, phone ? 15.5 : 13.2, 0, phone ? 0.16 : 0.12)],
  ['courtyard', async () => { await page.evaluate(() => __showroom.teleportTo('nursery')); await page.waitForFunction(() => __showroom.S.preset === 'nursery' && __showroom.S.ui === 'free', null, { timeout: 120000 }); await pose(1.6, -11.4, 0.12, -0.14); }],
  ['reception', async () => { await page.evaluate(() => __showroom.teleportTo('reception')); await page.waitForFunction(() => __showroom.S.preset === 'reception' && __showroom.S.ui === 'free', null, { timeout: 120000 }); await pose(-1.5, 2.2, 0.35, -0.05); }],
];
for (const [name, fn] of views) {
  if (process.env.VIEWS && !process.env.VIEWS.split(',').includes(name)) continue;
  await fn(); await page.waitForTimeout(2500);
  res.views[name] = await measure(process.env.FAST ? 800 : (phone ? 5000 : 4000));
  await page.screenshot({ path: `${outd}${TAG}_${vpn}_${name}.png`, timeout: 180000 });
}
res.downloadKB = Math.round(bytes / 1024);
res.errors = logs;
console.log(JSON.stringify(res));
fs.writeFileSync(`${outd}${TAG}_${vpn}_perf.json`, JSON.stringify(res, null, 1));
await b.close();
