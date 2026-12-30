// v0.9.3 Rental desk simulation (AP-30): a small diorama on the table. A copper 4x4 with a plant trailer arrives and delivers
// Tom's BLUE mini digger, days pass (sun and moon cross the sky, a calendar ticks the days) while the digger works on a trench,
// and at the end the trailer comes back for it. Words only, no prices. No person, no hour counter: rental is by the day.
// Everything is a pure function of the story clock (apply(T)); static parts are merged per material to keep draw calls low.
import * as THREE from 'three';
import { clamp, sm, seg, lerp, V, bxm, cvs } from '../storykit.js?v=0.9.15';

const SC = 0.13, GY = 0.022;           // real metres -> table scale; ground top on the table
const LANEZ = 0.46, SITE = [0.92, -0.2], JEEP_STOP = -0.62;
const HJ = 2.2 * SC, HT = 2.6 * SC, TX = JEEP_STOP + HJ + HT;   // jeep centre -> hitch -> trailer centre
const EDGE = 1.45;                      // half width of the table: vehicles are cut at this line when they drive on / off
const RAMP_UP = -Math.PI / 2, RAMP_DN = 0.291, DECK_Y = 0.66;
// design timeline anchors (seconds): step starts + end. setTiming() stretches/compresses the steps to follow the voice.
export const RENT_ANCH = [0.4, 11, 19, 27, 36, 43, 53];
export const RENT_SILENT_LEN = RENT_ANCH.slice(1).map((t, i) => t - RENT_ANCH[i]);
export const RENT_VOICE_BEAT = 0.9;

// ---- geometry merge helper (one mesh per material key) ----
function rbGeo(w, h, d, r) {
  r = Math.min(r, w / 2.05, h / 2.05, d / 2.05); const cr = r * 0.6, a = (w - 2 * r) / 2, b = (h - 2 * r) / 2, s = new THREE.Shape();
  s.moveTo(-a + cr, -b); s.lineTo(a - cr, -b); s.quadraticCurveTo(a, -b, a, -b + cr); s.lineTo(a, b - cr); s.quadraticCurveTo(a, b, a - cr, b); s.lineTo(-a + cr, b); s.quadraticCurveTo(-a, b, -a, b - cr); s.lineTo(-a, -b + cr); s.quadraticCurveTo(-a, -b, -a + cr, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 3, steps: 1 }); g.translate(0, 0, -(d / 2 - r)); return g;
}
function Mk() {
  const L = new Map(), A = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sv = new THREE.Vector3(), api = {
    add(key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); E.set(rx, ry, rz); Q.setFromEuler(E); P.set(x, y, z); Sv.set(sx, sy, sz); A.compose(P, Q, Sv); g.applyMatrix4(A);
      if (!L.has(key)) L.set(key, []); L.get(key).push(g); return api;
    },
    box: (k, w, h, d, x, y, z, rx, ry, rz) => api.add(k, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz),
    rbox: (k, w, h, d, r, x, y, z, rx, ry, rz) => api.add(k, rbGeo(w, h, d, r), x, y, z, rx, ry, rz),
    cyl: (k, rt, rb, h, x, y, z, rx, ry, rz, n = 12) => api.add(k, new THREE.CylinderGeometry(rt, rb, h, n), x, y, z, rx, ry, rz),
    ico: (k, r, x, y, z, sx, sy, sz, det = 1) => api.add(k, new THREE.IcosahedronGeometry(r, det), x, y, z, 0, 0, 0, sx, sy, sz),
    build(parent, M) {
      const out = {};
      for (const [k, gs] of L) {
        let n = 0; gs.forEach((g) => { n += g.attributes.position.count; });
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
        gs.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); });
        const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        const mesh = new THREE.Mesh(m, M[k]); out[k] = mesh; parent.add(mesh);
      }
      return out;
    },
  };
  return api;
}

// ---- materials: tinted by the time of day, and clipped at the table edge (so vehicles drive in/out from behind it) ----
const clipU = { uA: { value: new THREE.Vector3(1, 0, 0) }, uO: { value: new THREE.Vector3() }, uH: { value: EDGE } };
function clipPatch(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, clipU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uA; uniform vec3 uO; uniform float uH;').replace('void main() {', 'void main() {\n if (abs(dot(vWp - uO, uA)) > uH) discard;');
  };
  m.customProgramCacheKey = () => 'rentclip';
}
function makeMats(clip = true) {
  const M = {}, std = (k, c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, emissive: c, emissiveIntensity: 0.42, ...o }); m.userData.base = new THREE.Color(c); if (clip) clipPatch(m); return (M[k] = m); };
  std('grass', 0x6f9650, { roughness: 1 }); std('grass2', 0x5d8444, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  std('gravel', 0xb9ad98, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); std('soil', 0x7a5a3c, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  std('spoil', 0x8a6644, { roughness: 1 }); std('trench', 0x3f2c1c, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  std('trunk', 0x6a4b33); std('leaf', 0x3f7a3a, { roughness: 0.9 }); std('leaf2', 0x558c45, { roughness: 0.9 }); std('wood', 0xb78b5c); std('roof', 0x7b4a36); std('stone', 0x9a9a94); std('cone', 0xe8741c, { roughness: 0.5 }); std('white', 0xf1efe8);
  std('frame', 0x7a5236); std('pipe', 0x8d96a0, { roughness: 0.4, metalness: 0.3 });
  // vehicles
  std('jeep', 0xb4693a, { roughness: 0.38, metalness: 0.1 }); std('glass', 0x33465a, { roughness: 0.3, metalness: 0.1 }); std('dark', 0x1c1e22, { roughness: 0.7 }); std('tyre', 0x15161a, { roughness: 0.9 }); std('hub', 0xb9bec4, { roughness: 0.4, metalness: 0.25 });
  std('galv', 0xb4bbc2, { roughness: 0.5, metalness: 0.2 }); std('deck', 0x8a9298, { roughness: 0.6, metalness: 0.15 }); std('tail', 0xc8211c, { roughness: 0.4 }); std('amber', 0xf1a21a, { roughness: 0.4 });
  std('blue', 0x2a86f0, { roughness: 0.42, metalness: 0.0 }); std('rubber', 0x1b1c1f, { roughness: 0.95 }); std('steel', 0xc3c8cd, { roughness: 0.4, metalness: 0.25 }); std('bucket', 0x555a62, { roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  std('ram', 0x2a2c30, { roughness: 0.6, metalness: 0.2 }); std('rod', 0xdfe3e6, { roughness: 0.3, metalness: 0.3 }); std('mound', 0x6b4d33, { roughness: 1 });
  // lights (basic): brighter at night
  const lamp = (k, c) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.userData.base = new THREE.Color(c); if (clip) clipPatch(m); return (M[k] = m); }; lamp('lamp', 0xfff1b8);
  M.blob = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); if (clip) clipPatch(M.blob);
  return M;
}

// ---- vehicles (built once, in real metres, scaled by SC) ----
function wheel(k, x, y, z, R, Wd, o = {}) {
  // tyre (torus, axis along z) + rim + hub + spokes; z is the wheel centre
  const n = o.n ?? 22;
  k.add('tyre', new THREE.TorusGeometry(R * 0.72, R * 0.29, 8, n), x, y, z);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.box('dark', R * 0.16, R * 0.1, Wd * 1.02, x + Math.cos(a) * R * 0.93, y + Math.sin(a) * R * 0.93, z, 0, 0, a); }   // tread blocks
  k.cyl('hub', R * 0.5, R * 0.5, Wd * 0.55, x, y, z, Math.PI / 2, 0, 0, 18);
  k.cyl('dark', R * 0.4, R * 0.4, Wd * 0.6, x, y, z, Math.PI / 2, 0, 0, 18);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; k.box('hub', R * 0.36, R * 0.1, Wd * 0.62, x + Math.cos(a) * R * 0.2, y + Math.sin(a) * R * 0.2, z, 0, 0, a); }
  k.cyl('steel', R * 0.13, R * 0.13, Wd * 0.7, x, y, z, Math.PI / 2, 0, 0, 10);
}
function buildJeep(M) {
  const g = new THREE.Group(), k = Mk(); const wx = [1.35, -1.25];
  k.rbox('dark', 3.7, 0.2, 1.2, 0.04, 0, 0.56, 0);                                   // chassis
  k.rbox('jeep', 4.1, 0.7, 1.8, 0.16, -0.02, 0.98, 0);                              // lower body
  k.rbox('jeep', 1.55, 0.16, 1.74, 0.06, 1.2, 1.36, 0, 0, 0, -0.06);                 // bonnet
  k.rbox('jeep', 2.25, 0.86, 1.74, 0.16, -0.72, 1.62, 0);                            // cab
  k.rbox('dark', 2.36, 0.1, 1.84, 0.05, -0.72, 2.08, 0);                             // roof
  // windows: side glass, windscreen, rear window, pillars
  [-0.885, 0.885].forEach((z) => { k.rbox('glass', 0.86, 0.5, 0.03, 0.01, -0.12, 1.68, z); k.rbox('glass', 0.78, 0.5, 0.03, 0.01, -1.2, 1.68, z); });
  k.box('glass', 0.04, 0.52, 1.5, 0.4, 1.68, 0, 0, 0, -0.18); k.box('glass', 0.04, 0.46, 1.46, -1.84, 1.68, 0);
  [[0.36], [-0.66], [-1.8]].forEach(([x]) => k.box('jeep', 0.07, 0.56, 1.78, x, 1.68, 0));
  [-0.885, 0.885].forEach((z) => k.box('jeep', 2.2, 0.05, 0.04, -0.72, 1.41, z));      // window belt line
  // roof rack
  [-0.82, 0.82].forEach((z) => k.box('dark', 2.1, 0.07, 0.06, -0.72, 2.2, z)); [-1.6, -0.9, -0.2].forEach((x) => k.box('dark', 0.06, 0.07, 1.66, x, 2.2, 0));
  k.cyl('amber', 0.1, 0.12, 0.14, -0.3, 2.3, 0.5, 0, 0, 0, 10);
  // front: grille with bars, round headlights, bumper, indicators
  k.rbox('dark', 0.08, 0.42, 1.2, 0.02, 2.05, 1.02, 0); for (let i = -3; i <= 3; i++) k.box('steel', 0.03, 0.36, 0.05, 2.1, 1.02, i * 0.15);
  [-0.68, 0.68].forEach((z) => { k.cyl('steel', 0.17, 0.17, 0.06, 2.06, 1.02, z, 0, 0, Math.PI / 2, 18); k.cyl('lamp', 0.13, 0.13, 0.08, 2.08, 1.02, z, 0, 0, Math.PI / 2, 18); k.box('amber', 0.05, 0.09, 0.16, 2.07, 0.78, z * 1.2); });
  k.rbox('dark', 0.24, 0.2, 1.92, 0.06, 2.1, 0.62, 0); k.rbox('dark', 0.24, 0.2, 1.92, 0.06, -2.1, 0.62, 0);   // bumpers
  [-0.66, 0.66].forEach((z) => { k.rbox('tail', 0.05, 0.26, 0.18, 0.02, -2.06, 1.04, z * 1.3); });
  k.box('dark', 0.3, 0.1, 0.1, -2.3, 0.58, 0); k.cyl('hub', 0.045, 0.045, 0.12, -2.42, 0.66, 0, 0, 0, 0, 8);   // towbar + ball
  // spare wheel on the tailgate, light bar on the roof rack, bull bar + winch at the front, snorkel
  { const sx = -2.22, sy = 1.32; k.add('tyre', new THREE.TorusGeometry(0.3, 0.12, 8, 20), sx, sy, 0, 0, Math.PI / 2, 0); k.cyl('hub', 0.2, 0.2, 0.1, sx - 0.02, sy, 0, 0, 0, Math.PI / 2, 14); k.cyl('dark', 0.1, 0.1, 0.14, sx - 0.04, sy, 0, 0, 0, Math.PI / 2, 10); k.box('dark', 0.1, 0.1, 0.5, -2.12, sy - 0.32, 0); }
  k.rbox('dark', 0.12, 0.1, 1.0, 0.03, 0.2, 2.3, 0); [-0.35, 0, 0.35].forEach((z) => k.cyl('lamp', 0.06, 0.06, 0.05, 0.28, 2.3, z, 0, 0, Math.PI / 2, 10));
  k.rbox('dark', 0.1, 0.08, 1.7, 0.03, 2.26, 0.62, 0); k.box('dark', 0.1, 0.5, 0.06, 2.18, 0.9, 0.62); k.box('dark', 0.1, 0.5, 0.06, 2.18, 0.9, -0.62); k.cyl('steel', 0.07, 0.07, 0.22, 2.2, 0.62, 0, Math.PI / 2, 0, 0, 10);
  k.cyl('dark', 0.05, 0.05, 0.8, 0.5, 1.85, 0.92, 0, 0, 0, 8);
  // mirrors, door handles, side steps
  [-0.98, 0.98].forEach((z) => { k.box('dark', 0.05, 0.05, 0.16, 0.42, 1.5, z * 0.98); k.rbox('dark', 0.06, 0.2, 0.14, 0.02, 0.42, 1.52, z * 1.08); k.box('dark', 0.2, 0.04, 0.03, -0.35, 1.28, z * 0.92); k.rbox('dark', 1.3, 0.06, 0.16, 0.02, 0.05, 0.5, z * 0.98); });
  wx.forEach((x) => [-0.98, 0.98].forEach((z) => { wheel(k, x, 0.42, z, 0.42, 0.32); k.add('dark', new THREE.TorusGeometry(0.5, 0.07, 6, 16, Math.PI), x, 0.46, z * 0.93, 0, 0, 0); }));   // wheels + arches
  k.build(g, M); g.scale.setScalar(SC); return g;
}
function buildTrailer(M) {
  const g = new THREE.Group(), k = Mk();
  k.box('dark', 3.6, 0.12, 0.12, -0.15, 0.5, 0.62); k.box('dark', 3.6, 0.12, 0.12, -0.15, 0.5, -0.62); [-1.5, -0.6, 0.3, 1.2].forEach((x) => k.box('dark', 0.1, 0.1, 1.5, x, 0.52, 0));
  k.rbox('deck', 3.7, 0.08, 1.8, 0.02, -0.1, 0.63, 0); for (let i = -7; i <= 7; i++) k.box('dark', 3.6, 0.012, 0.022, -0.1, 0.676, i * 0.115);   // deck with ribs
  // side rails (low, so the digger stays visible) + front headboard
  [-0.91, 0.91].forEach((z) => { k.rbox('galv', 3.7, 0.26, 0.05, 0.02, -0.1, 0.8, z); k.box('dark', 3.7, 0.04, 0.07, -0.1, 0.94, z); for (let i = -3; i <= 3; i++) k.box('dark', 0.04, 0.24, 0.07, -0.1 + i * 0.55, 0.8, z); });
  k.rbox('galv', 0.06, 0.62, 1.82, 0.02, 1.72, 0.96, 0); k.box('dark', 0.08, 0.05, 1.84, 1.72, 1.28, 0);
  // mudguards (curved tops) over the wheels
  [-1.0, 1.0].forEach((z) => { k.add('galv', new THREE.CylinderGeometry(0.5, 0.5, 0.42, 18, 1, true, 0, Math.PI), -0.25, 0.62, z, Math.PI / 2, 0, 0); k.rbox('galv', 0.12, 0.3, 0.42, 0.02, 0.27, 0.62, z); k.rbox('galv', 0.12, 0.3, 0.42, 0.02, -0.77, 0.62, z); });
  [-1.06, 1.06].forEach((z) => wheel(k, -0.25, 0.36, z, 0.36, 0.26));
  // A-frame drawbar + coupling + jockey wheel
  [-0.5, 0.5].forEach((z) => k.box('dark', 1.25, 0.1, 0.1, 2.15, 0.56, z * 0.8, 0, -z * 0.55, 0)); k.rbox('dark', 0.34, 0.2, 0.3, 0.04, 2.78, 0.58, 0);
  k.cyl('dark', 0.045, 0.045, 0.5, 2.3, 0.38, 0, 0, 0, 0, 8); k.cyl('tyre', 0.11, 0.11, 0.08, 2.3, 0.13, 0, Math.PI / 2, 0, 0, 12);
  [-0.72, 0.72].forEach((z) => { k.rbox('tail', 0.05, 0.16, 0.22, 0.02, -1.96, 0.78, z); k.box('amber', 0.05, 0.08, 0.1, -1.96, 0.78, z * 0.7); });
  k.build(g, M);
  const ramps = new THREE.Group(); ramps.position.set(-1.95, 0.66, 0); g.add(ramps); const rk = Mk();   // hinged at the tail
  [-0.5, 0.5].forEach((z) => { rk.rbox('deck', 2.3, 0.06, 0.56, 0.02, -1.15, -0.03, z); for (let i = 1; i < 11; i++) rk.box('dark', 0.03, 0.014, 0.5, -i * 0.2, 0.004, z);
    [-0.3, 0.3].forEach((dz) => rk.box('galv', 2.28, 0.07, 0.03, -1.14, 0.02, z + dz)); });   // ramp side lips
  rk.build(ramps, M); g.scale.setScalar(SC); return { g, ramps };
}
function buildDigger(M) {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); const u = Mk();
  [-1, 1].forEach((s) => { const z = s * 0.42;                                       // rubber tracks
    u.box('rubber', 0.95, 0.32, 0.22, 0, 0.19, z); [-0.475, 0.475].forEach((x) => u.cyl('rubber', 0.16, 0.16, 0.22, x, 0.19, z, Math.PI / 2, 0, 0, 14));
    for (let i = -7; i <= 7; i++) u.box('dark', 0.05, 0.02, 0.24, i * 0.082, 0.355, z); [-0.475, 0.475].forEach((x) => u.cyl('hub', 0.1, 0.1, 0.25, x, 0.19, z, Math.PI / 2, 0, 0, 10));
    [-0.25, 0, 0.25].forEach((x) => u.cyl('steel', 0.06, 0.06, 0.25, x, 0.1, z, Math.PI / 2, 0, 0, 8)); });
  u.box('dark', 0.95, 0.16, 0.66, 0, 0.34, 0); u.cyl('dark', 0.34, 0.34, 0.05, 0, 0.44, 0, 0, 0, 0, 16);
  [-0.36, 0.36].forEach((z) => u.box('dark', 0.62, 0.07, 0.06, 0.62, 0.26, z * 1.1, 0, 0, -0.08));   // blade arms
  u.rbox('dark', 0.1, 0.26, 1.04, 0.03, 0.98, 0.2, 0); u.box('steel', 0.05, 0.05, 1.04, 1.01, 0.09, 0);
  u.build(tilt, M);
  const upper = new THREE.Group(); upper.position.y = 0.46; tilt.add(upper); const k = Mk();
  k.box('dark', 1.15, 0.07, 1.0, 0, 0.04, 0);
  k.rbox('blue', 0.62, 0.7, 0.94, 0.07, -0.34, 0.42, 0); k.rbox('dark', 0.2, 0.55, 0.88, 0.05, -0.74, 0.34, 0); k.box('dark', 0.03, 0.3, 0.6, -0.64, 0.42, 0);   // engine bay, counterweight, grille
  [-1, 1].forEach((s) => k.rbox('blue', 0.55, 0.28, 0.3, 0.05, 0.28, 0.2, s * 0.34));
  k.rbox('dark', 0.34, 0.1, 0.34, 0.03, 0.12, 0.3, 0); k.rbox('dark', 0.07, 0.42, 0.34, 0.03, -0.04, 0.52, 0, 0, 0, 0.12);
  [-1, 1].forEach((s) => { k.cyl('dark', 0.015, 0.015, 0.32, 0.34, 0.5, s * 0.17, 0, 0, 0.0, 6); k.ico('dark', 0.03, 0.34, 0.68, s * 0.17, 1, 1, 1, 0); });
  [[-0.1, -0.44], [-0.1, 0.44], [0.42, -0.44], [0.42, 0.44]].forEach(([x, z]) => k.box('dark', 0.05, 1.5, 0.05, x, 0.85, z));
  [-0.455, 0.455].forEach((z) => { k.box('glass', 0.5, 1.1, 0.015, 0.16, 0.86, z); k.box('dark', 0.52, 0.04, 0.03, 0.16, 1.44, z); });   // cab side glass + rail
  k.box('glass', 0.015, 1.1, 0.86, 0.44, 0.86, 0);   // front screen
  k.rbox('dark', 0.9, 0.05, 1.02, 0.02, 0.16, 1.62, 0); k.rbox('blue', 0.86, 0.02, 0.98, 0.01, 0.16, 1.655, 0);
  k.cyl('amber', 0.05, 0.06, 0.09, -0.35, 1.68, 0.4, 0, 0, 0, 10); k.cyl('lamp', 0.06, 0.06, 0.05, 0.62, 1.6, 0, 0, 0, Math.PI / 2, 12);
  k.rbox('blue', 0.2, 0.44, 0.3, 0.05, 0.5, 0.3, 0);
  k.build(upper, M);
  const anc = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
  const boom = new THREE.Group(); boom.position.set(0.5, 0.5, 0); upper.add(boom); const bk = Mk();
  bk.rbox('blue', 0.68, 0.23, 0.22, 0.07, 0.3, 0, 0); bk.cyl('dark', 0.08, 0.08, 0.28, 0, 0, 0, Math.PI / 2, 0, 0, 10); bk.cyl('dark', 0.07, 0.07, 0.28, 0.62, 0, 0, Math.PI / 2, 0, 0, 10); bk.build(boom, M);
  const boomB = new THREE.Group(); boomB.position.set(0.62, 0, 0); boomB.rotation.z = -0.5; boom.add(boomB); const b2 = Mk();
  b2.rbox('blue', 0.58, 0.2, 0.2, 0.06, 0.26, 0, 0); b2.cyl('dark', 0.065, 0.065, 0.26, 0.52, 0, 0, Math.PI / 2, 0, 0, 10); b2.build(boomB, M);
  const arm = new THREE.Group(); arm.position.set(0.52, 0, 0); boomB.add(arm); const ak = Mk();
  ak.rbox('blue', 0.8, 0.17, 0.15, 0.05, 0.36, 0, 0); ak.cyl('dark', 0.06, 0.06, 0.24, 0.72, 0, 0, Math.PI / 2, 0, 0, 10); ak.build(arm, M);
  const bucket = new THREE.Group(); bucket.position.set(0.72, 0, 0); arm.add(bucket); const kk = Mk();
  const scoop = new THREE.CylinderGeometry(0.22, 0.22, 0.4, 14, 1, true, 0.4, 3.2); kk.add('bucket', scoop, 0.1, -0.12, 0, Math.PI / 2, 0, 0.0);
  [-0.21, 0.21].forEach((z) => kk.add('bucket', new THREE.CircleGeometry(0.2, 14, 0.4, 3.2), 0.1, -0.12, z, 0, 0, 0));
  for (let i = -2; i <= 2; i++) kk.box('steel', 0.1, 0.03, 0.05, 0.3, -0.27, i * 0.09, 0, 0, -0.6);
  kk.build(bucket, M);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 7), M.mound); mound.scale.set(1, 0.6, 1.3); mound.position.set(0.12, -0.08, 0); bucket.add(mound); mound.visible = false;
  const A = { bBase: anc(upper, 0.34, 0.4, 0), bMid: anc(boom, 0.3, -0.14, 0), aBack: anc(boom, 0.5, 0.14, 0), aTop: anc(arm, 0.18, 0.14, 0), kBack: anc(arm, 0.55, 0.11, 0), kLink: anc(bucket, -0.12, 0.08, 0) };
  const mkRam = () => { const gr = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 8), M.ram), r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), M.rod); gr.add(b, r); upper.add(gr); return { gr, b, r }; };
  const rams = [[A.bBase, A.bMid, mkRam()], [A.aBack, A.aTop, mkRam()], [A.kBack, A.kLink, mkRam()]];
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
  function fixRams() { upper.updateWorldMatrix(true, true); rams.forEach(([pa, pb, R]) => { pa.getWorldPosition(_a); pb.getWorldPosition(_b); upper.worldToLocal(_a); upper.worldToLocal(_b); _d.subVectors(_b, _a); const L = _d.length() || 0.01; R.gr.position.copy(_a).addScaledVector(_d, 0.5); R.gr.quaternion.setFromUnitVectors(_y, _d.normalize()); R.b.scale.set(1, L * 0.55, 1); R.b.position.y = -L * 0.225; R.r.scale.set(1, L * 0.55, 1); R.r.position.y = L * 0.225; }); }
  return { root, tilt, upper, boom, arm, bucket, mound, fixRams, lights: [M.lamp], scale: SC };
}

// the same blue mini digger, small, for the display on the rental desk (its own materials, no table clipping)
export function makeDeskDigger(scale = 0.2, pose = [0.5, -0.7, 0.1, 0.35]) {
  const d = buildDigger(makeMats(false)); d.root.scale.setScalar(scale); d.boom.rotation.z = pose[0]; d.arm.rotation.z = pose[1]; d.bucket.rotation.z = pose[2]; d.upper.rotation.y = pose[3]; d.fixRams(); return d.root;
}

// ---------------- the diorama ----------------
const NIGHT = new THREE.Color(0.3, 0.36, 0.6), DAYC = new THREE.Color(1, 0.99, 0.96), WARM = new THREE.Color(1, 0.72, 0.5);
const DT = [[0, 0.3], [11, 0.46], [19, 0.74], [23, 0.93], [27, 1.3], [43, 6.5], [53, 6.62]];   // design time -> days (0.25 = sunrise, 0.5 = noon, 0.75 = sunset)
const dtimeAt = (tau) => { let i = 0; while (i < DT.length - 2 && tau > DT[i + 1][0]) i++; const a = DT[i], b = DT[i + 1]; return lerp(a[1], b[1], clamp((tau - a[0]) / (b[0] - a[0]))); };
const skyAt = (dtm) => { const tod = dtm - Math.floor(dtm), el = Math.sin(2 * Math.PI * (tod - 0.25)); return { tod, el, dl: clamp((el + 0.12) / 0.55), dusk: clamp(1 - Math.abs(el) / 0.3) }; };
const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 2.2), easeIn = (k) => Math.pow(clamp(k), 2);
const rigX = (tau) => {                                                                    // jeep centre x over the whole story
  if (tau < 9.9) return lerp(3.6, JEEP_STOP, easeOut(seg(tau, 0.4, 5.2)));
  if (tau < 42) return lerp(JEEP_STOP, -4.2, easeIn(seg(tau, 9.9, 12.9)));
  if (tau < 50) return lerp(3.6, JEEP_STOP, easeOut(seg(tau, 42, 45.4)));
  return lerp(JEEP_STOP, -4.2, easeIn(seg(tau, 50, 52.9)));
};
const rampAng = (tau) => {
  const up = (a, b, from, to) => lerp(from, to, sm(seg(tau, a, b)));
  if (tau < 9) return up(5.2, 5.9, RAMP_UP, RAMP_DN); if (tau < 30) return up(9.2, 9.9, RAMP_DN, RAMP_UP);
  if (tau < 49) return up(45.5, 46.2, RAMP_UP, RAMP_DN); return up(49.4, 50.0, RAMP_DN, RAMP_UP);
};
const RAMP_PIV = [TX + 1.9 * SC, DECK_Y * SC + GY], RAMP_TIP = RAMP_PIV[0] + 2.3 * SC * Math.cos(RAMP_DN);
// digger travel: returns {x, y, z, yaw, tilt}. Tracked machines turn on the spot, so the route is straight legs with pivots.
const PI = Math.PI, LANE_X = 0.92, RAMP_TOP = RAMP_PIV[0];
function diggerPath(tau, rig = JEEP_STOP) {
  const TX = rig + HJ + HT;   // the trailer moves with the jeep: the digger rides on it while it is carried
  const DECK = DECK_Y * SC + GY, onX = TX + 0.1 * SC, offX = TX - 0.02 * SC, tip = RAMP_TIP;
  const slope = (x, dir) => {   // on the ramp: height and pitch (dir +1 = going down towards +x, -1 = going up). The height line is smoothed at both ends, the pitch follows its slope: no sudden tipping
    const a = RAMP_TOP, line = (q) => (q <= a ? DECK : (q >= tip ? GY : lerp(DECK, GY, (q - a) / (tip - a)))), h = 0.07;
    const y = (line(x - h) + line(x) + line(x + h)) / 3, dy = (line(x + h * 1.5) - line(x - h * 1.5)) / (3 * h);
    return { y, tilt: -dir * Math.atan(-dy) };
  };
  if (tau < 5.9) return { x: onX, y: DECK, z: LANEZ, yaw: 0, tilt: 0 };
  if (tau < 7.2) { const x = lerp(onX, LANE_X, sm(seg(tau, 5.9, 7.2))), s = slope(x, 1); return { x, y: s.y, z: LANEZ, yaw: 0, tilt: s.tilt }; }
  if (tau < 7.8) return { x: LANE_X, y: GY, z: LANEZ, yaw: lerp(0, PI / 2, sm(seg(tau, 7.2, 7.8))), tilt: 0 };
  if (tau < 9.0) return { x: LANE_X, y: GY, z: lerp(LANEZ, SITE[1], sm(seg(tau, 7.8, 9.0))), yaw: PI / 2, tilt: 0 };
  if (tau < 9.7) return { x: LANE_X, y: GY, z: SITE[1], yaw: lerp(PI / 2, PI, sm(seg(tau, 9.0, 9.7))), tilt: 0 };
  if (tau < 45.9) return { x: SITE[0], y: GY, z: SITE[1], yaw: PI, tilt: 0 };
  if (tau < 46.5) return { x: SITE[0], y: GY, z: SITE[1], yaw: lerp(PI, 1.5 * PI, sm(seg(tau, 45.9, 46.5))), tilt: 0 };
  if (tau < 47.7) return { x: SITE[0], y: GY, z: lerp(SITE[1], LANEZ, sm(seg(tau, 46.5, 47.7))), yaw: 1.5 * PI, tilt: 0 };
  if (tau < 48.3) return { x: SITE[0], y: GY, z: LANEZ, yaw: lerp(1.5 * PI, PI, sm(seg(tau, 47.7, 48.3))), tilt: 0 };
  if (tau < 49.5) { const x = lerp(SITE[0], offX, sm(seg(tau, 48.3, 49.5))), s = slope(x, -1); return { x, y: s.y, z: LANEZ, yaw: PI, tilt: s.tilt }; }
  return { x: offX, y: DECK, z: LANEZ, yaw: PI, tilt: 0 };
}
// joint poses: [boom, arm, bucket, slew, carry]
const REST = [0.5, -2.45, -1.45, 0, 0];
const CYCLE = [[0, 0.45, -0.55, 0.2, 0, 0], [0.16, 0.2, -1.2, -0.1, 0, 0], [0.36, 0.3, -0.95, -1.25, 0, 1], [0.54, 0.7, -0.8, -1.2, 1.15, 1], [0.68, 0.7, -0.8, 0.35, 1.15, 0], [0.86, 0.5, -0.65, 0.3, 0.3, 0], [1, 0.45, -0.55, 0.2, 0, 0]];
function cyclePose(u) { u = u - Math.floor(u); let i = 0; while (i < CYCLE.length - 2 && u > CYCLE[i + 1][0]) i++; const a = CYCLE[i], b = CYCLE[i + 1], k = sm((u - a[0]) / (b[0] - a[0])); return [1, 2, 3, 4, 5].map((j) => lerp(a[j], b[j], k)); }

export function createRentalSim(S, { top = 0.82, w = 2.9, d = 1.8 } = {}) {
  const M = makeMats(), grp = new THREE.Group(); S.add(grp); const hw = w / 2, hd = d / 2;
  // ---- scenery (merged per material) ----
  const sk = Mk();
  sk.box('grass', w - 0.02, 0.02, d - 0.02, 0, 0.01, 0);
  sk.box('grass', w - 0.02, 0.02, 1.15, 0, 0.01, hd + 0.575);   // lawn in front of the fence: hides the plinth side when the camera sits low and close
  [[-0.8, 1.25, 0.8, 0.3], [0.5, 1.4, 0.9, 0.3], [-0.1, 1.7, 1.2, 0.35], [1.1, 1.2, 0.5, 0.25]].forEach(([x, z, a, b]) => sk.add('grass2', new THREE.CylinderGeometry(0.5, 0.5, 0.004, 20), x, 0.0215, z, 0, 0, 0, a, 1, b));
  [[-0.9, 0.12, 0.5, 0.3], [-0.2, -0.5, 0.6, 0.2], [-1.2, -0.3, 0.4, 0.3], [1.3, 0.6, 0.3, 0.2], [-0.1, 0.78, 0.7, 0.14]].forEach(([x, z, a, b]) => sk.add('grass2', new THREE.CylinderGeometry(0.5, 0.5, 0.004, 20), x, 0.0215, z, 0, 0, 0, a, 1, b));
  sk.box('gravel', w - 0.02, 0.004, 0.32, 0, 0.0222, LANEZ); sk.box('soil', 1.5, 0.004, 0.8, 0.72, 0.0225, -0.22);
  [-1.25, -1.0, -0.75].forEach((x) => sk.cyl('cone', 0.005, 0.02, 0.06, x, 0.052, LANEZ + 0.2, 0, 0, 0, 10));
  sk.box('wood', 0.36, 0.2, 0.26, -1.15, 0.12, -0.6); sk.box('roof', 0.42, 0.02, 0.34, -1.15, 0.235, -0.6, 0, 0, 0); sk.box('dark', 0.08, 0.14, 0.02, -1.15, 0.1, -0.468); sk.box('lamp', 0.07, 0.06, 0.02, -1.28, 0.15, -0.468);
  [[-0.55, -0.72, 1, 0], [-0.05, -0.75, 1.2, 1], [-1.35, -0.1, 0.9, 0], [1.38, -0.72, 1.1, 1], [0.35, -0.78, 0.8, 0]].forEach(([x, z, sc, pine]) => {
    sk.cyl('trunk', 0.012 * sc, 0.02 * sc, 0.14 * sc, x, 0.09 * sc + 0.02, z, 0, 0, 0, 8);
    if (pine) { [0, 1, 2].forEach((n) => sk.cyl(n % 2 ? 'leaf2' : 'leaf', 0.0, (0.11 - n * 0.026) * sc, 0.13 * sc, x, (0.2 + n * 0.085) * sc + 0.02, z, 0, 0, 0, 12)); }
    else { sk.ico('leaf', 0.09 * sc, x, 0.24 * sc + 0.02, z, 1.1, 0.95, 1.05, 2); sk.ico('leaf2', 0.065 * sc, x + 0.05 * sc, 0.3 * sc + 0.02, z + 0.02 * sc, 1, 0.9, 1, 2); sk.ico('leaf', 0.06 * sc, x - 0.05 * sc, 0.29 * sc + 0.02, z - 0.02 * sc, 1, 0.9, 1, 2); sk.ico('leaf2', 0.05 * sc, x + 0.01 * sc, 0.35 * sc + 0.02, z, 1, 0.85, 1, 2); }
  });
  for (let i = 0; i < 12; i++) sk.rbox('leaf2', 0.24, 0.07, 0.08, 0.02, -1.3 + i * 0.24, 0.055, -0.84);
  // foreground: a low wooden fence with posts along the near edge of the grass, flowers and shrubs (fills the empty foreground)
  { const fz = 0.8; for (let i = 0; i < 15; i++) { const x = -1.42 + i * 0.2; sk.box('wood', 0.028, 0.13, 0.028, x, 0.085, fz); } [0.075, 0.125].forEach((y) => sk.box('wood', 2.86, 0.018, 0.014, 0, y, fz + 0.012));
    [[-1.2, 0.7], [-0.75, 0.72], [-0.3, 0.68], [0.25, 0.72], [0.7, 0.69], [1.15, 0.72]].forEach(([x, z], i) => { sk.ico('leaf2', 0.05, x, 0.055, z, 1.3, 0.8, 1, 1); sk.ico(i % 2 ? 'cone' : 'white', 0.014, x + 0.02, 0.085, z + 0.01, 1, 1, 1, 1); }); }
  [[0.7, -0.62], [1.35, -0.4], [0.62, 0.0], [-0.3, 0.1]].forEach(([x, z], i) => sk.ico('stone', 0.022 + i * 0.004, x, 0.03, z, 1, 0.7, 1.2, 0));
    sk.build(grp, M);
  // dynamic scenery
  const trench = new THREE.Mesh(new THREE.BoxGeometry(1, 0.004, 1), M.trench), heap = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), M.spoil); grp.add(trench, heap);
  const pk = Mk(); [0, 0.11, 0.22].forEach((x) => pk.cyl('pipe', 0.016, 0.016, 0.1, x, 0.034, 0, 0, 0, Math.PI / 2, 10));
  const pipes = pk.build(grp, M).pipe; pipes.position.set(SITE[0] - 0.62, 0, SITE[1]);
  // sky backdrop + calendar board
  const sky = cvs(1024, 1000), skyMat = new THREE.MeshBasicMaterial({ map: sky.t, color: 0xd8d8d8, toneMapped: false }), skyM = new THREE.Mesh(new THREE.PlaneGeometry(w + 6.0, 7.0), skyMat); skyM.position.set(0, 0.02 + 3.5, -hd + 0.015);   // tall + wide: the phone story camera looks up and is wide (fov 100)
  grp.add(skyM);
  const cal = cvs(512, 300), calMat = new THREE.MeshBasicMaterial({ map: cal.t, color: 0xdcdcdc, toneMapped: false }), calM = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.293), calMat); calM.position.set(0.3, 0.3, -0.5); grp.add(calM);
  const ck = Mk(); [-0.2, 0.2].forEach((x) => ck.box('frame', 0.025, 0.3, 0.025, x, 0.17, -0.55 - 0.02)); ck.box('frame', 0.54, 0.02, 0.03, 0.0, 0.452, -0.55); ck.box('frame', 0.54, 0.02, 0.03, 0.0, 0.147, -0.55); const ckm = ck.build(grp, M); Object.values(ckm).forEach((m) => { m.position.x += 0.12; });
  // vehicles
  const jeep = buildJeep(M), tr = buildTrailer(M), dig = buildDigger(M); grp.add(jeep, tr.g, dig.root); dig.root.scale.setScalar(SC);
  { const bc = cvs(64, 64); const g = bc.x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.55, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); bc.x.fillStyle = g; bc.x.fillRect(0, 0, 64, 64); bc.t.needsUpdate = true; M.blob.map = bc.t; M.blob.needsUpdate = true; }
  const blobG = new THREE.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2); const blobs = [0, 1, 2].map(() => { const b = new THREE.Mesh(blobG, M.blob); b.position.y = GY + 0.002; grp.add(b); return b; });
  // work-light glow on the ground at night
  const gc = cvs(128, 128); { const g = gc.x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,236,170,0.9)'); g.addColorStop(1, 'rgba(255,236,170,0)'); gc.x.fillStyle = g; gc.x.fillRect(0, 0, 128, 128); gc.t.needsUpdate = true; }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: gc.t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = GY + 0.004; grp.add(glow);
  let L = 'en', skyKey = '', calKey = '';
  // ---- work gate / progress, precomputed so scrubbing is deterministic ----
  const gate = (tau) => { const s = skyAt(dtimeAt(tau)); return sm(seg(tau, 9.8, 11.2)) * (1 - sm(seg(tau, 41, 43))) * sm(clamp((s.dl - 0.3) / 0.35)); };
  const N = 540, cum = new Float32Array(N + 1); for (let i = 1; i <= N; i++) cum[i] = cum[i - 1] + gate(i * 0.1) * 0.1; const CT = cum[420];
  const cumAt = (tau) => { const f = clamp(tau / 54) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i); };
  // ---- canvases ----
  function drawSky(dtm, s) {
    const x = sky.x, W2 = sky.w, H2 = sky.h, day = s.dl, g = x.createLinearGradient(0, 0, 0, H2);
    const mix = (a, b, k) => a.map((v, i) => Math.round(lerp(v, b[i], k))), rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const topN = [10, 18, 48], botN = [30, 40, 74], topD = [96, 168, 226], botD = [200, 226, 242], topS = [76, 70, 120], botS = [250, 160, 98];
    let t = mix(topN, topD, day), b = mix(botN, botD, day); t = mix(t, topS, s.dusk * 0.75); b = mix(b, botS, s.dusk * 0.9);
    g.addColorStop(0, rgb(t)); g.addColorStop(1, rgb(b)); x.fillStyle = g; x.fillRect(0, 0, W2, H2);
    if (day < 0.75) { x.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const px = (i * 97.3) % W2, py = ((i * 61.7) % (H2 * 0.86)); x.globalAlpha = (1 - day / 0.75) * (0.35 + 0.65 * ((i * 13) % 7) / 7); x.fillRect(px, py, 2, 2); } x.globalAlpha = 1; }
    const orb = (u, col, r, glowCol) => { if (u < -0.05 || u > 1.05) return; const px = lerp(60, W2 - 60, u), py = H2 * 0.905 - Math.sin(Math.PI * clamp(u)) * H2 * 0.30; const gr = x.createRadialGradient(px, py, 2, px, py, r * 3.2); gr.addColorStop(0, glowCol); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(px - r * 3.2, py - r * 3.2, r * 6.4, r * 6.4); x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
    orb((s.tod - 0.25) / 0.5, '#fff3c4', 26, 'rgba(255,230,150,0.55)'); const mu = ((s.tod < 0.25 ? s.tod + 1 : s.tod) - 0.75) / 0.5; orb(mu, '#eef2ff', 20, 'rgba(190,205,255,0.4)');
    x.globalAlpha = 0.55 * (0.4 + 0.6 * day); x.fillStyle = '#fff'; [[0.2, 0.62, 90, 22], [0.62, 0.68, 120, 26], [0.86, 0.56, 80, 18]].forEach(([u, v, rw, rh], i) => { const px = ((u + dtm * 0.06 * (i + 1)) % 1.2 - 0.1) * W2; x.beginPath(); x.ellipse(px, v * H2, rw, rh, 0, 0, 7); x.fill(); }); x.globalAlpha = 1;
    x.fillStyle = `rgb(${Math.round(lerp(18, 90, day))},${Math.round(lerp(28, 124, day))},${Math.round(lerp(40, 98, day))})`; x.beginPath(); x.moveTo(0, H2); x.lineTo(0, H2 * 0.905); for (let i = 0; i <= 24; i++) x.lineTo(i * W2 / 24, H2 * (0.912 - 0.03 * Math.sin(i * 0.9) - 0.018 * Math.sin(i * 2.3))); x.lineTo(W2, H2); x.fill();
    sky.t.needsUpdate = true;
  }
  const DAYN = { en: ['Day', 'Mon Tue Wed Thu Fri Sat Sun'.split(' ')], pt: ['Dia', 'Seg Ter Qua Qui Sex Sáb Dom'.split(' ')] };
  function drawCal(dayIdx) {
    const x = cal.x, [lab, nm] = DAYN[L]; x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 512, 300); x.fillStyle = '#b4693a'; x.fillRect(0, 0, 512, 86);
    x.fillStyle = '#fff'; x.font = '700 58px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(lab + ' ' + Math.min(7, dayIdx + 1), 256, 46);
    for (let i = 0; i < 7; i++) { const px = 22 + i * 68, on = i === dayIdx, past = i < dayIdx; x.fillStyle = on ? '#1f74d9' : (past ? '#e5decd' : '#fffdf8'); x.strokeStyle = '#8c8372'; x.lineWidth = 3; x.fillRect(px, 110, 60, 150); x.strokeRect(px, 110, 60, 150);
      x.fillStyle = on ? '#fff' : '#2c3036'; x.font = '700 30px sans-serif'; x.fillText(nm[i], px + 30, 138); x.font = '700 42px Georgia, serif'; x.fillText(String(i + 1), px + 30, 190);
      if (past) { x.strokeStyle = '#b4693a'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + 14, 224); x.lineTo(px + 26, 240); x.lineTo(px + 48, 212); x.stroke(); } }
    cal.t.needsUpdate = true;
  }
  const mats = Object.values(M).filter((m) => m.userData.base), _c = new THREE.Color();
  function tone(s) {
    _c.copy(NIGHT).lerp(DAYC, s.dl); const w2 = s.dusk * 0.55 * Math.min(1, s.dl * 1.6 + 0.2), r = _c.r * lerp(1, WARM.r, w2), gg = _c.g * lerp(1, WARM.g, w2), bb = _c.b * lerp(1, WARM.b, w2);
    mats.forEach((m) => { if (m.isMeshBasicMaterial) { m.color.copy(m.userData.base).multiplyScalar(lerp(1, 0.42, s.dl)); return; } m.color.copy(m.userData.base); m.color.r *= r; m.color.g *= gg; m.color.b *= bb; m.emissive.copy(m.color); });
    skyMat.color.setScalar(1);
  }
  const place = (o, x, y, z, yaw) => { o.position.set(x, y, z); o.rotation.y = yaw; };
  function apply(tau, root) {
    clipU.uO.value.setFromMatrixPosition(root.matrixWorld); clipU.uA.value.set(1, 0, 0).transformDirection(root.matrixWorld);
    const dtm = dtimeAt(tau), s = skyAt(dtm), jx = rigX(tau);
    tone(s); const sk2 = Math.round(dtm * 50) + L; if (sk2 !== skyKey) { skyKey = sk2; drawSky(dtm, s); }
    const dayIdx = Math.min(6, Math.max(0, Math.floor(dtm))), ck2 = dayIdx + L; if (ck2 !== calKey) { calKey = ck2; drawCal(dayIdx); }
    // jeep + trailer
    jeep.visible = tr.g.visible = !(tau > 13.2 && tau < 41.5);   // the rig is away while the digger works: skip its draw calls
    place(jeep, jx, GY, LANEZ, Math.PI); place(tr.g, jx + HJ + HT, GY, LANEZ, Math.PI); tr.ramps.rotation.z = rampAng(tau);
    // digger
    const dp = diggerPath(tau, jx); place(dig.root, dp.x, dp.y, dp.z, dp.yaw); dig.tilt.rotation.z = dp.tilt;
    const wk = gate(tau), arrived = tau > 9.6 && tau < 44, cy = cyclePose(cumAt(tau) / 2.8), k = arrived ? wk : 0, P = REST.map((v, i) => lerp(v, cy[i], k));
    dig.boom.rotation.z = P[0]; dig.arm.rotation.z = P[1]; dig.bucket.rotation.z = P[2]; dig.upper.rotation.y = P[3]; dig.mound.visible = P[4] > 0.5 && wk > 0.3; dig.fixRams();
    // trench + heap + pipe grow with the work done
    const p = clamp(cumAt(tau) / CT), len = 0.05 + 0.3 * p;
    trench.visible = tau > 9.7 && tau < 44; trench.scale.set(len, 1, 0.085); trench.position.set(SITE[0] - 0.3 - len / 2, 0.0246, SITE[1]);
    const hs = 0.02 + 0.1 * Math.sqrt(p); heap.visible = trench.visible; heap.scale.set(hs * 1.3, hs * 0.75, hs); heap.position.set(SITE[0] - 0.02, 0.02, SITE[1] + 0.3);
    pipes.visible = p > 0.55 && trench.visible;
    // soft blobs
    const bl = (b, x, z, sx, sz, yaw, vis) => { b.visible = vis; b.position.x = x; b.position.z = z; b.scale.set(sx, 1, sz); b.rotation.y = yaw; };
    bl(blobs[0], jx, LANEZ, 0.58, 0.26, 0, true); bl(blobs[1], jx + HJ + HT - 0.02, LANEZ, 0.62, 0.26, 0, true); bl(blobs[2], dp.x, dp.z, 0.34, 0.22, dp.yaw, dp.y < GY + 0.01);
    // night work light glow in front of the digger
    const night = 1 - s.dl; glow.visible = night > 0.2 && tau > 10 && tau < 44; glow.material.opacity = 0.75 * night; glow.position.x = SITE[0] - 0.2; glow.position.z = SITE[1];
  }
  // phone portrait story camera: high and fairly steep (looks down on the table), root-local. CAM(t, fx, h, cz, lz, ly): x, height above the table top, camera z, look z, look height
  const CAM = (t, fx, h, cz, lz = -0.3, ly = 0.2, fov = 50) => [t, [fx, top + h, cz], [fx, top + ly, lz], fov];
  // phone portrait: vertical fov up to 100 (key fov 56) so the whole jeep + trailer fits across the narrow screen; camera higher and looking down a little
  const F = 56;   // portrait: x1.8, capped at 100 in main.js. stories3 narrows it in landscape
  const keys = [CAM(0, 0.6, 0.9, 2.1, 0.46, 1.05, F), CAM(3.5, 0.0, 0.9, 2.1, 0.46, 1.05, F), CAM(5.2, -0.12, 0.9, 2.1, 0.46, 1.05, F), CAM(6.0, -0.12, 0.9, 2.1, 0.46, 1.05, F), CAM(6.8, 0.05, 1.05, 2.45, 0.46, 1.15, F), CAM(7.4, 0.05, 1.05, 2.45, 0.46, 1.15, F), CAM(8.4, 0.65, 0.7, 1.4, 0.3, 0.5, F), CAM(9.4, 0.65, 1.0, 1.4, 0.0, 0.3, F), CAM(11, 0.6, 1.2, 0.7, -0.6, 0.35, F), CAM(36, 0.6, 1.2, 0.7, -0.6, 0.35, F), CAM(42, 0.2, 0.9, 2.1, 0.46, 1.05, F), CAM(45.4, -0.12, 0.9, 2.1, 0.46, 1.05, F), CAM(46.4, 0.05, 1.05, 2.45, 0.46, 1.15, F), CAM(48.9, 0.05, 1.05, 2.45, 0.46, 1.15, F), CAM(49.5, -0.12, 0.9, 2.1, 0.46, 1.05, F), CAM(50.4, -0.12, 0.9, 2.1, 0.46, 1.05, F), CAM(53, -0.6, 0.9, 2.1, 0.46, 1.05, F)];
  // landscape (desktop): one calm, higher view of the whole lane, then in on the work site
  const FL = 40, LW = (t) => CAM(t, 0.05, 1.1, 2.2, 0.3, 0.2, FL), LS = (t) => CAM(t, 0.55, 1.0, 1.7, -0.2, 0.2, FL);
  const keysL = [LW(0), LW(8.4), LS(10.6), LS(36), LW(42), LW(53)];
  return { apply, keys, keysL, setLang(l) { L = l === 'pt' ? 'pt' : 'en'; skyKey = calKey = ''; }, group: grp, parts: { jeep, tr, dig, M } };
}
