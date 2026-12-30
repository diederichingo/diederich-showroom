// v0.9.4 draft: the yard "Start the process" story (digger work) now BUILDS something: Tom's blue mini digger digs and shapes
// a natural swimming pool (deep swimming zone + shallow planted shelf), then stone edging, gravel, a small deck, plants and clear
// water. The finished pool stays in view to the end, the digger parked beside it. Nothing is filled back in.
// Design clock (seconds) = POOL_ANCH; setTiming() stretches the voiced steps to their clips (same scheme as the rental desk story).
import * as THREE from 'three';
import { sm, seg, V, lerp, mat, figure, keyPath } from '../storykit.js?v=0.9.16';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));   // (storykit's clamp is 0..1 only)

export const POOL_ANCH = [0.4, 6.0, 12.5, 22.0, 28.5, 36.5, 44.0];
export const POOL_SILENT_LEN = POOL_ANCH.slice(1).map((t, i) => t - POOL_ANCH[i]);
export const POOL_VOICE_BEAT = 0.9;

// ---- pool shape (world metres). Ground of the yard is y = 0. ----
const C = { x: 41.0, z: -35.2 }, A = 3.2, B = 1.7;                     // pool centre, half axes
const SW = { x: C.x + 0.8, z: C.z + 0.05, a: 1.9, b: 1.0 };             // deep swimming zone (east); the west part is the planted shelf
const SHELF = 0.30, DEEP = 1.45, WATER = -0.07;   // v0.9.13: deeper swimming zone so the dig reads as a real hole
const wob = (th) => 1 + 0.07 * Math.sin(2 * th + 0.5) + 0.05 * Math.cos(3 * th - 0.4) + 0.03 * Math.sin(5 * th + 1.1);
const qOf = (x, z) => { const u = (x - C.x) / A, v = (z - C.z) / B; return Math.hypot(u, v) / wob(Math.atan2(v, u)); };
const q2Of = (x, z) => Math.hypot((x - SW.x) / SW.a, (z - SW.z) / SW.b);
const rim = (th, s = 1) => { const r = wob(th) * s; return [C.x + Math.cos(th) * A * r, C.z + Math.sin(th) * B * r]; };
function depthFin(x, z) { const q = qOf(x, z); if (q >= 1) return 0; let d = SHELF * sm((1 - q) / 0.17); const q2 = q2Of(x, z); if (q2 < 1) d += (DEEP - SHELF) * sm((1 - q2) / 0.6); return d; }
const noise = (x, z) => 0.6 * Math.sin(x * 5.3 + z * 2.1) * Math.cos(z * 4.7 - x * 1.3) + 0.4 * Math.sin(x * 11.1 + z * 9.3);
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// spoil heap (later a planted bank) south-east of the digger
// v0.9.13: the spoil heap sits EAST of the pool, in clear view of the camera (it was south, hidden behind the digger)
const BERM = { x: 45.55, z: -35.3, a: 1.05, b: 2.0 };
const bermShape = (x, z) => { const u = (x - BERM.x) / BERM.a, v = (z - BERM.z) / BERM.b; return Math.exp(-(u * u + v * v) * 1.15); };
const BERM_OLD = null;
// digger work stations along the south edge (facing north), park spot east of the berm
const ST = [39.4, 41.05, 42.7], SZ = -38.3, PARK = { x: 45.5, z: -38.0, ry: -2.2 };
const DIG = { t0: 12.7, t1: 21.8 }, SHAPE = { t0: 22.2, t1: 28.0 };
const NCYC = 2;   // scoops per station
const stDur = (DIG.t1 - DIG.t0) / ST.length;

// colours
const COL = { meadow: 0x55673a, meadow2: 0x6d7a45, top: 0x5a4330, sub: 0x8f6339, clay: 0x8d7b63, clayDeep: 0x5f5448, gravel: 0xa99c82, ring: 0xc4b89d, rimc: 0x2e2b27, bank: 0x5d7340 };
const cHex = Object.fromEntries(Object.entries(COL).map(([k, v]) => [k, new THREE.Color(v)]));

export function createPoolDig(W, caps) {
  const root = new THREE.Group(); W.scene.add(root); root.visible = false; root.name = 'poolStory'; root.userData.noLOD = true;   // distance culling is handled below, together with the yard floor
  // ---------- design-time helpers ----------
  // dig progress 0..1 driven by the scoops (advances only while the bucket drags through the ground)
  const cycleAt = (tau) => { const u = clamp((tau - DIG.t0) / stDur, 0, ST.length - 1e-6); const s = Math.floor(u), f = u - s; const MOVE = 0.16; const k = f < MOVE ? -1 : ((f - MOVE) / (1 - MOVE)) * NCYC; return { s, f, move: f < MOVE ? f / MOVE : 1, c: k < 0 ? -1 : Math.floor(k), k: k < 0 ? 0 : k - Math.floor(k) }; };
  const pDigAt = (tau) => { if (tau <= DIG.t0) return 0; if (tau >= DIG.t1) return 1; const cy = cycleAt(tau); const n = ST.length * NCYC; const done = cy.s * NCYC + Math.max(0, cy.c); const drag = cy.c < 0 ? 0 : sm(seg(cy.k, 0.3, 0.6)); return clamp((done + drag) / n); };
  const WD = 0.38;
  const amountAt = (x, p) => { const o = clamp((x - (C.x - A * 1.08)) / (2.16 * A)); return sm(clamp((p * (1 + WD) - o) / WD)); };
  function profile(x, z, tau, out) {
    const q = qOf(x, z), p = pDigAt(tau), shp = sm(seg(tau, SHAPE.t0, SHAPE.t1)), fin = sm(seg(tau, 29.2, 32.2)), green = sm(seg(tau, 31.0, 35.5));
    let d = 0, am = 0;
    if (q < 1.08) {
      am = amountAt(x, p); const df = depthFin(x, z);
      const rough = clamp(df * 0.8 + 0.22 * sm((1 - q) / 0.09) + 0.06 * noise(x, z) * sm((1 - q) / 0.12), 0, DEEP);
      d = lerp(am * rough, df, shp);
    }
    const bf = bermShape(x, z), bh = bf * (lerp(1.35 * p, 0.62, fin) + 0.07 * noise(x * 1.3, z) * (1 - shp) * p);
    const y = -d + bh + 0.03;
    // colour
    const n = 0.5 + 0.5 * noise(x * 0.7, z * 0.9);
    const c = out.c.copy(cHex.meadow).lerp(cHex.meadow2, n);
    const tramp = clamp(sm((1.75 - q) / 0.5) * Math.max(p > 0 ? 0.8 : 0, 0) * (1 - green) + (Math.abs(z - SZ) < 0.9 && x > 38.4 && x < 46 ? 0.75 * clamp(p * 4) * (1 - green) : 0));
    c.lerp(cHex.top, tramp);
    if (d > 0.004) { const cut = out.c2.copy(cHex.top).lerp(cHex.sub, clamp(d / 0.45)); cut.lerp(out.c3.copy(cHex.clay).lerp(cHex.clayDeep, clamp((d - SHELF) / (DEEP - SHELF))), shp); c.lerp(cut, clamp(d / 0.06)); }
    if (d > 0.02) c.multiplyScalar(1 - 0.55 * clamp(d / DEEP) * (1 - 0.25 * shp));
    if (bf > 0.05) c.lerp(out.c2.copy(cHex.top).lerp(cHex.bank, green), clamp(bh / 0.12));
    if (fin > 0) { if (q < 0.99 && q2Of(x, z) > 1.0) c.lerp(cHex.gravel, fin * sm((0.99 - q) / 0.05) * 0.85); const ring = sm((q - 0.93) / 0.05) * sm((1.24 - q) / 0.06); c.lerp(cHex.ring, fin * ring * 0.9); }
    out.y = y; out.d = d; return out;
  }
  const scratch = { c: new THREE.Color(), c2: new THREE.Color(), c3: new THREE.Color(), y: 0, d: 0 };
  const hAt = (x, z, tau) => profile(x, z, tau, scratch).y;

  // ---------- terrain: an elliptical polar grid that fades into the yard at its rim ----------
  const TC = { x: 41.6, z: -36.3 }, TA = 6.1, TB = 4.55, NR = 60, NS = 140;
  const rimW = (ph) => 1 + 0.06 * Math.sin(3 * ph + 0.7) + 0.04 * Math.cos(5 * ph);
  const NV = 1 + NR * NS, P = new Float32Array(NV * 3), CA = new Float32Array(NV * 3), SR = new Float32Array(NV), idx = [];
  P[0] = TC.x; P[2] = TC.z; SR[0] = 0;
  for (let i = 1; i <= NR; i++) { const s = Math.pow(i / NR, 0.9); for (let j = 0; j < NS; j++) { const ph = (j / NS) * Math.PI * 2, k = 1 + (i - 1) * NS + j, r = s * rimW(ph); P[k * 3] = TC.x + Math.cos(ph) * TA * r; P[k * 3 + 2] = TC.z + Math.sin(ph) * TB * r; SR[k] = s; } }
  for (let j = 0; j < NS; j++) idx.push(0, 1 + (j + 1) % NS, 1 + j);
  for (let i = 1; i < NR; i++) for (let j = 0; j < NS; j++) { const a = 1 + (i - 1) * NS + j, b = 1 + (i - 1) * NS + (j + 1) % NS, c = a + NS, d = b + NS; idx.push(a, b, c, b, d, c); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(P, 3)); tg.setAttribute('color', new THREE.BufferAttribute(CA, 3)); tg.setIndex(idx);
  tg.boundingSphere = new THREE.Sphere(new THREE.Vector3(TC.x, -0.3, TC.z), 9.0);
  const terrM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, envMapIntensity: 0.35 });
  // dusk: the vertex colours glow a little on their own so the dig reads on a phone (same idea as storykit mat()'s warm emissive)
  terrM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.3;'); };
  const terrain = new THREE.Mesh(tg, terrM); terrain.name = 'poolTerrain'; root.add(terrain);
  const rimCol = cHex.rimc;
  let lastTau = -1;
  function morph(tau) {
    const key = Math.round(clamp(tau, 12.0, 36.0) * 30); if (key === lastTau) return; lastTau = key;
    for (let k = 0; k < NV; k++) { const x = P[k * 3], z = P[k * 3 + 2], r = profile(x, z, tau, scratch), f = sm((1 - SR[k]) / 0.22); P[k * 3 + 1] = lerp(0.004, r.y, f); const c = scratch.c.lerp(rimCol, 1 - f); CA[k * 3] = c.r; CA[k * 3 + 1] = c.g; CA[k * 3 + 2] = c.b; }
    tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.computeVertexNormals();
  }

  // ---------- water ----------
  const shp = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const [x, z] = rim((i / 96) * Math.PI * 2, 1.0); i ? shp.lineTo(x - C.x, -(z - C.z)) : shp.moveTo(x - C.x, -(z - C.z)); }
  const wg = new THREE.ShapeGeometry(shp, 2); wg.rotateX(-Math.PI / 2);
  // v0.9.13: clear but reflective water: low roughness + metalness so the dusk sky and warm LED strips of the environment map mirror on it
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3a8f96, roughness: 0.04, metalness: 0.75, transparent: true, opacity: 0.9, depthWrite: false, emissive: 0x0c3036, emissiveIntensity: 0.45, envMapIntensity: 3.0 });
  waterM.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = { value: 0 }; waterM.userData.uWT = sh.uniforms.uWT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n uniform float uWT; varying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n uniform float uWT; varying vec3 vWP;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  { float wx = vWP.x * 3.1 + uWT * 0.7, wz = vWP.z * 3.7 - uWT * 0.5; normal = normalize(normal + vec3(sin(wx + wz * 0.6) * 0.07, 0.0, cos(wz - wx * 0.4) * 0.07)); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  { float rp = sin(vWP.x * 2.3 + uWT * 0.9) * sin(vWP.z * 2.9 - uWT * 0.6); totalEmissiveRadiance += vec3(0.10, 0.07, 0.05) * smoothstep(0.55, 1.0, rp); }');
  };
  const water = new THREE.Mesh(wg, waterM); water.name = 'poolWater'; water.position.set(C.x, -DEEP, C.z); water.renderOrder = 3; root.add(water);

  // ---------- stone edging, deck, plants (instanced) ----------
  const DECK = { th0: -0.42, th1: 0.42 };
  const stoneList = []; { const N = 62; for (let i = 0; i < N; i++) { const th = DECK.th1 + (i / N) * (Math.PI * 2 - (DECK.th1 - DECK.th0)); const big = i % 9 === 4; const [x, z] = rim(th, 1.035 + 0.02 * hash(i)); stoneList.push({ x, z, th, s: [lerp(1.0, 1.6, hash(i + 3)) * (big ? 1.5 : 1), lerp(0.42, 0.62, hash(i + 5)) * (big ? 1.5 : 1), lerp(0.8, 1.2, hash(i + 7)) * (big ? 1.3 : 1)], ry: hash(i + 9) * 6.3, o: i / N, c: [0x9b958a, 0x8a8172, 0xb2a993, 0x7b776e, 0xa69a84][i % 5] }); } }
  const stoneGeo = new THREE.DodecahedronGeometry(0.2, 0); stoneGeo.scale(1, 1, 1);
  const stones = new THREE.InstancedMesh(stoneGeo, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), stoneList.length); stoneList.forEach((s, i) => stones.setColorAt(i, new THREE.Color(s.c))); stones.name = 'poolStones'; root.add(stones);
  // deck at the east end (boards run east-west, half over the water) + joists + posts
  const dx0 = rim(0, 1)[0] - 0.9, deckParts = [];
  for (let i = 0; i < 10; i++) deckParts.push({ p: [dx0 + 0.95, 0.15, C.z - 0.95 + i * 0.211], s: [1.9, 0.045, 0.19], c: i % 3 ? 0xb88a5a : 0xa77b4e, o: i / 10 });
  [-0.85, 0, 0.85].forEach((dz, i) => deckParts.push({ p: [dx0 + 0.95, 0.1, C.z + dz], s: [1.95, 0.06, 0.08], c: 0x6d4d33, o: -1 }));
  [[0.12, -0.9], [0.12, 0.9], [0.95, -0.9], [0.95, 0.9]].forEach(([ox, oz]) => deckParts.push({ p: [dx0 + ox, -0.45, C.z + oz], s: [0.09, 1.1, 0.09], c: 0x5b4030, o: -1 }));
  const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), deckParts.length); deckParts.forEach((d, i) => deck.setColorAt(i, new THREE.Color(d.c))); root.add(deck);
  const DECK_TOP = 0.15 + 0.0225;
  // reeds (planted shelf, mostly west), cattail heads, lily pads + flowers, grass tufts and lavender on the bank and lawn
  const reedList = [], headList = [], padList = [], grassList = [];
  { const clumps = [[-0.82, 0.55], [-0.7, -0.5], [-0.93, 0.05], [-0.45, 0.78], [-0.38, -0.8], [0.05, 0.86], [0.2, -0.88], [-0.6, 0.15]];
    clumps.forEach(([u, v], ci) => { const cx = C.x + u * A, cz = C.z + v * B; for (let k = 0; k < 11; k++) { const a = hash(ci * 31 + k) * 6.28, r = 0.08 + 0.26 * hash(ci * 17 + k); const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; if (qOf(x, z) > 0.97 || q2Of(x, z) < 1.05) continue; const h = lerp(0.65, 1.35, hash(ci * 7 + k)); reedList.push({ x, z, h, lx: (hash(k + ci) - 0.5) * 0.25, lz: (hash(k * 3 + ci) - 0.5) * 0.25, c: [0x5f7a3a, 0x7d8b4a, 0x9c8f5a, 0x4f6c34][k % 4], o: hash(ci * 5 + k) }); if (k % 3 === 0) headList.push(reedList.length - 1); } }); }
  { const pads = [[-0.55, 0.05], [-0.48, 0.3], [-0.66, -0.22], [-0.3, -0.45], [-0.2, 0.55], [-0.75, 0.35], [-0.38, 0.12], [-0.6, -0.48], [0.0, -0.62], [-0.12, 0.66]]; pads.forEach(([u, v], i) => padList.push({ x: C.x + u * A, z: C.z + v * B, r: lerp(0.12, 0.2, hash(i)), ry: hash(i + 2) * 6.3, flower: i % 3 === 0, o: hash(i + 4) })); }
  { let n = 0; for (let i = 0; i < 400 && n < 170; i++) { const a = hash(i * 3.1) * 6.28, s = lerp(1.18, 1.9, hash(i * 5.7)); const x = TC.x + Math.cos(a) * TA * 0.82 * s * 0.62, z = TC.z + Math.sin(a) * TB * 0.82 * s * 0.62; const onBank = bermShape(x, z) > 0.25; const q = qOf(x, z); if (!onBank && (q < 1.32 || q > 2.4)) continue; if (Math.abs(z - (C.z)) < 1.2 && x > 43.6) continue; if (z > -32.6) continue; grassList.push({ x, z, h: lerp(0.25, 0.55, hash(i + 1)), lav: onBank && i % 4 === 0, c: [0x6b8a3e, 0x8a9a4e, 0xa59b62, 0x58773a][i % 4], o: hash(i + 9) }); n++; }
    for (let i = 0; i < 46; i++) { const x = BERM.x + (hash(i * 2.3) - 0.5) * 1.7, z = BERM.z + (hash(i * 4.1) - 0.5) * 3.2; grassList.push({ x, z, h: lerp(0.3, 0.55, hash(i + 40)), lav: i % 3 === 0, c: [0x6b8a3e, 0x7f9447, 0x58773a][i % 3], o: hash(i + 77) }); } }
  const reedGeo = new THREE.CylinderGeometry(0.006, 0.016, 1, 5); reedGeo.translate(0, 0.5, 0);
  { const kept = grassList.filter((g) => ((g.x - 36) / 1.95) ** 2 + ((g.z + 39) / 1.75) ** 2 > 1 && Math.hypot(g.x - 38, g.z + 38) > 0.35); grassList.splice(0, grassList.length, ...kept); }   // keep grass off the existing gravel pile and lamp
  const reeds = new THREE.InstancedMesh(reedGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), reedList.length); reedList.forEach((r, i) => reeds.setColorAt(i, new THREE.Color(r.c))); root.add(reeds);
  const heads = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.022, 0.12, 3, 6), new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.9 }), headList.length); root.add(heads);
  const padGeo = new THREE.CircleGeometry(1, 14, 0.25, Math.PI * 2 - 0.25); padGeo.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(padGeo, new THREE.MeshStandardMaterial({ color: 0x3f6f36, roughness: 0.55, side: THREE.DoubleSide }), padList.length); root.add(pads);
  const flowerList = padList.filter((p) => p.flower);
  const flowers = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.06, 7, 1, true), new THREE.MeshStandardMaterial({ color: 0xf3d9e4, roughness: 0.5, emissive: 0x3a2a30, emissiveIntensity: 0.4, side: THREE.DoubleSide }), flowerList.length); root.add(flowers);
  const grassGeo = (() => { const parts = []; for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(0.022, 1, 3); g.translate(0, 0.5, 0); g.rotateZ((i % 2 ? 1 : -1) * (0.12 + 0.05 * i)); g.rotateY(i * 1.05); g.scale(1, 0.7 + 0.06 * i, 1); parts.push(g.index ? g.toNonIndexed() : g); } const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; const ix = []; parts.forEach((g) => { const gi = g.index ? g.toNonIndexed() : g; pos.set(gi.attributes.position.array, o * 3); nor.set(gi.attributes.normal.array, o * 3); o += gi.attributes.position.count; }); const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, o * 3), 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, o * 3), 3)); void ix; return out; })();
  const grass = new THREE.InstancedMesh(grassGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), grassList.length); grassList.forEach((g, i) => grass.setColorAt(i, new THREE.Color(g.lav ? 0x8a6fb8 : g.c))); root.add(grass);
  // v0.9.13: garden planting around the finished pool: shrubs, two small trees, stepping stones, flowers (all instanced)
  const shrubList = [];
  [[-1.25, 0.55], [-1.3, -0.35], [-1.05, 0.95], [-0.55, 1.25], [0.1, 1.3], [0.7, 1.22], [-0.9, -1.05], [-0.3, -1.3], [0.35, -1.32], [0.95, -1.2], [1.3, 0.75], [-1.45, 0.1], [1.25, -0.7], [0.55, 1.55]].forEach(([u, v], i) => {
    const x = C.x + u * A * 1.02, z = C.z + v * B * 1.25; if (qOf(x, z) < 1.2) return; if (x > 43.9 && z > -34.4) return;
    shrubList.push({ x: i === 6 ? 38.95 : i === 3 ? 38.55 : x, z: i === 6 ? -37.55 : i === 3 ? -32.65 : z, s: lerp(0.34, 0.58, hash(i * 3.7)), c: [0x3f6a33, 0x527a38, 0x466f3a, 0x5d7f3c][i % 4], o: hash(i + 21), fl: i % 3 === 1 });
  });
  const shrubGeo = (() => { const a = new THREE.IcosahedronGeometry(1, 1); a.scale(1, 0.82, 1); const b = new THREE.IcosahedronGeometry(0.62, 0); b.translate(0.55, 0.25, 0.2); const c = new THREE.IcosahedronGeometry(0.55, 0); c.translate(-0.45, 0.2, -0.3);
    const parts = [a, b, c].map((g) => (g.index ? g.toNonIndexed() : g)); const n = parts.reduce((t, g) => t + g.attributes.position.count, 0), pos = new Float32Array(n * 3); let o = 0; parts.forEach((g) => { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.computeVertexNormals(); return gg; })();
  const shrubs = new THREE.InstancedMesh(shrubGeo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, emissive: 0x1a2a12, emissiveIntensity: 0.5 }), shrubList.length); shrubList.forEach((q, i) => shrubs.setColorAt(i, new THREE.Color(q.c))); shrubs.name = 'poolShrubs'; root.add(shrubs);
  const bloomList = shrubList.filter((q) => q.fl);
  const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: 0xe9b7d4, roughness: 0.6, emissive: 0x4a2a3a, emissiveIntensity: 0.35 }), bloomList.length * 3); root.add(blooms);
  const treeList = [{ x: 35.8, z: -32.3, s: 0.95, o: 0.1 }, { x: 46.6, z: -38.4, s: 0.85, o: 0.5 }, { x: 43.2, z: -40.2, s: 0.75, o: 0.8 }];
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0x5a3f2c, roughness: 0.9 }), treeList.length); root.add(trunks);
  const canopyGeo = (() => { const a = new THREE.IcosahedronGeometry(0.85, 1); a.scale(1, 0.85, 1); const b = new THREE.IcosahedronGeometry(0.6, 1); b.translate(0.5, 0.3, 0.2); const c = new THREE.IcosahedronGeometry(0.55, 1); c.translate(-0.45, 0.25, -0.25);
    const parts = [a, b, c].map((g) => (g.index ? g.toNonIndexed() : g)); const n = parts.reduce((t, g) => t + g.attributes.position.count, 0), pos = new Float32Array(n * 3); let o = 0; parts.forEach((g) => { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.computeVertexNormals(); return gg; })();
  const canopies = new THREE.InstancedMesh(canopyGeo, new THREE.MeshStandardMaterial({ color: 0x4d7336, roughness: 0.9, flatShading: true, emissive: 0x1d2e14, emissiveIntensity: 0.6 }), treeList.length); treeList.forEach((t, i) => canopies.setColorAt(i, new THREE.Color([0x4d7336, 0x5f7f3a, 0x6b7a3a][i % 3]))); canopies.name = 'poolTrees'; root.add(canopies);
  const stepList = []; for (let i = 0; i < 5; i++) { const th = -2.25 + i * 0.2; const [x, z] = rim(th, 1.2 + 0.1 * (i % 2)); stepList.push({ x, z, s: lerp(0.2, 0.27, hash(i * 9)), ry: hash(i + 3) * 3, o: i / 4 }); }
  const steps = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.08, 0.07, 9), new THREE.MeshStandardMaterial({ color: 0xa9a294, roughness: 0.9, flatShading: true }), stepList.length); root.add(steps);
  const G4 = new THREE.Object3D();
  function garden(tau) {
    const g = (o, a = 32.8, b = 36.2) => sm(seg(tau, a + o * 1.5, a + o * 1.5 + (b - a - 1.5)));
    shrubList.forEach((q, i) => { const k = g(q.o); G4.position.set(q.x, hAtFinal(q.x, q.z) + q.s * 0.55 * k - 0.03, q.z); G4.rotation.set(0, i * 1.3, 0); G4.scale.set(q.s * k + 0.001, q.s * 0.9 * k + 0.001, q.s * k + 0.001); G4.updateMatrix(); shrubs.setMatrixAt(i, G4.matrix); }); shrubs.instanceMatrix.needsUpdate = true; shrubs.visible = tau > 32.8;
    bloomList.forEach((q, i) => { const k = g(q.o, 33.6, 36.6); for (let j = 0; j < 3; j++) { const a = j * 2.1 + i; G4.position.set(q.x + Math.cos(a) * q.s * 0.7, hAtFinal(q.x, q.z) + q.s * (0.75 + 0.25 * j) , q.z + Math.sin(a) * q.s * 0.7); G4.rotation.set(0, 0, 0); G4.scale.setScalar(k + 0.001); G4.updateMatrix(); blooms.setMatrixAt(i * 3 + j, G4.matrix); } }); blooms.instanceMatrix.needsUpdate = true; blooms.visible = tau > 33.6;
    treeList.forEach((t, i) => { const k = g(t.o, 33.0, 36.4); G4.position.set(t.x, hAtFinal(t.x, t.z) + 0.65 * t.s * k, t.z); G4.rotation.set(0, 0, 0); G4.scale.set(t.s, Math.max(0.001, t.s * k), t.s); G4.updateMatrix(); trunks.setMatrixAt(i, G4.matrix);
      G4.position.set(t.x, hAtFinal(t.x, t.z) + 1.3 * t.s * k + 0.45 * t.s * k, t.z); G4.scale.setScalar(Math.max(0.001, t.s * k)); G4.updateMatrix(); canopies.setMatrixAt(i, G4.matrix); });
    trunks.instanceMatrix.needsUpdate = true; canopies.instanceMatrix.needsUpdate = true; trunks.visible = canopies.visible = tau > 33.0;
    stepList.forEach((q, i) => { const k = sm(seg(tau, 31.2 + q.o * 1.2, 31.6 + q.o * 1.2)); G4.position.set(q.x, 0.035 + (1 - k) * 0.5, q.z); G4.rotation.set(0, q.ry, 0); G4.scale.set(q.s, 1, q.s * 0.8); if (k < 0.01) G4.scale.setScalar(0.001); G4.updateMatrix(); steps.setMatrixAt(i, G4.matrix); }); steps.instanceMatrix.needsUpdate = true; steps.visible = tau > 31.2;
  }

  // marking-out: pegs + a white line drawn along the outline
  const pegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), W.M.timberDark || mat(0x6d4d33), 8); root.add(pegs);
  // v0.9.5 draft: the white marking line was at y = 0.03, exactly on the flat story terrain (y = 0.03): z-fighting broke it into
  // dashes. 6 mm above the terrain it draws as one continuous line; it only exists inside the story.
  const LINE_Y = 0.036;
  const NL = 120, lineP = new Float32Array(NL * 6 * 3);
  for (let i = 0; i < NL; i++) { const a0 = (i / NL) * Math.PI * 2, a1 = ((i + 1) / NL) * Math.PI * 2; const [x0, z0] = rim(a0, 1.0), [x1, z1] = rim(a1, 1.0); const nx = -(z1 - z0), nz = x1 - x0, nl = Math.hypot(nx, nz) || 1, w = 0.035; const ox = (nx / nl) * w, oz = (nz / nl) * w; const q = [[x0 - ox, z0 - oz], [x0 + ox, z0 + oz], [x1 - ox, z1 - oz], [x1 + ox, z1 + oz]]; [0, 2, 1, 1, 2, 3].forEach((t, m) => { lineP[(i * 6 + m) * 3] = q[t][0]; lineP[(i * 6 + m) * 3 + 1] = LINE_Y; lineP[(i * 6 + m) * 3 + 2] = q[t][1]; }); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lineP, 3)); lg.computeVertexNormals();
  const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xe9e3d4, side: THREE.DoubleSide })); root.add(line);

  // ---------- the digger, with a working arm ----------
  const dg = W.makeDigger(); dg.name = 'poolDigger'; root.add(dg); dg.updateMatrixWorld(true);
  const kids = dg.children.slice();
  const oBoom = kids.find((c) => c.isMesh && Math.abs(c.rotation.z - 0.5) < 1e-3), oStick = kids.find((c) => c.isMesh && Math.abs(c.rotation.z + 0.95) < 1e-3), oBk = kids.find((c) => c.isGroup);
  const mB = (oBoom && oBoom.material) || W.M.blueMachine, mDk = W.M.digDark, mSt = W.M.steel;
  [oBoom, oStick, oBk].forEach((o) => o && dg.remove(o));
  const PX = -0.12, upper = new THREE.Group(); upper.position.x = PX; dg.add(upper); dg.updateMatrixWorld(true);
  { const bb = new THREE.Box3(), cc = new THREE.Vector3(); kids.forEach((c) => { if (c === oBoom || c === oStick || c === oBk) return; bb.setFromObject(c); bb.getCenter(cc); if (cc.y > 0.55 && cc.x < 0.7) upper.attach(c); }); }
  const LB = 1.62, LS = 1.22, PIV = { x: 0.32 - PX * 0 + 0.0, y: 0.95 };
  const boomG = new THREE.Group(); boomG.position.set(PIV.x, PIV.y, 0); upper.add(boomG);
  { const g1 = new THREE.BoxGeometry(LB, 0.16, 0.15); g1.translate(LB / 2, 0, 0); boomG.add(new THREE.Mesh(g1, mB)); const k1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), mDk); k1.rotation.x = Math.PI / 2; boomG.add(k1); }
  const stickG = new THREE.Group(); stickG.position.set(LB, 0, 0); boomG.add(stickG);
  { const g2 = new THREE.BoxGeometry(LS, 0.12, 0.11); g2.translate(LS / 2, 0, 0); stickG.add(new THREE.Mesh(g2, mB)); const k2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 12), mDk); k2.rotation.x = Math.PI / 2; stickG.add(k2); }
  const bucketG = new THREE.Group(); bucketG.position.set(LS, 0, 0); stickG.add(bucketG);
  { const bm = mSt; const add = (w, h, d, x, y, z, m = bm) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); bucketG.add(b); return b; };
    add(0.42, 0.035, 0.44, 0.21, 0.13, 0); add(0.035, 0.26, 0.44, 0.43, 0.01, 0); const lip = add(0.2, 0.03, 0.44, 0.34, -0.1, 0); lip.rotation.z = 0.5;
    [-0.2, 0.2].forEach((z) => add(0.44, 0.26, 0.02, 0.22, 0.01, z, mDk));
    for (let i = 0; i < 4; i++) add(0.035, 0.09, 0.05, 0.43, -0.16, -0.15 + i * 0.1, mDk);
    const k3 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 10), mDk); k3.rotation.x = Math.PI / 2; bucketG.add(k3); }
  // hydraulic rams (stretched between two points every frame)
  const ramGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8); ramGeo.translate(0, 0.5, 0);
  const rodGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 6); rodGeo.translate(0, 0.5, 0);
  const rams = [0, 1].map(() => { const a = new THREE.Mesh(ramGeo, mDk), b = new THREE.Mesh(rodGeo, mSt); upper.add(a); upper.add(b); return [a, b]; });
  const YAX = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
  function setRam([a, b], p0, p1) { tv.subVectors(p1, p0); const L = tv.length(); tv.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(YAX, tv); a.position.copy(p0); a.quaternion.copy(q); a.scale.set(1, L * 0.58, 1); b.position.copy(p0).addScaledVector(tv, L * 0.5); b.quaternion.copy(q); b.scale.set(1, L * 0.5, 1); }
  // bucket teeth tip relative to the bucket pivot for bucket angle a (arm plane)
  const tipOff = (a) => [0.43 * Math.cos(a) + 0.2 * Math.sin(a), 0.43 * Math.sin(a) - 0.2 * Math.cos(a)];
  // pose the arm: tip (r forward from digger centre, h above digger ground), bucket angle a (absolute, arm plane), slew alpha
  function pose(r, h, a, alpha) {
    upper.rotation.y = alpha; const [ox, oy] = tipOff(a); let wx = r - ox - PX - PIV.x, wy = h - oy - PIV.y;
    let d = Math.hypot(wx, wy); const dmax = LB + LS - 0.02, dmin = Math.abs(LB - LS) + 0.1; if (d > dmax) { wx *= dmax / d; wy *= dmax / d; d = dmax; } if (d < dmin) { wx *= dmin / d; wy *= dmin / d; d = dmin; }
    const t1 = Math.atan2(wy, wx) + Math.acos(clamp((LB * LB + d * d - LS * LS) / (2 * LB * d), -1, 1)); const ex = LB * Math.cos(t1), ey = LB * Math.sin(t1); const sAbs = Math.atan2(wy - ey, wx - ex);
    boomG.rotation.z = t1; stickG.rotation.z = sAbs - t1; bucketG.rotation.z = a - sAbs;
    boomG.updateMatrix(); stickG.updateMatrix();
    setRam(rams[0], tv2.set(0.62, 0.7, 0), V(0.62, 0.13, 0).applyMatrix4(boomG.matrix));
    const sm4 = new THREE.Matrix4().multiplyMatrices(boomG.matrix, stickG.matrix);
    setRam(rams[1], V(0.95, 0.15, 0).applyMatrix4(boomG.matrix), V(-0.18, 0.12, 0).applyMatrix4(sm4));
  }
  const REST_ARM = [1.75, 0.02, -1.95, 0], TRAVEL_ARM = [1.55, 0.55, -2.6, 0];
  const mixArm = (A1, A2, k) => A1.map((v, i) => lerp(v, A2[i], k));

  // ---------- trailer, Tom, soil chunks ----------
  const trl = new THREE.Group(); root.add(trl); { const d = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.4), W.M.char); d.position.y = 0.3; trl.add(d); [[-1.1, 0.8], [-1.1, -0.8], [1.0, 0.8], [1.0, -0.8]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), W.M.rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, z); trl.add(w); }); const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.1), W.M.steel); bar.position.set(-2.3, 0.3, 0); trl.add(bar); const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 1.2), W.M.steel); ramp.position.set(2.05, 0.17, 0); ramp.rotation.z = -0.32; trl.add(ramp); }
  const tom = figure(W, 0x2f6a8f, 1.0); root.add(tom); { const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 4, 10), mat(0xe0701c)); vest.position.y = 0.72; vest.scale.set(1.12, 0.7, 1.12); tom.add(vest); }
  const NCH = 14, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), NCH); for (let i = 0; i < NCH; i++) chunks.setColorAt(i, new THREE.Color([0x6b4d33, 0x8f6339, 0x7a5a42, 0x5a4330][i % 4])); root.add(chunks);
  const orig = () => (W.items && W.items.work && W.items.work.machine) || null;

  // digger route: trailer -> around the west end -> first station
  const ROUTE = [[31.8, -33.6], [34.4, -34.3], [36.4, -36.4], [37.9, -38.1], [ST[0], SZ]];
  const routeLen = (() => { let L = 0; for (let i = 1; i < ROUTE.length; i++) L += Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]); return L; })();
  const along = (pts, k) => { let L = 0; const seglen = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seglen.push(l); L += l; } let d = clamp(k) * L, i = 0; while (i < seglen.length - 1 && d > seglen[i]) { d -= seglen[i]; i++; } const u = clamp(d / seglen[i]); const a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(-(b[1] - a[1]), b[0] - a[0])]; };
  void routeLen;
  const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const FACE_N = -Math.PI / 2;
  const ALPHA_DUMP = 2.25;
  const M4 = new THREE.Object3D(), bw = new THREE.Vector3();
  let dumpFrom = null;

  function apply(tau) {
    morph(tau); if (waterM.userData.uWT) waterM.userData.uWT.value = tau;
    // --- marking out ---
    const markK = seg(tau, 1.4, 5.4), pegsOn = tau > 1.2 && tau < 29.6;
    line.visible = tau > 1.4 && tau < DIG.t0 + 0.6; lg.setDrawRange(0, Math.floor(markK * NL) * 6);
    for (let i = 0; i < 8; i++) { const th = (i / 8) * Math.PI * 2 + 0.2, [x, z] = rim(th, 1.13), k = back(seg(tau, 1.3 + i * 0.45, 1.7 + i * 0.45)) * (pegsOn ? 1 : 0); M4.position.set(x, 0.2 * k, z); M4.rotation.set(0, th, 0.06); M4.scale.setScalar(Math.max(0.001, k)); M4.updateMatrix(); pegs.setMatrixAt(i, M4.matrix); } pegs.instanceMatrix.needsUpdate = true;
    // --- trailer ---
    // v0.9.13: the trailer leaves after unloading, comes back at the end (36.3-38.4) and collects the digger (41.0-43.3)
    let trX;
    if (tau < 6.2) trX = 18; else if (tau < 12.4) trX = lerp(18, 31.8, sm(seg(tau, 6.2, 9.0))); else if (tau < 20) trX = lerp(31.8, 16, sm(seg(tau, 12.4, 15.5)));
    else if (tau < 41.0) trX = lerp(16, 31.8, sm(seg(tau, 36.3, 38.4))); else trX = lerp(31.8, 15, sm(seg(tau, 41.0, 43.3)));
    trl.name = 'poolTrailer'; trl.position.set(trX, 0, -33.6); trl.visible = (tau > 6.0 && tau < 15.4) || (tau > 36.3 && tau < 43.3);
    // --- digger position / heading ---
    let x, z, ry, y0 = 0, arm = TRAVEL_ARM.slice();
    if (tau < 9.6) { x = trX; z = -33.6; ry = 0; y0 = 0.36; }
    else if (tau < 11.9) { const k = sm(seg(tau, 9.6, 11.9)); const r = along(ROUTE, k); x = r[0]; z = r[1]; ry = r[2]; y0 = lerp(0.36, 0, sm(seg(tau, 9.6, 10.2))); }
    else if (tau < DIG.t0) { x = ST[0]; z = SZ; ry = angLerp(0, FACE_N, sm(seg(tau, 11.9, DIG.t0 - 0.1))); }
    else if (tau < SHAPE.t0) { const cy = cycleAt(tau); const xs = cy.s === 0 ? ST[0] : lerp(ST[cy.s - 1], ST[cy.s], sm(cy.move)); x = tau >= DIG.t1 ? lerp(ST[2], ST[1], sm(seg(tau, DIG.t1, SHAPE.t0))) : xs; z = SZ; ry = FACE_N; }
    else if (tau < 28.4) { x = ST[1]; z = SZ; ry = FACE_N; }
    else if (tau < 37.4) { const k = sm(seg(tau, 28.4, 30.6)); const r = along([[ST[1], SZ], [43.6, SZ - 0.25], [PARK.x, PARK.z]], k); x = r[0]; z = r[1]; ry = k < 0.98 ? (k < 0.04 ? angLerp(FACE_N, r[2], k / 0.04) : r[2]) : r[2]; ry = angLerp(ry, PARK.ry, sm(seg(tau, 30.0, 31.0))); }
    else if (tau < 39.9) { // v0.9.13: drives back to the trailer, south of the finished pool, and turns to face it
      const k = sm(seg(tau, 37.4, 39.7)); const r = along([[PARK.x, PARK.z], [43.2, -39.9], [39.0, -39.9], [36.3, -38.2], [34.9, -35.6], [34.95, -33.6]], k);
      x = r[0]; z = r[1]; ry = k < 0.03 ? angLerp(PARK.ry, r[2], k / 0.03) : r[2]; ry = angLerp(ry, Math.PI, sm(seg(tau, 39.5, 40.0))); }
    else { const k = sm(seg(tau, 39.9, 40.9)); x = lerp(34.95, trX, k); z = -33.6; ry = Math.PI; y0 = 0.36 * sm(seg(tau, 39.9, 40.35));
      if (tau >= 41.0) x = trX; }   // loaded: rides away with the trailer
    dg.position.set(x, y0 + (tau >= 9.6 ? Math.max(0, hAt(x, z, tau)) : 0), z); dg.rotation.set(0, ry, 0); dg.visible = tau > 6.0 && tau < 43.3;
    // --- arm ---
    let chunkOn = false;
    if (tau < 9.6) arm = TRAVEL_ARM.slice();
    else if (tau < DIG.t0) arm = mixArm(TRAVEL_ARM, [1.9, 1.3, -2.4, 0], sm(seg(tau, 11.9, DIG.t0)));
    else if (tau < DIG.t1) {
      const cy = cycleAt(tau);
      const fwd = (r) => { const s = Math.sin(dg.rotation.y), c = Math.cos(dg.rotation.y); return [x + c * r, z - s * r]; };
      const rFar = 2.75, rNear = 1.55; const [fx, fz] = fwd(rFar), [nx, nz] = fwd(rNear);
      const hFar = Math.min(0, hAt(fx, fz, tau)) - 0.05, hNear = Math.min(0, hAt(nx, nz, tau)) - 0.02;
      const DUMP = [1.95, 1.15, -2.9, ALPHA_DUMP], HIGH = [1.6, 1.35, -2.9, 0], OPEN = [rFar, hFar + 0.45, -1.25, 0], IN = [rFar, hFar, -1.25, 0], OUT = [rNear, hNear + 0.05, -2.5, 0], DUMPED = [2.05, 1.05, -0.75, ALPHA_DUMP];
      if (cy.c < 0) arm = mixArm(DUMPED, [1.9, 1.3, -2.4, 0], sm(cy.move)); else { const k = cy.k;
        if (k < 0.2) arm = mixArm(cy.c === 0 && cy.s === 0 ? [1.9, 1.3, -2.4, 0] : (cy.c === 0 ? [1.9, 1.3, -2.4, 0] : DUMPED), OPEN, sm(k / 0.2));
        else if (k < 0.3) arm = mixArm(OPEN, IN, sm((k - 0.2) / 0.1));
        else if (k < 0.6) { const u = sm((k - 0.3) / 0.3); arm = mixArm(IN, OUT, u); arm[1] -= Math.sin(u * Math.PI) * 0.12; }
        else if (k < 0.72) arm = mixArm(OUT, HIGH, sm((k - 0.6) / 0.12));
        else if (k < 0.86) arm = mixArm(HIGH, DUMP, sm((k - 0.72) / 0.14));
        else { arm = mixArm(DUMP, DUMPED, sm((k - 0.86) / 0.08)); chunkOn = true; }
        if (cy.c === NCYC - 1 && k >= 0.97 && cy.s < ST.length - 1) arm = mixArm(DUMPED, DUMPED, 1);
      }
    }
    else if (tau < SHAPE.t0) arm = mixArm([2.05, 1.05, -0.75, ALPHA_DUMP], [1.9, 1.2, -2.0, 0], sm(seg(tau, DIG.t1, SHAPE.t0)));
    else if (tau < 28.0) { // trimming the slopes and the shelf: long, level sweeps
      const u = seg(tau, SHAPE.t0, 27.6), sw = Math.sin(u * Math.PI * 4.5), alpha = sw * 0.62; const r = lerp(2.2, 2.75, 0.5 + 0.5 * Math.cos(u * Math.PI * 9));
      const s = Math.sin(dg.rotation.y + alpha), c = Math.cos(dg.rotation.y + alpha); const tx = x + c * r, tz = z - s * r; const h = Math.min(0, hAt(tx, tz, tau)) + 0.02;
      arm = mixArm([1.9, 1.2, -2.0, 0], [r, h, -1.7, alpha], sm(seg(tau, SHAPE.t0, SHAPE.t0 + 0.6)));
      arm = mixArm(arm, TRAVEL_ARM, sm(seg(tau, 27.5, 28.0)));
    }
    else if (tau < 30.6 || (tau >= 37.4 && tau < 41.2)) arm = TRAVEL_ARM.slice();
    else arm = mixArm(TRAVEL_ARM, REST_ARM, sm(seg(tau, 30.6, 31.8)));
    pose(arm[0], arm[1], arm[2], arm[3]);
    // --- soil chunks falling from the bucket onto the heap ---
    dg.updateMatrixWorld(true); bucketG.getWorldPosition(bw);
    const cy = tau > DIG.t0 && tau < DIG.t1 ? cycleAt(tau) : null; const kd = cy && cy.c >= 0 ? seg(cy.k, 0.86, 1.0) : -1;
    if (chunkOn && kd >= 0 && kd < 0.05) dumpFrom = bw.clone();
    for (let i = 0; i < NCH; i++) {
      const u = kd - (i % 5) * 0.06; if (!chunkOn || !dumpFrom || u <= 0 || u >= 1) { M4.position.set(0, -50, 0); M4.scale.setScalar(0.001); }
      else { const jx = (hash(i * 3 + (cy ? cy.c + cy.s * 7 : 0)) - 0.5) * 0.7, jz = (hash(i * 5 + 1) - 0.5) * 0.6; const gx = dumpFrom.x + jx, gz = dumpFrom.z + jz, gy = Math.max(0, hAt(gx, gz, tau)) + 0.04; M4.position.set(lerp(dumpFrom.x, gx, u), lerp(dumpFrom.y - 0.15, gy, u * u), lerp(dumpFrom.z, gz, u)); M4.scale.setScalar(0.8 + hash(i) * 0.9); M4.rotation.set(u * 6, u * 4, 0); }
      M4.updateMatrix(); chunks.setMatrixAt(i, M4.matrix);
    } chunks.instanceMatrix.needsUpdate = true;
    // --- finishing: stones, deck, water, plants ---
    for (let i = 0; i < stoneList.length; i++) { const s = stoneList[i], k = back(seg(tau, 29.0 + s.o * 2.6, 29.45 + s.o * 2.6)); M4.position.set(s.x, 0.03 + 0.06 * k, s.z); M4.rotation.set(0.15 * hash(i), s.ry, 0.12 * hash(i + 1)); M4.scale.set(s.s[0] * k + 0.001, s.s[1] * k + 0.001, s.s[2] * k + 0.001); M4.updateMatrix(); stones.setMatrixAt(i, M4.matrix); } stones.instanceMatrix.needsUpdate = true; stones.visible = tau > 28.9;
    deckParts.forEach((d, i) => { const k = d.o < 0 ? sm(seg(tau, 30.6, 31.1)) : sm(seg(tau, 31.0 + d.o * 1.6, 31.35 + d.o * 1.6)); M4.position.set(d.p[0], d.p[1] + (1 - k) * 0.9, d.p[2]); M4.rotation.set(0, 0, 0); M4.scale.set(d.s[0], d.s[1], d.s[2]).multiplyScalar(k > 0.01 ? 1 : 0.001); M4.updateMatrix(); deck.setMatrixAt(i, M4.matrix); }); deck.instanceMatrix.needsUpdate = true; deck.visible = tau > 30.5;
    const fill = sm(seg(tau, 31.6, 35.4)), lvl = lerp(-DEEP + 0.02, WATER, fill); water.position.y = lvl; water.visible = tau > 31.6;
    waterM.opacity = lerp(0.55, 0.68, fill);
    const grow = (o, a = 32.6, b = 36.0) => sm(seg(tau, a + o * 1.6, a + o * 1.6 + (b - a - 1.6)));
    reedList.forEach((r, i) => { const k = grow(r.o); M4.position.set(r.x, -SHELF + 0.01, r.z); M4.rotation.set(r.lz, 0, r.lx); M4.scale.set(1, Math.max(0.001, r.h * k), 1); M4.updateMatrix(); reeds.setMatrixAt(i, M4.matrix); }); reeds.instanceMatrix.needsUpdate = true; reeds.visible = tau > 32.5;
    headList.forEach((ri, i) => { const r = reedList[ri], k = grow(r.o); const hh = r.h * k; M4.position.set(r.x + Math.sin(r.lx) * hh * -1 * 0, -SHELF + hh * Math.cos(r.lx) - 0.04, r.z + 0); M4.position.x -= Math.sin(r.lx) * hh; M4.position.z += Math.sin(r.lz) * hh; M4.rotation.set(r.lz, 0, r.lx); M4.scale.setScalar(k > 0.6 ? 1 : 0.001); M4.updateMatrix(); heads.setMatrixAt(i, M4.matrix); }); heads.instanceMatrix.needsUpdate = true; heads.visible = tau > 33;
    const padK = sm(seg(tau, 34.6, 36.2));
    padList.forEach((p, i) => { const k = padK * sm(seg(tau, 34.6 + p.o, 35.4 + p.o)); M4.position.set(p.x, lvl + 0.012, p.z); M4.rotation.set(0, p.ry, 0); M4.scale.set(p.r * k + 0.001, 1, p.r * k + 0.001); M4.updateMatrix(); pads.setMatrixAt(i, M4.matrix); }); pads.instanceMatrix.needsUpdate = true; pads.visible = tau > 34.6;
    flowerList.forEach((p, i) => { const k = sm(seg(tau, 35.6 + p.o * 0.5, 36.3 + p.o * 0.5)); M4.position.set(p.x + 0.03, lvl + 0.04, p.z); M4.rotation.set(Math.PI, 0, 0); M4.scale.setScalar(k + 0.001); M4.updateMatrix(); flowers.setMatrixAt(i, M4.matrix); }); flowers.instanceMatrix.needsUpdate = true; flowers.visible = tau > 35.6;
    grassList.forEach((g, i) => { const k = grow(g.o, 32.4, 36.2); M4.position.set(g.x, hAtFinal(g.x, g.z) - 0.02, g.z); M4.rotation.set((hash(i) - 0.5) * 0.3, hash(i + 1) * 6, (hash(i + 2) - 0.5) * 0.3); M4.scale.set(g.lav ? 1.3 : 1.7, Math.max(0.001, g.h * k * (g.lav ? 1.1 : 1)), g.lav ? 1.3 : 1.7); M4.updateMatrix(); grass.setMatrixAt(i, M4.matrix); }); grass.instanceMatrix.needsUpdate = true; grass.visible = tau > 32.4;
    // --- Tom ---
    let tp, ty = 0, tr = 0, ts = 1;
    if (tau < 6.0) { const k = sm(seg(tau, 0.4, 4.2)); const r = along([[35.6, -30.6], [37.3, -31.6], [39.4, -32.25]], k); tp = [r[0], r[1]]; ty = Math.abs(Math.sin(tau * 5)) * 0.04 * (k < 1 ? 1 : 0); tr = k < 1 ? r[2] - Math.PI / 2 : lerp(r[2] - Math.PI / 2, Math.PI, sm(seg(tau, 4.2, 4.9))); }
    else if (tau < 8.6) { const k = sm(seg(tau, 6.0, 8.4)); const r = along([[39.4, -32.25], [35.5, -32.3], [32.6, -32.4]], k); tp = [r[0], r[1]]; ty = Math.abs(Math.sin(tau * 5)) * 0.04; tr = r[2] - Math.PI / 2; }
    else {
      const seat = dg.localToWorld(V(-0.25, 0.62, 0));
      if (tau < 36.8) { const k = sm(seg(tau, 8.6, 9.5)); tp = [lerp(32.6, seat.x, k), lerp(-32.4, seat.z, k)]; ty = lerp(0, seat.y, k) + Math.sin(k * Math.PI) * 0.4; tr = dg.rotation.y + upper.rotation.y; ts = lerp(1, 0.8, k); }
      else { const k = sm(seg(tau, 36.8, 37.8)), w = sm(seg(tau, 37.8, 40.6)); const g0 = [PARK.x - 0.2, PARK.z + 1.1]; const r = along([g0, [45.6, -36.6], [44.9, -35.25]], w); const onDeck = w > 0.55 ? sm((w - 0.55) / 0.2) : 0;
        tp = k < 1 ? [lerp(seat.x, g0[0], k), lerp(seat.z, g0[1], k)] : [r[0], r[1]]; ty = k < 1 ? lerp(seat.y, 0, k) + Math.sin(k * Math.PI) * 0.3 : DECK_TOP * onDeck + (w > 0 && w < 1 ? Math.abs(Math.sin(tau * 5)) * 0.04 : 0); ts = lerp(0.8, 1, k);
        tr = w <= 0 ? dg.rotation.y : w < 1 ? r[2] - Math.PI / 2 : lerp(r[2] - Math.PI / 2, -Math.PI / 2 + Math.PI, sm(seg(tau, 40.6, 41.4))); }
    }
    tom.position.set(tp[0], ty, tp[1]); tom.rotation.y = tr; tom.scale.setScalar(ts);
    garden(tau);
  }
  let finalCache = null;
  function hAtFinal(x, z) { if (!finalCache) finalCache = new Map(); const k = Math.round(x * 50) * 100000 + Math.round(z * 50); let v = finalCache.get(k); if (v == null) { v = profile(x, z, 44, scratch).y; finalCache.set(k, v); } return v; }
  function back(x) { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }

  // ---------- camera (design time), portrait + landscape ----------
  const keysP = [[0, [35.8, 3.4, -29.4], [39.2, 0.4, -33.6]], [5.2, [36.4, 3.8, -29.2], [40.4, 0.0, -35.0]], [7.4, [31.4, 3.4, -28.6], [33.6, 0.6, -33.6]], [11.0, [34.6, 4.0, -29.4], [38.6, 0.2, -36.8]], [13.4, [38.6, 3.8, -29.8], [41.2, -0.4, -36.9]],
    [21.6, [39.6, 3.6, -30.0], [41.4, -0.5, -36.4]], [28.4, [39.0, 3.4, -30.2], [41.8, -0.5, -36.0]], [32.0, [38.4, 3.0, -30.4], [42.0, -0.4, -35.8]], [36.2, [38.4, 2.7, -30.6], [42.2, -0.3, -35.7]],
    [38.6, [36.2, 6.6, -24.6], [37.8, -0.1, -35.8]], [41.0, [35.8, 7.0, -24.2], [37.4, -0.1, -35.6]],   // v0.9.13: follow the digger back to the trailer
    [43.9, [38.6, 4.6, -28.4], [41.4, -0.2, -35.7]], [44, [38.6, 4.6, -28.4], [41.4, -0.2, -35.7]]];   // slow reveal of the finished garden
  const keysL = keysP.filter((k) => k[0] < 38).map(([t, p, l]) => [t, l.map((v, i) => v + (p[i] - v) * (i === 1 ? 1.5 : 1.4)), l.map((v, i) => i === 1 ? v + 0.5 : v)]);   // landscape is a wide, short frame: stand further back and higher
  keysL.push([38.6, [31.6, 5.2, -25.6], [37.6, -0.1, -35.8]], [41.0, [31.0, 5.4, -25.2], [37.4, -0.1, -35.6]], [43.9, [36.6, 5.6, -25.2], [41.6, -0.2, -35.8]], [44, [36.6, 5.6, -25.2], [41.6, -0.2, -35.8]]);   // v0.9.13: landscape departure + garden reveal

  // ---------- timing (voice-stretched steps -> design clock) ----------
  const timing = { t: [], len: [], dur: 0 };
  const retime = (lens) => { let t = POOL_ANCH[0]; timing.t = []; timing.len = lens.slice(); lens.forEach((l) => { timing.t.push(t); t += l; }); timing.dur = t; };
  retime(POOL_SILENT_LEN);
  const tauOf = (T) => { const n = timing.t.length; if (T <= timing.t[0]) return T * (POOL_ANCH[0] / timing.t[0]); let i = 0; while (i < n - 1 && T >= timing.t[i + 1]) i++; return POOL_ANCH[i] + clamp((T - timing.t[i]) / timing.len[i]) * (POOL_ANCH[i + 1] - POOL_ANCH[i]); };
  function setTiming({ voice, lang, caps: list0 } = {}) {
    const list = list0 || api.caps || [];
    const spoken = (c) => voice && c && c.voice !== false && c.audioSec && c.audioSec[lang || 'en'];
    const lens = POOL_SILENT_LEN.map((base, i) => { const s = spoken(list[i]); if (!s) return base; const nextSpoken = !!spoken(list[i + 1]); return nextSpoken ? s + POOL_VOICE_BEAT : Math.max(base, s + POOL_VOICE_BEAT); });
    retime(lens); list.forEach((c, i) => { if (timing.t[i] != null) c.t = timing.t[i]; }); return timing.dur;
  }
  // the yard's gravel bed (a 26 x 17 m box, top at y = 0.02, world.js) would cover the dig: while the story plays it is swapped
  // for the same gravel with an elliptical hole where the terrain sits
  let bed = null; const findBed = () => { if (bed !== null) return bed; bed = false; const bb = new THREE.Box3(); W.scene.updateMatrixWorld(true); W.scene.traverse((m) => { if (bed || !m.isMesh || !m.geometry || m === bed2) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); if (Math.abs(bb.min.x - 21) < 0.05 && Math.abs(bb.max.x - 47) < 0.05 && Math.abs(bb.min.z + 42) < 0.05 && Math.abs(bb.max.z + 25) < 0.05 && Math.abs(bb.max.y - 0.02) < 0.01) bed = m; }); return bed; };
  const bedShape = new THREE.Shape(); bedShape.moveTo(21, 25); bedShape.lineTo(47, 25); bedShape.lineTo(47, 42); bedShape.lineTo(21, 42); bedShape.lineTo(21, 25);
  { const h = new THREE.Path(); for (let i = 0; i <= 96; i++) { const ph = (i / 96) * Math.PI * 2, r = 0.88 * rimW(ph), x = TC.x + Math.cos(ph) * TA * r, z = -(TC.z + Math.sin(ph) * TB * r); i ? h.lineTo(x, z) : h.moveTo(x, z); } bedShape.holes.push(h); }
  const bedGeo = new THREE.ShapeGeometry(bedShape, 4); bedGeo.rotateX(-Math.PI / 2); { const uv = bedGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5); }
  const bed2 = new THREE.Mesh(bedGeo, W.M.gravel); bed2.position.y = 0.02; bed2.visible = false; W.scene.add(bed2);
  // ...and the wet ground shader under it (drawn after, over anything below y = 0) skips the same ellipse (js/look.js uHole)
  let groundU = null; const findGround = () => { if (groundU) return groundU; W.scene.traverse((m) => { if (!groundU && m.isMesh && m.material && m.material.uniforms && m.material.uniforms.uHole && m.material.uniforms.uP) groundU = m.material.uniforms.uHole; }); return groundU; };
  // v0.9.5 draft: the yard lamp's warm light-pool decal (additive, world.js poolAt(38, -38, 7, 7)) lies at y = 0.03, exactly the
  // height of the flat story terrain. The two coplanar surfaces z-fight: a blotchy, checkered patch on the garden ground on the
  // lamp side, which crawls when the camera moves. While the story plays the decal is lifted 1.2 cm, just above the flat terrain
  // (and above the shallow outer slope of its rim), so it draws cleanly on top. Outside the story it goes back to y = 0.03.
  const LAMP_LIFT = 0.012;
  let lampFx = null; const wv = new THREE.Vector3();
  const findLampFx = () => {
    if (lampFx !== null) return lampFx; lampFx = false; W.scene.updateMatrixWorld(true);
    W.scene.traverse((m) => {
      if (lampFx || !m.isMesh) return; const mm = Array.isArray(m.material) ? m.material[0] : m.material; if (!mm || mm.blending !== THREE.AdditiveBlending) return;
      const p = m.geometry && m.geometry.attributes.position; if (!p) return; const ids = [];
      for (let i = 0; i < p.count; i++) { wv.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (Math.abs(wv.y - 0.03) < 0.002 && wv.x > 34.4 && wv.x < 41.6 && wv.z > -41.6 && wv.z < -34.4) ids.push(i); }
      if (ids.length) { const sy = new THREE.Vector3().setFromMatrixScale(m.matrixWorld).y || 1; lampFx = { mesh: m, ids, y0: ids.map((i) => p.getY(i)), sy, on: false }; }
    });
    return lampFx;
  };
  const liftLamp = (on) => { const f = findLampFx(); if (!f || f.on === on) return; const p = f.mesh.geometry.attributes.position; f.ids.forEach((i, k) => p.setY(i, f.y0[k] + (on ? LAMP_LIFT / f.sy : 0))); p.needsUpdate = true; f.on = on; };
  const swapBed = (on) => { const b = findBed(); if (b) { b.visible = !on; b.userData.poolOwned = true; } bed2.visible = on && !!b; const u = findGround(); if (u) u.value.set(TC.x, TC.z, on ? TA * 0.87 : 0, on ? TB * 0.87 : 0); liftLamp(on); };
  bed2.name = 'poolBed'; bed2.userData.poolOwned = true;
  // v0.9.13: the attachment rack (world.js, x 39.6-40.4, z -32.2..-27.8) stands between the story camera and the pool on phones:
  // its timber frame fills the bottom of the portrait frame. Hidden only while the story plays.
  let rack = null; const findRack = () => { if (rack !== null) return rack; rack = []; const bb = new THREE.Box3();
    W.scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; for (let a = m; a; a = a.parent) if (a === root) return; bb.setFromObject(m); if (bb.min.x > 39.4 && bb.max.x < 40.6 && bb.min.z > -32.4 && bb.max.z < -27.6 && bb.max.y < 1.2 && bb.min.y > -0.1) rack.push(m); }); return rack; };
  let rackHidden = false; const hideRack = (on) => { if (rackHidden === on) return; rackHidden = on; findRack().forEach((m) => { m.visible = !on; }); };
  // ---------- v0.9.15: the finished pool and garden stay in the yard ----------
  // Outside the story, all stones, the deck and the plants are one baked mesh (vertex colours + baked light); no story actors are shown.
  const decor = [stones, deck, reeds, heads, pads, flowers, grass, shrubs, blooms, trunks, canopies, steps];
  let playing = false, permanent = false, baked = null, near = true, lastCam = null;
  function bake() {
    const pos = [], nor = [], col = [], emi = [], ix = [];
    const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();
    const c = new THREE.Color(), ic = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    for (const m of decor) {
      if (!m.visible) continue;
      const g = m.geometry, P0 = g.attributes.position, N0 = g.attributes.normal, mt = m.material;
      const count = g.index ? g.index.count : P0.count, at = (i) => (g.index ? g.index.getX(i) : i), flat = !!mt.flatShading;
      const glow = mt.emissive ? [mt.emissive.r * mt.emissiveIntensity, mt.emissive.g * mt.emissiveIntensity, mt.emissive.b * mt.emissiveIntensity] : [0, 0, 0];
      for (let j = 0; j < m.count; j++) {
        m.getMatrixAt(j, m4);
        if (Math.abs(m4.determinant()) < 1e-8) continue;
        n3.getNormalMatrix(m4); c.copy(mt.color); if (m.instanceColor) { m.getColorAt(j, ic); c.multiply(ic); }
        const flip = m4.determinant() < 0, base = pos.length / 3;
        const put = (i) => { v.fromBufferAttribute(P0, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); emi.push(...glow); };
        if (!flat) {
          for (let i = 0; i < P0.count; i++) { put(i); if (N0) n.fromBufferAttribute(N0, i).applyMatrix3(n3).normalize(); else n.set(0, 1, 0); nor.push(n.x, n.y, n.z); }
          for (let i = 0; i < count; i += 3) { const x = at(i), y = at(i + 1), z = at(i + 2); if (flip) ix.push(base + x, base + z, base + y); else ix.push(base + x, base + y, base + z); }
        } else {
          for (let i = 0; i < count; i += 3) {
            const x = at(i), y = at(i + (flip ? 2 : 1)), z = at(i + (flip ? 1 : 2));
            a.fromBufferAttribute(P0, x).applyMatrix4(m4); b.fromBufferAttribute(P0, y).applyMatrix4(m4); d.fromBufferAttribute(P0, z).applyMatrix4(m4);
            n.subVectors(b, a).cross(d.sub(a)).normalize();
            for (const k of [x, y, z]) { ix.push(pos.length / 3); put(k); nor.push(n.x, n.y, n.z); }
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('poolGlow', new THREE.Float32BufferAttribute(emi, 3)); g.setIndex(ix);
    g.computeBoundingBox(); g.computeBoundingSphere();
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    mt.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 poolGlow; varying vec3 vPoolGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPoolGlow = poolGlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPoolGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPoolGlow;');
    };
    baked = new THREE.Mesh(g, mt); baked.name = 'poolGarden'; root.add(baked);
  }
  // visitors walk around the water, the deck, the planted bank and the tree trunks; the rest of the garden stays open
  if (W.colliders) {
    const add = (x0, x1, z0, z1) => W.colliders.push({ x0, x1, z0, z1, pool: true });
    const NX = 16, x0 = C.x - A * 1.16, x1 = C.x + A * 1.16;
    for (let i = 0; i < NX; i++) {
      const l = lerp(x0, x1, i / NX), r = lerp(x0, x1, (i + 1) / NX); let lo = Infinity, hi = -Infinity;
      for (let u = 0; u <= 4; u++) for (let z = C.z - B * 1.2; z <= C.z + B * 1.2; z += 0.04) { const x = lerp(l, r, u / 4); if (qOf(x, z) < 1.0) { lo = Math.min(lo, z); hi = Math.max(hi, z); } }
      if (lo < hi) add(l, r, lo - 0.04, hi + 0.04);
    }
    add(dx0, dx0 + 1.9, C.z - 1.05, C.z + 1.05);                    // deck
    add(BERM.x - 0.45, BERM.x + 0.45, BERM.z - 1.1, BERM.z + 1.1);  // raised planted bank
    treeList.forEach((t) => add(t.x - 0.18, t.x + 0.18, t.z - 0.18, t.z + 0.18));
  }
  function cull(cam) {
    if (!cam) return;
    const dx = Math.max(34.7 - cam.x, 0, cam.x - 48), dz = Math.max(-41.4 - cam.z, 0, cam.z + 30.8), d = Math.hypot(dx, dz);
    near = d < (near ? 20 : 18);   // whole yard and its entrance; a little hysteresis avoids popping at the edge
  }
  function showPermanent() {
    if (!permanent) {
      apply(44); playing = false; permanent = true;
      if (!baked) bake();
      root.children.forEach((o) => { o.visible = o === terrain || o === water || o === baked; });
      const o = orig(); if (o) o.visible = true;
      hideRack(false);
    }
    cull(lastCam);
    root.visible = near; swapBed(near);
  }
  function applyT(T) {
    if (T >= 0 && T < timing.dur) {
      playing = true; permanent = false; root.visible = true;
      if (baked) baked.visible = false;
      swapBed(true); hideRack(true);
      const o = orig(); if (o) o.visible = false;
      apply(tauOf(T)); return;
    }
    showPermanent();
  }
  function idle(cam, active, t) {
    if (playing && active) { lastCam = cam; return; }
    lastCam = cam;
    showPermanent();
    if (near && waterM.userData.uWT && t != null) waterM.userData.uWT.value = 44 + t;
  }
  root.traverse((o) => { o.userData.poolOwned = true; });
  const api = { timing, caps, holdEnd: true, apply: applyT, setTiming, tauOf, idle, init: showPermanent,   // hold the finished-pool framing to the end
    path: (T) => { if (globalThis.__poolCam) { const c = globalThis.__poolCam; return { pos: V(...c[0]), look: V(...c[1]), fov: c[2] || 50 }; } const land = typeof innerWidth === 'number' && innerWidth >= innerHeight; return keyPath(land ? keysL : keysP, tauOf(T)); },
    setLang() {}, end() { showPermanent(); } };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: () => {} });
  return api;
}
