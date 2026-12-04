// v0.6.2 room polish: per-room before/after views + perf (draw calls, triangles, lights, download).
// usage: BASE=http://127.0.0.1:8765/ TAG=after [VIEWS=design,workshop] [FAST=1] node tools/v062.mjs desktop|phone
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const vpn = process.argv[2] || 'desktop'; const phone = vpn === 'phone';
const TAG = process.env.TAG || 'after';
const outd = process.env.OUTD || '/workspace/diederich-showroom/screens/v062/'; fs.mkdirSync(outd, { recursive: true });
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
const logs = await bootShowroom(page, 'lang=en&adapt=0' + (process.env.QS ? '&' + process.env.QS : ''));
await page.waitForTimeout(2500);
const res = { tag: TAG, vp: vpn, views: {} };
res.lights = await page.evaluate(() => { let p = 0, s = 0, o = 0; __showroom.W.scene.traverse((x) => { if (x.isPointLight) p++; else if (x.isSpotLight) s++; else if (x.isLight) o++; }); return { point: p, spot: s, other: o }; });
async function measure(ms = 4000) {
  return page.evaluate((ms) => new Promise((ok) => {
    const p = window.__perf; let f = 0; const c0 = p.calls, t0 = p.tris; const s = performance.now();
    const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else { const el = (performance.now() - s) / 1000; ok({ fps: +(f / el).toFixed(1), callsPerFrame: Math.round((p.calls - c0) / f), trisPerFrame: Math.round((p.tris - t0) / f), tier: (({ level, pr }) => ({ level, pr }))(window.__showroom.tier()) }); } };
    requestAnimationFrame(step);
  }), ms);
}
const ROOMS = ['design', 'animation', 'planning', 'websites', 'rental', 'abundia', 'days', 'workshop', 'work'];
const views = ROOMS.map((r) => [r, async () => { await page.evaluate((r) => __showroom.teleportTo(r), r); await page.waitForFunction((r) => __showroom.S.preset === r && __showroom.S.ui === 'free', r, { timeout: 120000 }); }]);
views.push(['wings', async () => { await page.evaluate(() => __showroom.goPreset('exterior')); await page.waitForFunction(() => __showroom.S.preset === 'exterior' && __showroom.S.ui === 'free', null, { timeout: 120000 }); }]);
for (const [name, fn] of views) {
  if (process.env.VIEWS && !process.env.VIEWS.split(',').includes(name)) continue;
  await fn(); await page.waitForTimeout(2500);
  res.views[name] = await measure(process.env.FAST ? 800 : 2500);
  await page.screenshot({ path: `${outd}${TAG}_${vpn}_${name}.png`, timeout: 180000 });
}
res.downloadKB = Math.round(bytes / 1024);
res.errors = logs;
console.log(JSON.stringify(res));
fs.writeFileSync(`${outd}${TAG}_${vpn}_perf.json`, JSON.stringify(res, null, 1));
await b.close();
