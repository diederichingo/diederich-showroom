// v0.8.2 door audit: walks the player capsule (the real collide()) through EVERY door of the building in both directions,
// with the real sliding/roller doors opening on proximity. Asserts it gets through (centre line + two side lanes),
// prints blocking colliders. node tools/doors-check.mjs
import { launch, bootShowroom } from './pw.mjs';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1000, height: 600 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
const res = await page.evaluate(() => {
  const s = __showroom, W = s.W, out = [], RADIUS = 0.3;
  const specs = W.doors.map((d) => ({ id: d.id, axis: d.axis, fixed: d.fixed, a0: d.a0, a1: d.a1 }));
  const settle = (x, z) => { for (let i = 0; i < 40; i++) W.updateDoors(0.1, { x, z }, []); };
  for (const d of specs) {
    const mid = (d.a0 + d.a1) / 2, half = (d.a1 - d.a0) / 2;
    for (const dir of [1, -1]) for (const lane of [0, -0.45, 0.45]) {
      const along = lane * Math.min(1, half / 1.2);
      const pt = (u) => d.axis === 'x' ? [mid + along, d.fixed + u * dir] : [d.fixed + u * dir, mid + along];
      let [x, z] = pt(-3.0); const goal = 1.8, step = 0.11; let u = -3.0, stall = 0, maxDev = 0, blocked = null, minU = u;
      // start position must be free: nudge out of colliders like the game would
      [x, z] = s.collide(x, z); settle(x, z);
      for (let k = 0; k < 140 && u < goal; k++) {
        const [tx, tz] = pt(u + step); const [nx, nz] = s.collide(tx, tz);
        const dev = d.axis === 'x' ? Math.abs(nx - (mid + along)) : Math.abs(nz - (mid + along)); maxDev = Math.max(maxDev, dev);
        const adv = d.axis === 'x' ? (nz - z) * dir : (nx - x) * dir;
        x = nx; z = nz; u = d.axis === 'x' ? (z - d.fixed) * dir : (x - d.fixed) * dir;
        W.updateDoors(0.05, { x, z }, []);
        if (adv < step * 0.4) stall++; else stall = Math.max(0, stall - 1);
        if (stall > 6 || dev > 0.35) { blocked = { x: +x.toFixed(2), z: +z.toFixed(2), u: +u.toFixed(2), dev: +dev.toFixed(2) }; break; }
      }
      const near = blocked ? W.colliders.filter((c) => { const cx = Math.max(c.x0, Math.min(blocked.x, c.x1)), cz = Math.max(c.z0, Math.min(blocked.z, c.z1)); return Math.hypot(blocked.x - cx, blocked.z - cz) < RADIUS + 0.12 && !(c.x1 === c.x0); }).map((c) => [c.x0, c.x1, c.z0, c.z1].map((v) => +v.toFixed(2)).join(',') + (c.door ? ' door' : '')) : [];
      out.push({ id: d.id, dir, lane, ok: !blocked && u >= goal - 0.2, u: +u.toFixed(2), maxDev: +maxDev.toFixed(2), blocked, near });
    }
  }
  // colliders crowding each doorway corridor (|lateral| < half+0.6, within 4 m each side), excluding the wall/door colliders themselves
  const crowd = specs.map((d) => {
    const mid = (d.a0 + d.a1) / 2, half = (d.a1 - d.a0) / 2;
    const hit = W.colliders.filter((c) => !c.door && c.x1 > c.x0 && c.z1 > c.z0).filter((c) => {
      const box = d.axis === 'x' ? { u0: c.x0, u1: c.x1, v0: c.z0 - d.fixed, v1: c.z1 - d.fixed } : { u0: c.z0, u1: c.z1, v0: c.x0 - d.fixed, v1: c.x1 - d.fixed };
      const thin = (box.v1 - box.v0) < 0.35 && Math.abs((box.v0 + box.v1) / 2) < 0.25; // the wall itself
      return !thin && box.u1 > mid - half - 0.3 && box.u0 < mid + half + 0.3 && box.v1 > -4 && box.v0 < 4;
    }).map((c) => [c.x0, c.x1, c.z0, c.z1].map((v) => +v.toFixed(2)).join(','));
    return { id: d.id, hit };
  });
  return { specs, out, crowd };
});
let bad = 0; const per = {};
for (const r of res.out) { (per[r.id] ??= []).push(r); if (!r.ok) bad++; }
for (const id of Object.keys(per)) {
  const rs = per[id], okAll = rs.every((r) => r.ok);
  console.log((okAll ? 'PASS ' : 'FAIL ') + id.padEnd(12), rs.map((r) => (r.ok ? 'ok' : 'BLOCK@u' + r.blocked?.u)).join(' '));
  rs.filter((r) => !r.ok).forEach((r) => console.log('   dir', r.dir, 'lane', r.lane, JSON.stringify(r.blocked), 'by', r.near.join(' | ')));
}
console.log('\ncolliders in the door corridors:'); res.crowd.forEach((c) => console.log(' ', c.id.padEnd(12), c.hit.length ? c.hit.join(' | ') : '-'));
console.log('\n' + (bad ? 'FAILED ' + bad + ' of ' + res.out.length + ' passes' : 'all ' + res.out.length + ' passes ok (' + res.specs.length + ' doors x 2 directions x 3 lanes)'), logs.length ? '\nlogs: ' + logs.slice(0, 3).join(' | ') : '');
await b.close(); process.exit(bad ? 1 : 0);
