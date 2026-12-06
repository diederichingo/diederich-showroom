// v0.8.2 flicker audit (geometry based, deterministic): around every door (+-2.2 m, floor to lintel+0.6) finds axis-aligned faces of two different
// meshes/triangles that face the same way, sit in the same plane (< 3 mm apart) and overlap by more than 1 cm2 -> they z-fight.
// Also reports faces 3-8 mm apart facing the same way (near-coplanar; shimmer on 16-bit depth phones). node tools/zfight-check.mjs
import { launch, bootShowroom } from './pw.mjs';
const b = await launch();
const page = await (await b.newContext({ viewport: { width: 640, height: 400 } })).newPage();
await bootShowroom(page, 'lang=en&nocards&nolanding');
const res = await page.evaluate(() => {
  const s = __showroom, W = s.W, THREE_ = null;
  const doors = W.doors.map((d) => ({ id: d.id, axis: d.axis, fixed: d.fixed, a0: d.a0, a1: d.a1, h: d.h }));
  const out = [];
  W.scene.updateMatrixWorld(true);
  const meshes = [];
  W.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return; for (let p = o; p; p = p.parent) if (!p.visible) return; meshes.push(o); });
  for (const d of doors) {
    const mid = (d.a0 + d.a1) / 2, half = (d.a1 - d.a0) / 2;
    const bx = d.axis === 'x' ? [mid - half - 2.2, mid + half + 2.2, d.fixed - 2.2, d.fixed + 2.2] : [d.fixed - 2.2, d.fixed + 2.2, mid - half - 2.2, mid + half + 2.2];
    const y1 = (d.h || 3.2) + 0.2, faces = [];
    for (const m of meshes) {
      const g = m.geometry, pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count, e = m.matrixWorld.elements;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const wp = (i, o) => { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
      const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
      for (let t = 0; t < n; t += 3) {
        const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
        wp(i0, A); wp(i1, B); wp(i2, C);
        const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3, cz = (A[2] + B[2] + C[2]) / 3;
        if (cx < bx[0] || cx > bx[1] || cz < bx[2] || cz > bx[3] || cy < -0.1 || cy > y1) continue;
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz); if (L < 1e-9) continue; nx /= L; ny /= L; nz /= L;
        let ax = -1, sg = 1; if (Math.abs(nx) > 0.999995) { ax = 0; sg = Math.sign(nx); } else if (Math.abs(ny) > 0.999995) { ax = 1; sg = Math.sign(ny); } else if (Math.abs(nz) > 0.999995) { ax = 2; sg = Math.sign(nz); }
        if (ax < 0) continue;
        if (ax === 1 && sg < 0 && A[1] < 0.03) continue;          // under the floor: never seen
        const mat = mats[0]; if (!mat || mat.visible === false) continue;
        if (mat.polygonOffset || (mat.transparent && mat.depthWrite === false)) continue;   // decals / glass: depth-offset or never write depth
        const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3, P = [A, B, C];
        const r = [Math.min(P[0][o1], P[1][o1], P[2][o1]), Math.max(P[0][o1], P[1][o1], P[2][o1]), Math.min(P[0][o2], P[1][o2], P[2][o2]), Math.max(P[0][o2], P[1][o2], P[2][o2])];
        if (ax !== 1 && (ax === 0 ? r[1] : r[3]) <= 0.03) continue;   // slivers under 3 cm above the floor (floor slab edge vs wall foot)
        faces.push({ ax, sg, pl: A[ax], r, m: m.name || (mat.name || '') + '#' + (mat.color ? mat.color.getHexString() : '?') + (mat.transparent ? 't' : ''), mid: m.id, mu: mat.uuid, dbl: mat.side === 2 });
      }
    }
    const hits = [], seen = new Set();
    for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) {
      const f = faces[i], g = faces[j]; if (f.ax !== g.ax || f.mid === g.mid && f.sg === g.sg && false) continue;
      if (!(f.sg === g.sg || f.dbl || g.dbl)) continue;
      if (f.mu === g.mu) continue;                              // same material: identical pixels, nothing visible to flicker
      const dp = Math.abs(f.pl - g.pl); if (dp > 0.008) continue;
      const ox = Math.min(f.r[1], g.r[1]) - Math.max(f.r[0], g.r[0]), oz = Math.min(f.r[3], g.r[3]) - Math.max(f.r[2], g.r[2]); if (ox <= 0.002 || oz <= 0.002 || ox * oz < 2e-2 * 1e-2) continue;
      if (f.mid === g.mid && dp < 1e-6) continue;           // same mesh, quad halves
      const key = [f.m, g.m, 'xyz'[f.ax], (f.pl).toFixed(3), (g.pl).toFixed(3)].join('|'); if (seen.has(key)) continue; seen.add(key);
      hits.push({ axis: 'xyz'[f.ax] + (f.sg > 0 ? '+' : '-'), f: f.m, g: g.m, at: +((f.pl + g.pl) / 2).toFixed(3), gap_mm: +(dp * 1000).toFixed(1), area_cm2: +(ox * oz * 1e4).toFixed(0), rect: [Math.max(f.r[0], g.r[0]), Math.min(f.r[1], g.r[1]), Math.max(f.r[2], g.r[2]), Math.min(f.r[3], g.r[3])].map((v) => +v.toFixed(2)) });
    }
    out.push({ id: d.id, faces: faces.length, hits });
  }
  return out;
});
let bad = 0;
for (const d of res) {
  const hard = d.hits.filter((h) => h.gap_mm < 3), near = d.hits.filter((h) => h.gap_mm >= 3);
  bad += hard.length;
  console.log((hard.length ? 'FAIL ' : 'PASS ') + d.id.padEnd(12), d.faces + ' faces; coplanar: ' + hard.length + ', near-coplanar (3-8 mm): ' + near.length);
  hard.concat(near).slice(0, 10).forEach((h) => console.log('   ', h.axis, '@' + h.at, h.gap_mm + 'mm', h.area_cm2 + 'cm2', h.f, 'vs', h.g, JSON.stringify(h.rect)));
}
console.log(bad ? 'FAILED: ' + bad + ' coplanar overlapping face groups' : 'no coplanar overlapping faces around any door (' + res.length + ' doors)');
await b.close(); process.exit(bad ? 1 : 0);
