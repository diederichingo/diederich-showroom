// Shared helpers for the process stories (v0.4). Everything is a deterministic function of the clock T.
import * as THREE from 'three';
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (T, a, b) => clamp((T - a) / (b - a));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, k) => a + (b - a) * k;
export const stepT = (T, r = 8) => Math.floor(T * r) / r;
export const back = (x) => { x = clamp(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: 0xffb36b, emissiveIntensity: 0.06, ...o });
export const bxm = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
export function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t, w, h }; }
export function plane(cv, w, h, extra = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: cv.t, color: 0xa4a4a4, toneMapped: false, transparent: true, side: THREE.DoubleSide, depthWrite: false, ...extra })); }
export const show = (o, v) => { o.visible = v > 0.01; o.scale.setScalar(Math.max(0.001, v)); };
export function figure(W, color, h = 1) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17 * h, 0.75 * h, 4, 10), mat(color)); b.position.y = 0.6 * h; g.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13 * h, 14, 10), W.M.skin); hd.position.y = 1.31 * h; g.add(hd); return g; }   // v0.9.0: head sits 3 cm above the capsule (was coplanar at the neck)
// a table / plinth to stage a story on. Contents go in S (local: x right, y up from table top, z toward the viewer).
export function stage(W, { x, z, rot, top = 0.82, w = 2.4, d = 1.5, color = 0xdfd9cc }) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = rot; W.scene.add(root); root.visible = false;
  const pl = bxm(w, top - 0.03, d, mat(color, { roughness: 0.6 })); pl.position.y = (top - 0.03) / 2; root.add(pl);
  const lip = bxm(w + 0.04, 0.03, d + 0.04, W.M.timberLight); lip.position.y = top - 0.015; root.add(lip);
  const S = new THREE.Group(); S.position.y = top; root.add(S); return { root, S, top };
}
// camera keys: [t, [x,y,z], [lookx,looky,lookz], fov?]; local to root if given, else world
export function keyPath(keys, T, root) {
  let i = 0; while (i < keys.length - 2 && T > keys[i + 1][0]) i++;
  const A = keys[i], B = keys[i + 1], u = sm((T - A[0]) / (B[0] - A[0]));
  const p = A[1].map((v, k) => lerp(v, B[1][k], u)), l = A[2].map((v, k) => lerp(v, B[2][k], u)), fov = lerp(A[3] ?? 50, B[3] ?? 50, u);
  let pos = V(...p), look = V(...l); if (root) { pos = root.localToWorld(pos); look = root.localToWorld(look); }
  return { pos, look, fov };
}
export function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * 0.9); x.bezierCurveTo(cx - s * 1.5, cy - s * 0.2, cx - s * 0.7, cy - s * 1.3, cx, cy - s * 0.45); x.bezierCurveTo(cx + s * 0.7, cy - s * 1.3, cx + s * 1.5, cy - s * 0.2, cx, cy + s * 0.9); x.closePath(); }
// draw the first fraction k of a polyline (stroke draw-on)
export function trace(x, pts, k, color, w = 6) {
  if (k <= 0) return; let tot = 0; const ls = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); tot += l; }
  let rem = tot * clamp(k); x.strokeStyle = color; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { if (rem >= ls[i - 1]) { x.lineTo(pts[i][0], pts[i][1]); rem -= ls[i - 1]; } else { const f = rem / ls[i - 1]; x.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f); break; } }
  x.stroke();
}
export const circ = (cx, cy, r, n = 28, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + (a1 - a0) * i / n) * r, cy + Math.sin(a0 + (a1 - a0) * i / n) * r]);

// pull camera keys closer to their look point (factor<1) and lift slightly
export const tight = (keys, f = 0.7, lift = 0.1) => keys.map(([t, p, l, fov]) => [t, [l[0] + (p[0] - l[0]) * f, l[1] + (p[1] - l[1]) * f + lift, l[2] + (p[2] - l[2]) * f], l, fov]);
