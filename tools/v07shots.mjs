// v0.7 screenshots: node tools/v07shots.mjs <outdir> <tag> '<json spec>'  spec: [{n, preset} | {n, pose:[x,z,yaw,pitch]} | {n, zoom:item} | {n, panel:item}]
import fs from 'fs'; import { launch, bootShowroom } from './pw.mjs';
const [out, tag, specS] = process.argv.slice(2); const spec = JSON.parse(specS); fs.mkdirSync(out, { recursive: true });
const phone = !!process.env.PHONE, vpn = phone ? 'phone' : 'desktop';
const b = await launch(); const ctx = await b.newContext(phone ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage(); const logs = await bootShowroom(page, (process.env.QS || 'lang=en') + '&nocards');
const ev = (f, a) => page.evaluate(f, a); await page.waitForTimeout(1200);
const free = async () => { await ev(() => { const s = __showroom; if (s.S.panel) s.closePanel(); if (s.S.ui === 'zoom') s.exitZoom(); }); await page.waitForTimeout(500); };
for (const s of spec) {
  await free();
  if (s.lang) await ev((l) => { __showroom.S.lang = l; __showroom.applyLang(); }, s.lang);
  if (s.preset) { await ev((k) => __showroom.teleportTo(k), s.preset); await page.waitForFunction((k) => __showroom.S.preset === k && __showroom.S.ui === 'free', s.preset, { timeout: 60000 }).catch(() => {}); }
  if (s.pose) { await ev((p) => { const w = __showroom.walk; Object.assign(w, { x: p[0], z: p[1], yaw: p[2], yawT: p[2], pitch: p[3] || 0, pitchT: p[3] || 0, vx: 0, vz: 0 }); }, s.pose); }
  if (s.zoom) { await ev((id) => __showroom.zoomTo(id), s.zoom); for (let i = 0; i < 30; i++) { const u = await ev(() => { __showroom.skipMotion(); return __showroom.S.ui; }); if (u === 'zoom') break; await page.waitForTimeout(150); } }
  if (s.panel) { await ev((id) => __showroom.openPanel(id), s.panel); }
  await page.waitForTimeout(s.wait || 1600);
  await page.screenshot({ path: `${out}/${tag}_${vpn}_${s.n}.png` });
  console.log('shot', s.n, await ev(() => __showroom.S.ui));
}
console.log(logs.filter((l) => /PAGEERR|error/i.test(l)).slice(0, 5).join('\n')); await b.close();
