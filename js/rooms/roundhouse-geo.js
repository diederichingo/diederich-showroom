// Shared geometry helpers for the Roundhouse project (Plaza models and the 3D viewer).
// Solids: [0, c(3), ex(3), ey(3), L, w, d] oriented box · [1, 8 corners] hexahedron · [2, a(3), b(3), r] cylinder.
import * as THREE from 'three';

const FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const _c = new THREE.Color();
export const lin = (hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };

export function boxCorners(s, grow = 0, minT = 0) {
  const [, cx, cy, cz, ax, ay, az, bx, by, bz] = s;
  let zx = ay * bz - az * by, zy = az * bx - ax * bz, zz = ax * by - ay * bx; const zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
  const h = (v) => Math.max(minT, v + 2 * grow, 0.0005) / 2;
  const L = h(s[10]), Wd = h(s[11]), D = h(s[12]), o = [];
  for (const k of [-1, 1]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.push([cx + ax * L * i + bx * Wd * j + zx * D * k, cy + ay * L * i + by * Wd * j + zy * D * k, cz + az * L * i + bz * Wd * j + zz * D * k]);
  return o;
}
export const aabb = (x0, x1, y0, y1, z0, z1) => [0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 1, 0, 0, 0, 1, 0, x1 - x0, y1 - y0, z1 - z0];

// Accumulates flat-shaded triangles with vertex colours and remembers which part each triangle belongs to.
export class Geo {
  constructor(scale = 1, dy = 0) { this.P = []; this.N = []; this.C = []; this.parts = []; this.S = scale; this.dy = dy; this.col = [1, 1, 1]; }
  get count() { return this.P.length / 3; }
  color(c) { this.col = typeof c === 'number' ? lin(c) : c; return this; }
  begin() { this._b = this.count; }
  end(part) { if (this.count > this._b) this.parts.push({ a: this._b, b: this.count, part }); }
  partAt(faceIndex) { const v = faceIndex * 3; let lo = 0, hi = this.parts.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1, p = this.parts[m]; if (v < p.a) hi = m - 1; else if (v >= p.b) lo = m + 1; else return p; } return null; }
  v(p, n) { this.P.push(p[0] * this.S, p[1] * this.S + this.dy, p[2] * this.S); this.N.push(n[0], n[1], n[2]); this.C.push(this.col[0], this.col[1], this.col[2]); }
  // quad a-b-c-d; winding is fixed so the normal points along 'out'
  quad(a, b, c, d, out) {
    let ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-12) return;
    nx /= l; ny /= l; nz /= l;
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = d; d = t; nx = -nx; ny = -ny; nz = -nz; }
    const n = [nx, ny, nz]; this.v(a, n); this.v(b, n); this.v(c, n); this.v(a, n); this.v(c, n); this.v(d, n);
  }
  tri(a, b, c, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-12) return;
    nx /= l; ny /= l; nz /= l; if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    const n = [nx, ny, nz]; this.v(a, n); this.v(b, n); this.v(c, n);
  }
  hex(V) {
    const c = [0, 0, 0]; for (const p of V) { c[0] += p[0] / 8; c[1] += p[1] / 8; c[2] += p[2] / 8; }
    for (const f of FACES) { const a = V[f[0]], b = V[f[1]], d = V[f[2]], e = V[f[3]]; this.quad(a, b, d, e, [(a[0] + d[0]) / 2 - c[0], (a[1] + d[1]) / 2 - c[1], (a[2] + d[2]) / 2 - c[2]]); }
  }
  cyl(a, b, r, seg = 8, caps = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), ax = B.clone().sub(A).normalize();
    const u = new THREE.Vector3(Math.abs(ax.y) < 0.9 ? 0 : 1, Math.abs(ax.y) < 0.9 ? 1 : 0, 0).cross(ax).normalize(), w = ax.clone().cross(u);
    const ring = []; for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2; ring.push(u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t))); }
    const at = (o, n) => [o.x + n.x * r, o.y + n.y * r, o.z + n.z * r];
    for (let i = 0; i < seg; i++) { const n0 = ring[i], n1 = ring[(i + 1) % seg], m0 = n0.toArray(), m1 = n1.toArray();
      const p0 = at(A, n0), p1 = at(A, n1), p2 = at(B, n1), p3 = at(B, n0);
      this.v(p0, m0); this.v(p1, m1); this.v(p2, m1); this.v(p0, m0); this.v(p2, m1); this.v(p3, m0);
      if (caps) { this.tri(a, p0, p1, [-ax.x, -ax.y, -ax.z]); this.tri(b, p0, p1, [ax.x, ax.y, ax.z]); } }
  }
  solid(s, o = {}) {
    if (s[0] === 0) this.hex(boxCorners(s, o.grow || 0, o.minT || 0));
    else if (s[0] === 1) { const V = []; for (let i = 0; i < 8; i++) V.push([s[1 + i * 3], s[2 + i * 3], s[3 + i * 3]]);
      if (o.grow) { const c = [0, 1, 2].map((k) => V.reduce((t, p) => t + p[k], 0) / 8); for (const p of V) { const d = [0, 1, 2].map((k) => p[k] - c[k]), l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) p[k] += d[k] / l * o.grow * 1.5; } }
      this.hex(V); }
    else this.cyl([s[1], s[2], s[3]], [s[4], s[5], s[6]], Math.max(s[7] + (o.grow || 0), o.minR || 0), o.seg || 8, o.caps !== false);
  }
  // ring sector; angles in degrees from south (+z) towards east (+x); y0 / y1 are numbers or functions of z
  arc(r0, r1, a0, a1, y0, y1, step = 6, caps = true) {
    const n = Math.max(1, Math.ceil((a1 - a0) / step)), f = (y, z) => (typeof y === 'function' ? y(z) : y);
    const pt = (r, a, y) => { const t = a * Math.PI / 180, z = r * Math.cos(t); return [r * Math.sin(t), f(y, z), z]; };
    for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, t = (A + B) / 2 * Math.PI / 180, o = [Math.sin(t), 0, Math.cos(t)];
      this.quad(pt(r1, A, y0), pt(r1, B, y0), pt(r1, B, y1), pt(r1, A, y1), o);
      this.quad(pt(r0, A, y0), pt(r0, B, y0), pt(r0, B, y1), pt(r0, A, y1), [-o[0], 0, -o[2]]);
      this.quad(pt(r0, A, y1), pt(r1, A, y1), pt(r1, B, y1), pt(r0, B, y1), [0, 1, 0]);
      this.quad(pt(r0, A, y0), pt(r1, A, y0), pt(r1, B, y0), pt(r0, B, y0), [0, -1, 0]); }
    if (caps && a1 - a0 < 359.9) for (const [a, sg] of [[a0, -1], [a1, 1]]) { const t = a * Math.PI / 180; this.quad(pt(r0, a, y0), pt(r1, a, y0), pt(r1, a, y1), pt(r0, a, y1), [sg * Math.cos(t), 0, -sg * Math.sin(t)]); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  // copy of one part's triangles (for the selection highlight)
  slice(p) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P.slice(p.a * 3, p.b * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N.slice(p.a * 3, p.b * 3), 3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}

// Text for one tapped part. part = { k, sec, len, n, b }
const fmt = (v, L) => { const s = String(v); return L === 'pt' ? s.replace('.', ',') : s; };
export function partText(INFO, part, L) {
  const I = INFO[part.k]; L = L === 'en' ? 'en' : 'pt'; const pt = L === 'pt';
  const cat = { beam: pt ? 'Estrutura de madeira' : 'Timber frame', joint: pt ? 'Ligação metálica' : 'Metal joint', found: pt ? 'Fundação' : 'Foundation', roof: pt ? 'Cobertura' : 'Roof' }[I.cat];
  const facts = [];
  if (part.sec) facts.push((pt ? 'Secção: ' : 'Section: ') + fmt(part.sec, L) + ' mm');
  if (part.len) facts.push((pt ? 'Comprimento: ' : 'Length: ') + fmt((part.len / 1000).toFixed(2), L) + ' m');
  if (part.n) facts.push((pt ? 'Peças metálicas nesta ligação: ' : 'Metal parts in this joint: ') + part.n + (part.b && part.b < part.n ? (pt ? ' (' + part.b + ' parafusos ou ancoragens)' : ' (' + part.b + ' bolts, screws or anchors)') : ''));
  return { cat, title: I.t[L], short: I.s[L], facts, list: I.b[L], head: pt ? 'Em pormenor' : 'In detail' };
}
