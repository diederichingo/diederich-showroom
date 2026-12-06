// v0.8.4 (AP-13 E): door prop audit. For every door, lists colliders and small props (pots, label stakes, beds, plants)
// within 1.2 m of the door centre, on either side. Visual props are found by world-space bounding boxes, not only colliders.
// node tools/door-props-audit.mjs   (exit 1 if a prop sits within 1.2 m of a courtyard-side door centre)
import { launch, bootShowroom } from './pw.mjs';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 800, height: 500 } });
const page = await ctx.newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
const res = await page.evaluate(() => {
  const W = __showroom.W, R = 1.2, out = [];
  let root = __showroom.camera; while (root.parent) root = root.parent;
  const B = root.children[0] && root.children[0].geometry ? null : null; void B;
  const boxes = [];
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry) return; let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return;
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox.clone().applyMatrix4(m.matrixWorld);
    const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z, sy = bb.max.y - bb.min.y;
    if (sx > 2.6 || sz > 2.6 || sy > 3.2 || bb.max.y < 0.05 || bb.min.y > 2.4 || m.isInstancedMesh && sx > 2.6) return;   // skip walls/floors/ceilings
    const item = m.userData.item || (m.parent && m.parent.userData && m.parent.userData.item) || '';
    boxes.push({ x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, y1: bb.max.y, item, name: m.name || '', col: m.material && m.material.color ? m.material.color.getHexString() : '' });
  });
  for (const d of W.doors) {
    const mid = (d.a0 + d.a1) / 2, cx = d.axis === 'x' ? mid : d.fixed, cz = d.axis === 'x' ? d.fixed : mid, half = (d.a1 - d.a0) / 2;
    const hits = [];
    for (const bx of boxes) {
      const px = Math.max(bx.x0, Math.min(cx, bx.x1)), pz = Math.max(bx.z0, Math.min(cz, bx.z1)); const dist = Math.hypot(px - cx, pz - cz);
      // ignore the door leaves/frames themselves (thin, centred on the door line)
      const onLine = d.axis === 'x' ? (Math.abs((bx.z0 + bx.z1) / 2 - d.fixed) < 0.25 && bx.z1 - bx.z0 < 0.35) : (Math.abs((bx.x0 + bx.x1) / 2 - d.fixed) < 0.25 && bx.x1 - bx.x0 < 0.35);
      if (dist < R && !onLine) hits.push({ item: bx.item, col: bx.col, d: +dist.toFixed(2), c: [+((bx.x0 + bx.x1) / 2).toFixed(2), +((bx.z0 + bx.z1) / 2).toFixed(2)], top: +bx.y1.toFixed(2) });
    }
    const cols = W.colliders.filter((c) => { const px = Math.max(c.x0, Math.min(cx, c.x1)), pz = Math.max(c.z0, Math.min(cz, c.z1)); return Math.hypot(px - cx, pz - cz) < R && (c.x1 - c.x0) < 3 && (c.z1 - c.z0) < 3; }).map((c) => [+c.x0.toFixed(2), +c.z0.toFixed(2), +c.x1.toFixed(2), +c.z1.toFixed(2)]);
    out.push({ id: d.id, c: [+cx.toFixed(2), +cz.toFixed(2)], half: +half.toFixed(2), hits, cols });
  }
  return out;
});
let bad = 0;
for (const d of res) {
  const props = d.hits.filter((h) => /plant_|pot|bed/i.test(h.item) || ['b4693a', 'a65a34'].includes(h.col) || h.top < 1.4);
  const flag = props.length ? 'PROPS' : 'ok';
  if (props.length && /court|garden|nurs/i.test(d.id)) bad++;
  console.log(`${flag.padEnd(5)} ${d.id.padEnd(16)} c=${d.c} half=${d.half} props=${JSON.stringify(props.slice(0, 8))} cols=${JSON.stringify(d.cols.slice(0, 6))}`);
}
console.log('courtyard doors with props within 1.2 m:', bad);
await b.close();
process.exit(bad ? 1 : 0);
