// v0.8.2 the traditional forge of the metalwork room: brick hearth with a stone mantle, glowing coals, flickering flames, rising embers,
// a sloped steel hood and a brick chimney (instead of the old orange glow on a brown pillar), plus its own "Start the process" story:
// a flat steel bar heats in the fire until it glows, comes out in the tongs, goes onto the anvil, is hammered (swinging hammer, sparks,
// the glow cooling) and becomes a toothed sprocket. Like the solar story, everything is a pure function of the clock T.
// Draw calls: coals 1, flames 1, embers 1, hood 1, quench water 1 (+ the story props, only while the story runs). No new lights.
import * as THREE from 'three';

const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (T, a, b) => clamp((T - a) / ((b - a) || 1e-6));
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const FORGE_ORIGIN = [18.6, -17.5];                 // camera pivot between hearth and anvil
export const ANVIL = { x: 17.4, z: -17.5, top: 0.92 };     // matches the anvil group in world.js
export const FORGE_SILENT_LEN = [6.5, 6.4, 9.0, 6.4, 11.0, 8.4, 7.6];   // intro, fire, heating, carry, hammering, sprocket, finished
export const FORGE_VOICE_BEAT = 0.9;
export const FORGE_PART_NAMES = ['forge-coals', 'forge-flames', 'forge-embers', 'forge-hood', 'forge-water', 'forge-story'];

// heat 0..1 -> [r,g,b] (colour) and emissive glow (steel grey -> dull red -> orange -> yellow-orange)
const STOPS = [[0, [0.54, 0.56, 0.6], [0, 0, 0]], [0.18, [0.36, 0.2, 0.18], [0.25, 0.04, 0.0]], [0.4, [0.5, 0.12, 0.06], [0.85, 0.12, 0.02]], [0.7, [0.85, 0.28, 0.06], [1.5, 0.38, 0.04]], [1, [1.0, 0.55, 0.16], [2.2, 0.85, 0.2]]];
function heatColor(h, col, emi) {
  h = clamp(h); let i = 0; while (i < STOPS.length - 2 && h > STOPS[i + 1][0]) i++;
  const a = STOPS[i], b = STOPS[i + 1], k = (h - a[0]) / (b[0] - a[0]);
  col.setRGB(lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k), lerp(a[1][2], b[1][2], k)); emi.setRGB(lerp(a[2][0], b[2][0], k), lerp(a[2][1], b[2][1], k), lerp(a[2][2], b[2][2], k));
}

function flameTexture() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 192; const x = c.getContext('2d');
  x.clearRect(0, 0, 96, 192);
  const g = x.createLinearGradient(0, 192, 0, 0); g.addColorStop(0, 'rgba(255,236,150,1)'); g.addColorStop(0.28, 'rgba(255,170,50,0.95)'); g.addColorStop(0.65, 'rgba(255,100,20,0.6)'); g.addColorStop(1, 'rgba(255,60,10,0)');
  x.fillStyle = g; x.shadowColor = 'rgba(255,120,30,0.9)'; x.shadowBlur = 14;
  x.beginPath(); x.moveTo(48, 6); x.bezierCurveTo(66, 60, 90, 90, 80, 140); x.bezierCurveTo(74, 176, 22, 176, 16, 140); x.bezierCurveTo(8, 96, 36, 70, 48, 6); x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function sprocketGeometry() {
  const N = 14, ro = 0.17, rr = 0.136, w = Math.PI / N, s = new THREE.Shape(), p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, pts = [p(rr, a - w * 0.95), p(ro * 0.985, a - w * 0.42), p(ro, a - w * 0.28), p(ro, a + w * 0.28), p(ro * 0.985, a + w * 0.42), p(rr, a + w * 0.95)];
    pts.forEach(([x, y], k) => (i === 0 && k === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  }
  s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.034, 0, Math.PI * 2, true); s.holes.push(hole);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3, h2 = new THREE.Path(); h2.absarc(Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0.026, 0, Math.PI * 2, true); s.holes.push(h2); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0.003, 0); return g;
}

export function createForge(o) {
  const { scene, M, tex, Art, tickers, box, bbox, cyl, colBox, pick, forgeLight, blobAt } = o;
  const CZ = ANVIL.z;
  // ---------------- hearth (brick), stone mantle slab, low cheeks and a back wall ----------------
  bbox(19.3, 0, CZ - 1.3, 20.88, 0.9, CZ + 1.3, M.brick);                         // base block
  bbox(19.2, 0.9, CZ - 1.4, 20.88, 1.0, CZ + 1.4, M.stone);                       // stone slab
  bbox(19.45, 1.0, CZ - 1.2, 20.88, 1.55, CZ - 0.85, M.brick); bbox(19.45, 1.0, CZ + 0.85, 20.88, 1.55, CZ + 1.2, M.brick);   // cheeks
  bbox(20.55, 1.0, CZ - 1.2, 20.88, 2.05, CZ + 1.2, M.brick);                     // back wall of the fire
  bbox(19.45, 1.0, CZ - 0.85, 19.64, 1.1, CZ + 0.85, M.stone);                    // front lip keeps the coals in
  bbox(19.62, 1.0, CZ - 0.85, 20.56, 1.05, CZ + 0.85, M.charInt);                 // ash bed under the coals
  // hood: a sloped sheet-steel frustum over the fire, then a brick chimney to the ceiling
  { const y0 = 2.05, y1 = 3.55, A = [19.15, -0.15 - 1.4], P = [];
    const quad = (a, b, c, d) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); };
    const bl = [19.15, y0, CZ - 1.45], br = [19.15, y0, CZ + 1.45], bBackL = [20.88, y0, CZ - 1.45], bBackR = [20.88, y0, CZ + 1.45];
    const tl = [20.0, y1, CZ - 0.45], tr = [20.0, y1, CZ + 0.45], tBackL = [20.88, y1, CZ - 0.45], tBackR = [20.88, y1, CZ + 0.45];
    quad(bl, br, tr, tl); quad(bBackL, bl, tl, tBackL); quad(br, bBackR, tBackR, tr);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const hm = M.char.clone(); hm.side = THREE.DoubleSide; hm.roughness = 0.55;
    const hood = new THREE.Mesh(g, hm); hood.name = 'forge-hood'; hood.userData.noBatch = true; scene.add(hood); pick && pick(hood, 'workshop', 0); void A;
    bbox(19.1, 1.98, CZ - 1.5, 19.24, 2.1, CZ + 1.5, M.steel);                      // front lip of the hood
    bbox(20.0, 3.55, CZ - 0.45, 20.88, 4.4, CZ + 0.45, M.brick); }                  // chimney stack
  colBox(20.1, CZ, 1.6, 2.8);
  // quench trough beside the hearth
  bbox(18.5, 0, -15.4, 19.3, 0.5, -14.7, M.timberDark); colBox(18.9, -15.05, 0.8, 0.7);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.5), new THREE.MeshStandardMaterial({ color: 0x1b2c3a, roughness: 0.08, metalness: 0.5, emissive: 0x0a1a28, emissiveIntensity: 0.6 }));
  water.rotation.x = -Math.PI / 2; water.position.set(18.9, 0.46, -15.05); water.name = 'forge-water'; water.userData.noBatch = true; scene.add(water);

  // ---------------- coals: instanced glowing nuggets ----------------
  const NCOAL = 26, coalGeo = new THREE.IcosahedronGeometry(1, 0);
  const coalMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const coals = new THREE.InstancedMesh(coalGeo, coalMat, NCOAL); coals.name = 'forge-coals'; coals.userData.noBatch = true; coals.frustumCulled = false;
  const dm = new THREE.Object3D(), cc = new THREE.Color(), seeds = [];
  for (let i = 0; i < NCOAL; i++) {
    const x = 19.78 + hash(i * 3 + 1) * 0.66, z = CZ + (hash(i * 3 + 2) - 0.5) * 1.45, s = 0.045 + hash(i * 3 + 3) * 0.05;
    dm.position.set(x, 1.065 + s * 0.4, z); dm.scale.set(s * (1 + hash(i) * 0.5), s * 0.75, s * (1 + hash(i + 9) * 0.5)); dm.rotation.set(hash(i + 4) * 3, hash(i + 5) * 3, 0); dm.updateMatrix(); coals.setMatrixAt(i, dm.matrix);
    seeds.push(hash(i * 7 + 2) * 6.28); coals.setColorAt(i, cc.setRGB(0.2, 0.05, 0.02));
  }
  scene.add(coals);
  const bedGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.7), new THREE.MeshBasicMaterial({ map: tex(Art.glowTex()), color: 0xff6a18, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  bedGlow.rotation.x = -Math.PI / 2; bedGlow.rotation.z = Math.PI / 2; bedGlow.position.set(20.1, 1.085, CZ); bedGlow.userData.noBatch = true; bedGlow.renderOrder = 3; scene.add(bedGlow);

  // ---------------- flames: 9 instanced billboards-by-two-planes ----------------
  const ftex = flameTexture(), fgeo = new THREE.PlaneGeometry(0.5, 0.8); fgeo.translate(0, 0.4, 0);
  const flames = new THREE.InstancedMesh(fgeo, new THREE.MeshBasicMaterial({ map: ftex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 9);
  flames.name = 'forge-flames'; flames.userData.noBatch = true; flames.frustumCulled = false; flames.renderOrder = 4; scene.add(flames);
  const FL = Array.from({ length: 9 }, (_, i) => ({ x: 19.95 + hash(i + 40) * 0.5, z: CZ + (i - 4) * 0.2 + (hash(i + 50) - 0.5) * 0.1, ry: i % 3 === 2 ? 0 : -Math.PI / 2, sc: 0.8 + hash(i + 60) * 0.5, ph: hash(i + 70) * 6.28 }));
  // ---------------- embers rising into the hood ----------------
  const NE = 36, ep = new Float32Array(NE * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: tex(Art.glowTex()), color: 0xffa040, size: 0.07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  embers.name = 'forge-embers'; embers.frustumCulled = false; embers.renderOrder = 4; scene.add(embers);

  // fire strength: 1 = idle forge; the story raises it while the fire is "fanned"
  const state = { fire: 1, t: 0 };
  function animateFire(t, k) {
    forgeLight.intensity = (18 + Math.sin(t * 9) * 3 + Math.sin(t * 23) * 2) * (0.55 + 0.45 * k);
    for (let i = 0; i < 9; i++) {
      const f = FL[i], n = Math.sin(t * (7 + i * 1.3) + f.ph) * 0.5 + Math.sin(t * (13 + i) + f.ph * 2) * 0.5, h = (0.55 + 0.35 * n) * f.sc * (0.45 + 0.75 * k);
      dm.position.set(f.x + Math.sin(t * 5 + f.ph) * 0.03, 1.07, f.z); dm.rotation.set(0, f.ry, Math.sin(t * 9 + f.ph) * 0.09); dm.scale.set(0.9 + 0.15 * n, h * 1.15, 1); dm.updateMatrix(); flames.setMatrixAt(i, dm.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NCOAL; i++) { const b = 0.55 + 0.45 * Math.sin(t * (2 + (i % 5) * 0.7) + seeds[i]), a = (0.3 + 0.7 * b) * (0.5 + 0.7 * k); coals.setColorAt(i, cc.setRGB(0.15 + 1.6 * a, 0.03 + 0.42 * a * a, 0.01 + 0.05 * a)); }
    coals.instanceColor.needsUpdate = true;
    bedGlow.material.opacity = (0.5 + 0.2 * Math.sin(t * 6)) * (0.6 + 0.6 * k);
    for (let i = 0; i < NE; i++) {
      const life = ((t * (0.22 + hash(i) * 0.2) + hash(i + 5)) % 1), x0 = 19.8 + hash(i + 11) * 0.7, z0 = CZ + (hash(i + 21) - 0.5) * 1.3;
      ep[i * 3] = x0 + life * (20.5 - x0) * 0.7 + Math.sin(life * 9 + i) * 0.04; ep[i * 3 + 1] = 1.15 + life * (1.2 + k * 0.4); ep[i * 3 + 2] = z0 * (1 - 0.25 * life) + CZ * 0.25 * life;
    }
    eg.attributes.position.needsUpdate = true;
  }
  tickers.push((dt, t) => { state.t = t; animateFire(t, state.fire); });
  animateFire(0, 1);

  // ---------------- the story ----------------
  const root = new THREE.Group(); root.name = 'forge-story'; root.visible = false; root.userData.noBatch = true; root.userData.noLOD = true; scene.add(root);
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.7, roughness: 0.45, emissive: 0x000000 });
  const barGeo = new THREE.BoxGeometry(0.56, 0.04, 0.09), bar = new THREE.Mesh(barGeo, steel); root.add(bar);
  const spr = new THREE.Mesh(sprocketGeometry(), steel); spr.visible = false; root.add(spr);
  const glowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(Art.glowTex()), color: 0xff7a22, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); root.add(glowSp);
  const toolM = new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.6, roughness: 0.5 });
  const tongs = new THREE.Group(); root.add(tongs);
  [-1, 1].forEach((s) => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.02), toolM); a.position.set(-0.48, 0, s * 0.02); a.rotation.y = -s * 0.032; tongs.add(a); const j = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.016), toolM); j.position.set(0.03, 0, s * 0.036); tongs.add(j); });
  const hammer = new THREE.Group(); root.add(hammer);
  { const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.8 })); h.position.y = 0.25; hammer.add(h);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.07), toolM); hd.position.set(0.0, 0.52, 0); hammer.add(hd); }
  const NSP = 64, sp = new Float32Array(NSP * 3), spg = new THREE.BufferGeometry(); spg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(spg, new THREE.PointsMaterial({ map: tex(Art.glowTex()), color: 0xffd070, size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; sparks.renderOrder = 5; root.add(sparks);

  const timing = { t: [], len: [], dur: 0 }, retime = (lens) => { let t = 0.6; timing.t = []; timing.len = lens; lens.forEach((l) => { timing.t.push(t); t += l; }); timing.dur = t + 1.2; };
  retime(FORGE_SILENT_LEN);
  const col = new THREE.Color(), emi = new THREE.Color(), HOME = { x: ANVIL.x, y: ANVIL.top + 0.034, z: ANVIL.z };
  let binds = { hammer: null, glow: null };

  const FIRE_IN = { x: 19.8, y: 1.19, z: CZ }, ANV_Z0 = HOME.z + 0.28;
  function tongsPose(T) {                                          // returns {x,y,z,ry}
    const b2 = timing.t[2], l2 = timing.len[2], b3 = timing.t[3], l3 = timing.len[3], b5 = timing.t[5], l5 = timing.len[5];
    const inFire = { x: FIRE_IN.x, y: FIRE_IN.y, z: FIRE_IN.z, ry: 0 };
    if (T < b2) return { x: inFire.x - 1.3, y: inFire.y + 0.1, z: inFire.z, ry: 0, hidden: true };
    if (T < b2 + l2) { const k = sm(seg(T, b2, b2 + l2 * 0.22)); return { x: inFire.x - 1.3 * (1 - k), y: inFire.y + 0.1 * (1 - k), z: inFire.z, ry: 0 }; }
    const anv = { x: HOME.x, y: HOME.y + 0.01, z: ANV_Z0, ry: Math.PI / 2 };
    if (T < b3 + l3) {
      const out = sm(seg(T, b3, b3 + l3 * 0.22)), arc = sm(seg(T, b3 + l3 * 0.2, b3 + l3 * 0.84));
      const px = lerp(inFire.x - 1.1 * out, anv.x, arc), pz = lerp(inFire.z, anv.z, arc), py = lerp(inFire.y, anv.y, arc) + Math.sin(Math.PI * arc) * 0.28 + 0.12 * out * (1 - arc);
      return { x: px, y: py, z: pz, ry: lerp(0, anv.ry, arc) };
    }
    if (T < b5) return anv;
    const k = sm(seg(T, b5, b5 + l5 * 0.28));                        // tongs let go and pull back, leaving the disc on the anvil
    return { x: anv.x, y: anv.y + 0.25 * k, z: anv.z + 1.3 * k, ry: anv.ry, hidden: k > 0.98 };
  }
  const HP = { x: 16.92, y: 1.2, z: CZ };                           // hammer pivot (the hand)
  const PERIOD = 0.62, HAM0 = () => timing.t[4] + timing.len[4] * 0.12, HAM1 = () => timing.t[5] + timing.len[5] * 0.55;
  const strikeTimes = () => { const out = [], a = HAM0(), b = HAM1(); for (let t = a + PERIOD * 0.8; t < b; t += PERIOD) out.push(t); return out; };
  function hammerAngle(T) {                                         // rotation about z: -2.0 = head on the anvil, -0.5 = raised
    const a = HAM0(), b = HAM1(); if (T < a - 0.7 || T > b + 0.8) return { phi: -0.6, show: false };
    if (T < a) return { phi: lerp(-0.6, -1.9, sm(seg(T, a - 0.7, a))), show: true };
    if (T > b) return { phi: lerp(-1.9, -0.6, sm(seg(T, b, b + 0.8))), show: true };
    const u = ((T - a) / PERIOD) % 1;
    let phi; if (u < 0.62) phi = lerp(-1.75, -0.5, sm(u / 0.62)); else if (u < 0.8) { const k = (u - 0.62) / 0.18; phi = lerp(-0.5, -2.0, k * k * k); } else phi = lerp(-2.0, -1.75, sm((u - 0.8) / 0.2));
    return { phi, show: true };
  }
  function heatAt(T) {
    const b = timing.t, l = timing.len;
    if (T < b[2]) return 0;
    if (T < b[3]) return sm(seg(T, b[2] + l[2] * 0.2, b[2] + l[2] * 0.95));
    if (T < b[4]) return 1 - 0.05 * seg(T, b[3], b[4]);
    if (T < b[5]) return lerp(0.95, 0.46, sm(seg(T, b[4] + l[4] * 0.1, b[4] + l[4])));
    if (T < b[6]) return lerp(0.46, 0.2, sm(seg(T, b[5], b[5] + l[5])));
    return lerp(0.2, 0.0, sm(seg(T, b[6], b[6] + l[6] * 1.1)));
  }
  function fireAt(T) { const b = timing.t, l = timing.len; if (T < b[1]) return 0.85; if (T < b[2]) return lerp(0.55, 1.45, sm(seg(T, b[1] + l[1] * 0.1, b[1] + l[1] * 0.8))); if (T < b[3]) return 1.3; if (T < b[4] + l[4]) return lerp(1.2, 1.0, seg(T, b[3], b[4] + l[4])); return 1.0; }

  let lastOn = false;
  function apply(T) {
    const on = T > 0 && T < timing.dur - 0.05; root.visible = on;
    if (on !== lastOn) { lastOn = on; if (binds.hammer) binds.hammer.visible = !on; if (binds.glow) binds.glow.visible = !on; }
    state.fire = on ? fireAt(T) : 1; if (!on) return;
    const b = timing.t, l = timing.len, h = heatAt(T);
    // tongs + bar
    const tp = tongsPose(T), holding = T < b[5] + l[5] * 0.28;
    tongs.visible = !tp.hidden && T >= b[2] - 0.01; tongs.position.set(tp.x, tp.y, tp.z); tongs.rotation.set(0, tp.ry, 0);
    const morph = sm(seg(T, b[4] + l[4] * 0.12, b[4] + l[4] * 0.95)), swap = T >= b[5] + l[5] * 0.45;
    const L = lerp(0.56, 0.3, morph), Wd = lerp(0.09, 0.3, morph), Th = lerp(0.04, 0.024, morph);
    bar.visible = T >= b[2] - 0.01 && !swap; bar.scale.set(L / 0.56, Th / 0.04, Wd / 0.09);
    const ry = tp.ry, cx = Math.cos(ry), sx = -Math.sin(ry), off = 0.03 + L / 2;
    if (holding) { bar.position.set(tp.x + cx * off, tp.y, tp.z + sx * off); bar.rotation.set(0, ry, 0); }
    else { bar.position.set(HOME.x, HOME.y + 0.01, HOME.z); bar.rotation.set(0, Math.PI / 2, 0); }
    // the disc takes over once it has been hammered flat; teeth appear with a burst of sparks
    const toothK = seg(T, b[5] + l[5] * 0.45, b[5] + l[5] * 0.6); spr.visible = swap; spr.position.set(HOME.x, ANVIL.top, HOME.z); spr.rotation.y = 0.4; spr.scale.setScalar(0.92 + 0.08 * sm(toothK));
    const mesh = swap ? spr : bar; heatColor(h, col, emi); steel.color.copy(col); steel.emissive.copy(emi); steel.emissiveIntensity = 1.0;
    const gp = swap ? spr.position : bar.position; glowSp.position.set(gp.x, gp.y + 0.03, gp.z); glowSp.scale.setScalar(0.3 + 1.0 * h); glowSp.material.opacity = T >= b[2] ? 0.7 * h * h : 0; void mesh;
    // hammer
    const ha = hammerAngle(T); hammer.visible = ha.show; hammer.position.set(HP.x, HP.y, HP.z); hammer.rotation.set(0, 0, ha.phi);
    // sparks from every blow in the last 0.9 s
    let n = 0; const sks = strikeTimes();
    for (const ts of sks) { const dtm = T - ts; if (dtm < 0 || dtm > 0.9 || n >= NSP - 8) continue;
      for (let j = 0; j < 8; j++) { const a = hash(ts * 13 + j) * 6.283, v = 0.5 + hash(ts * 7 + j * 3) * 1.4, vy = 0.9 + hash(ts * 5 + j) * 1.7; sp[n * 3] = HOME.x + Math.cos(a) * v * dtm; sp[n * 3 + 1] = HOME.y + 0.03 + vy * dtm - 5.2 * dtm * dtm * 0.5; sp[n * 3 + 2] = HOME.z + Math.sin(a) * v * dtm; if (sp[n * 3 + 1] < 0.93) sp[n * 3 + 1] = 0.93; n++; } }
    const burst = T - (b[5] + l[5] * 0.45); if (burst > 0 && burst < 1.0) for (let j = 0; j < 8 && n < NSP; j++) { const a = j * 0.785, v = 0.6 + (j % 3) * 0.4; sp[n * 3] = HOME.x + Math.cos(a) * v * burst; sp[n * 3 + 1] = HOME.y + 0.05 + (1.1 + (j % 4) * 0.3) * burst - 2.6 * burst * burst; sp[n * 3 + 2] = HOME.z + Math.sin(a) * v * burst; n++; }
    for (let i = n; i < NSP; i++) { sp[i * 3] = 0; sp[i * 3 + 1] = -20; sp[i * 3 + 2] = 0; }
    spg.attributes.position.needsUpdate = true;
  }

  // camera: [lookX, lookY, lookZ (relative to the pivot), azimuth, radius, camera height, fov]
  const KEYS = [
    [-0.3, 1.35, 0.0, 2.75, 4.3, 2.05, 52],     // 0 the hearth and anvil
    [1.5, 1.3, 0.0, 2.9, 3.0, 1.5, 46],         // 1 the fire is fanned
    [1.4, 1.25, 0.0, 3.0, 2.4, 1.45, 40],       // 2 the bar heats
    [-0.4, 1.1, 0.0, 2.85, 3.4, 1.7, 46],       // 3 out of the fire onto the anvil
    [-1.2, 0.98, 0.0, 3.4, 2.5, 1.5, 38],      // 4 hammering
    [-1.2, 0.95, 0.0, 3.55, 2.1, 1.3, 32],     // 5 the sprocket
    [-0.9, 1.0, 0.0, 3.0, 3.8, 1.7, 48],        // 6 finished
  ];
  const hermite = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  function path(T) {
    const D = timing.dur, kn = [0, ...timing.t.map((t, i) => t + timing.len[i] / 2), D], kv = [KEYS[0], ...KEYS, KEYS[KEYS.length - 1]];
    let i = 0; while (i < kn.length - 2 && T > kn[i + 1]) i++;
    const t0 = kn[i], t1 = kn[i + 1], u = clamp((T - t0) / (t1 - t0 || 1)), out = [];
    for (let k = 0; k < 7; k++) { const pm = i > 0 ? kv[i - 1][k] : kv[i][k], nx = i + 2 < kv.length ? kv[i + 2][k] : kv[i + 1][k]; out.push(hermite(kv[i][k], kv[i + 1][k], (kv[i + 1][k] - pm) / 2, (nx - kv[i][k]) / 2, u)); }
    const portrait = typeof innerWidth !== 'undefined' && innerWidth < 700, r = out[4] * (portrait ? 1.25 : 1), cx = FORGE_ORIGIN[0], cz = FORGE_ORIGIN[1];
    return { pos: V(cx + Math.cos(out[3]) * r, out[5] + (portrait ? 0.3 : 0), cz + Math.sin(out[3]) * r), look: V(cx + out[0], out[1], cz + out[2]), fov: portrait ? 36 : out[6] };
  }
  function setTiming({ voice, lang, caps } = {}) {
    const list = caps || api.caps || [];
    const lens = FORGE_SILENT_LEN.map((base, i) => { const c = list[i]; const spoken = voice && c && c.audioSec && c.audioSec[lang || 'en']; return spoken ? Math.max(base * 0.9, spoken + FORGE_VOICE_BEAT) : base; });
    retime(lens); list.forEach((c, i) => { if (timing.t[i] != null) c.t = timing.t[i]; }); api.dur = timing.dur; return timing.dur;
  }
  const api = { root, apply, path, setTiming, timing, caps: null, setLang: () => {}, fire: flames, bind: (b) => { binds = { ...binds, ...b }; }, parts: { coals, flames, embers, bar, spr, hammer, tongs, sparks }, state };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: () => {} });
  void pick; void box; void cyl; void blobAt;
  return api;
}
