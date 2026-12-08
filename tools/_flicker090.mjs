// Render a few viewpoints with a slow camera move; measure frame-to-frame pixel change (z-fighting flickers).
// node tools/_flicker090.mjs [tag]   tag default 'before'. PHONE=1 for a 412x860 buffer.
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const tag = process.argv[2] || 'before';
const phone = !!process.env.PHONE;
const dir = `screens/v090/flicker-${tag}${phone ? '-p' : '-d'}`;
fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone
  ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
  : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
await page.evaluate(() => __showroom.teleportTo('platform'));
await page.waitForTimeout(2500);
// viewpoints in world space, looking at the stage (figures + board)
const views = [
  { name: 'overview', pos: [-11.2, 1.75, -28.6], look: [-15.0, 1.5, -33.0] },
  { name: 'figures-board', pos: [-13.2, 1.7, -30.4], look: [-15.0, 1.5, -33.0] },
  { name: 'board-close', pos: [-14.2, 1.85, -31.4], look: [-15.2, 2.0, -33.6] },
  { name: 'wall-sign', pos: [-14.5, 1.8, -30.5], look: [-16.2, 2.5, -27.2] },
];
const stats = [];
for (const v of views) {
  await page.evaluate((v) => {
    const THREE = window.THREE || {}; // walk camera
    const s = __showroom;
    s.camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
    s.camera.lookAt(v.look[0], v.look[1], v.look[2]);
    s.camera.updateProjectionMatrix();
    // freeze walk so the loop does not pull the camera back
    if (s.S) { s.S.mode = 'walk'; s.S.ui = 'free'; }
  }, v);
  await page.waitForTimeout(400);
  const diffs = [];
  let prev = null;
  for (let i = 0; i < 8; i++) {
    await page.evaluate((i) => {
      const c = __showroom.camera;
      // slow lateral + slight bob, ~3 cm per frame — typical walk jitter that triggers z-fighting
      c.position.x += 0.008;
      c.position.y += (i % 2 ? 0.004 : -0.004);
      c.updateMatrixWorld();
    }, i);
    // let one render land
    await page.waitForTimeout(80);
    const buf = await page.screenshot({ type: 'png', animations: 'disabled' });
    if (i === 0 || i === 4 || i === 7) fs.writeFileSync(`${dir}/${v.name}-${i}.png`, buf);
    if (prev) {
      // cheap mean abs diff via sharp-less: use pngjs in page from pixels
    }
    prev = buf;
  }
  // pixel diffs in the page (read canvas or we do it in node)
  stats.push({ view: v.name, n: 8 });
}
// second pass: get ImageData diffs more accurately
const report = await page.evaluate(async (views) => {
  const s = __showroom, r = s.comp ? s.comp : null;
  // use the renderer dom element
  const canvas = document.querySelector('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  const w = canvas.width, h = canvas.height;
  const read = () => { const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
  const out = [];
  const render = () => { if (s.comp && s.comp.render) s.comp.render(); else { /* rAF will have drawn */ } };
  for (const v of views) {
    s.camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
    s.camera.lookAt(v.look[0], v.look[1], v.look[2]);
    s.camera.updateMatrixWorld();
    await new Promise((r) => requestAnimationFrame(r));
    const diffs = [];
    let prev = null;
    for (let i = 0; i < 10; i++) {
      s.camera.position.x += 0.006;
      s.camera.position.y += (i % 2 ? 0.003 : -0.003);
      s.camera.updateMatrixWorld();
      await new Promise((r) => requestAnimationFrame(r));
      await new Promise((r) => requestAnimationFrame(r));
      const a = read();
      if (prev) {
        let acc = 0, n = 0, max = 0, hot = 0;
        for (let k = 0; k < a.length; k += 4) {
          const d = Math.abs(a[k] - prev[k]) + Math.abs(a[k + 1] - prev[k + 1]) + Math.abs(a[k + 2] - prev[k + 2]);
          if (d > 0) { acc += d; n++; if (d > max) max = d; if (d > 30) hot++; }
        }
        const px = a.length / 4;
        diffs.push({ mean: +(acc / (px * 3)).toFixed(3), changed: +(n / px).toFixed(4), hot: +(hot / px).toFixed(4), max });
      }
      prev = a;
    }
    const mean = diffs.reduce((s, d) => s + d.mean, 0) / diffs.length;
    const hot = diffs.reduce((s, d) => s + d.hot, 0) / diffs.length;
    out.push({ view: v.name, mean, hot, sample: diffs[0] });
  }
  return { w, h, out };
}, views);
fs.writeFileSync(`${dir}/report.json`, JSON.stringify(report, null, 2));
console.log(tag, phone ? 'phone' : 'desktop', JSON.stringify(report.out));
await b.close();
