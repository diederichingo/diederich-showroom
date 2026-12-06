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
const STOPS = [[0, [0.36, 0.38, 0.41], [0, 0, 0]], [0.18, [0.36, 0.2, 0.18], [0.25, 0.04, 0.0]], [0.4, [0.5, 0.12, 0.06], [0.85, 0.12, 0.02]], [0.7, [0.85, 0.28, 0.06], [1.25, 0.3, 0.03]], [1, [1.0, 0.5, 0.12], [1.75, 0.56, 0.08]]];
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

// v0.8.4: a real chain sprocket: 20 teeth with rounded roots (roller seats) and tapered tips, a bore with a keyway, 4 lightening holes.
export const SPROCKET_TEETH = 20;
function sprocketGeometry() {
  const N = SPROCKET_TEETH, ro = 0.135, rRoot = 0.112, pitchA = (Math.PI * 2) / N, s = new THREE.Shape(), P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = i * pitchA;
    for (let k = 0; k <= 6; k++) { const u = -0.5 + k / 6, dip = Math.cos(u * Math.PI); pts.push(P(rRoot + 0.007 * (1 - dip), a + u * pitchA * 0.42)); }   // rounded roller seat
    pts.push(P(ro * 0.92, a + pitchA * 0.31)); pts.push(P(ro, a + pitchA * 0.43)); pts.push(P(ro, a + pitchA * 0.57)); pts.push(P(ro * 0.92, a + pitchA * 0.69));   // flank, flat tip, flank
  }
  pts.forEach(([x, y], k) => (k ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  const bore = new THREE.Path(), br = 0.02, kw = 0.006;
  bore.moveTo(br, 0); bore.absarc(0, 0, br, 0.3, Math.PI * 2 - 0.3, false); bore.lineTo(br + kw, -kw); bore.lineTo(br + kw, kw); bore.closePath(); s.holes.push(bore);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4, h2 = new THREE.Path(); h2.absarc(Math.cos(a) * 0.064, Math.sin(a) * 0.064, 0.018, 0, Math.PI * 2, true); s.holes.push(h2); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1, curveSegments: 16 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0.0015, 0); g.computeVertexNormals(); return g;
}

export function createForge(o) {
  const { scene, M, tex, Art, tickers, box, bbox, cyl, colBox, pick, forgeLight, blobAt } = o;
  const CZ = ANVIL.z;
  // ---------------- v0.8.4 a proper smithing forge (AP-13): waist-high brick hearth with a steel pan, a small firepot in the
  // centre, a mounded coal bed with a small intense core, a steel hood + flue, tuyere + hand-crank blower, quench tub, tong rack.
  const HX = 20.05, TOP = 0.8;
  bbox(19.45, 0, CZ - 0.7, 20.7, 0.68, CZ + 0.7, M.brick);                         // brick base
  bbox(19.4, 0.68, CZ - 0.75, 20.75, 0.74, CZ + 0.75, M.char);                     // steel hearth pan
  bbox(19.4, 0.74, CZ - 0.75, 20.75, 0.8, CZ - 0.71, M.char); bbox(19.4, 0.74, CZ + 0.71, 20.75, 0.8, CZ + 0.75, M.char);   // pan rims
  bbox(20.71, 0.74, CZ - 0.75, 20.75, 0.8, CZ + 0.75, M.char); bbox(19.4, 0.74, CZ - 0.75, 19.44, 0.8, CZ + 0.75, M.char);
  bbox(19.48, 0.74, CZ - 0.67, 20.67, 0.76, CZ + 0.67, M.charInt);                 // clinker / ash floor of the pan
  bbox(20.65, 0.74, CZ - 0.6, 20.82, 1.5, CZ + 0.6, M.brick);                      // low firebrick back wall
  // hood: a steel pyramid over the fire, then a round flue to the ceiling
  { const y0 = 1.62, y1 = 2.25, P = [];
    const quad = (a, b, c, d) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); };
    const b0 = [19.35, y0, CZ - 0.78], b1 = [19.35, y0, CZ + 0.78], b2 = [20.82, y0, CZ + 0.78], b3 = [20.82, y0, CZ - 0.78];
    const t0 = [20.0, y1, CZ - 0.2], t1 = [20.0, y1, CZ + 0.2], t2 = [20.42, y1, CZ + 0.2], t3 = [20.42, y1, CZ - 0.2];
    quad(b0, b1, t1, t0); quad(b1, b2, t2, t1); quad(b3, b0, t0, t3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const hm = M.char.clone(); hm.side = THREE.DoubleSide; hm.roughness = 0.6; hm.metalness = 0.55;
    const hood = new THREE.Mesh(g, hm); hood.name = 'forge-hood'; hood.userData.noBatch = true; scene.add(hood); pick && pick(hood, 'workshop', 0);
    bbox(19.3, 1.56, CZ - 0.8, 19.38, 1.64, CZ + 0.8, M.steel);                    // rolled front lip
    cyl(20.21, 3.3, CZ, 0.16, 0.16, 2.1, M.char, scene, 14); }                     // round flue up through the ceiling
  // tuyere under the pan + hand-crank blower on the side
  { const tu = cyl(20.05, 0.5, CZ + 0.95, 0.05, 0.05, 0.6, M.char, scene, 10); tu.rotation.x = Math.PI / 2;
    const drum = cyl(20.05, 0.5, CZ + 1.32, 0.24, 0.24, 0.16, M.char, scene, 20); drum.rotation.x = Math.PI / 2;
    cyl(20.05, 0.25, CZ + 1.32, 0.03, 0.04, 0.5, M.char, scene, 8);
    const ax = cyl(20.05, 0.5, CZ + 1.45, 0.02, 0.02, 0.12, M.steel, scene, 8); ax.rotation.x = Math.PI / 2;
    bbox(20.04, 0.5, CZ + 1.5, 20.07, 0.74, CZ + 1.53, M.steel); const kn = cyl(20.05, 0.74, CZ + 1.58, 0.02, 0.02, 0.12, M.timberDark, scene, 8); kn.rotation.x = Math.PI / 2;
    bbox(19.94, 0, CZ + 1.2, 20.16, 0.06, CZ + 1.44, M.char); colBox(20.05, CZ + 1.3, 0.5, 0.5); }
  // tong rack on the left cheek: a steel bar with three pairs of tongs
  { bbox(19.4, 0.62, CZ - 0.86, 20.6, 0.65, CZ - 0.83, M.steel);
    [19.6, 19.9, 20.2, 20.45].forEach((x, i) => { const t1 = bbox(x - 0.012, 0.18, CZ - 0.88, x + 0.012, 0.66, CZ - 0.86, M.char); const t2 = bbox(x + 0.02, 0.2, CZ - 0.88, x + 0.044, 0.66, CZ - 0.86, M.char); void t1; void t2; void i; }); }
  colBox(20.08, CZ, 1.4, 1.6);
  // quench tub (half barrel) beside the hearth, within reach of the anvil
  { const QX = 18.95, QZ = CZ - 1.2;
    cyl(QX, 0.3, QZ, 0.3, 0.27, 0.6, M.timberDark, scene, 18); cyl(QX, 0.12, QZ, 0.285, 0.285, 0.04, M.char, scene, 18); cyl(QX, 0.5, QZ, 0.302, 0.302, 0.04, M.char, scene, 18);
    colBox(QX, QZ, 0.66, 0.66); blobAt && blobAt(QX, QZ, 0.9, 0.9);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshStandardMaterial({ color: 0x1b2c3a, roughness: 0.08, metalness: 0.5, emissive: 0x0a1a28, emissiveIntensity: 0.6 }));
    water.rotation.x = -Math.PI / 2; water.position.set(QX, 0.56, QZ); water.name = 'forge-water'; water.userData.noBatch = true; scene.add(water); }

  // ---------------- coal bed: instanced nuggets mounded around the firepot; only the small core glows ----------------
  const NCOAL = 54, coalGeo = new THREE.IcosahedronGeometry(1, 0);
  const coalMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const coals = new THREE.InstancedMesh(coalGeo, coalMat, NCOAL); coals.name = 'forge-coals'; coals.userData.noBatch = true; coals.frustumCulled = false;
  const dm = new THREE.Object3D(), cc = new THREE.Color(), seeds = [], core = [];
  for (let i = 0; i < NCOAL; i++) {
    const r = 0.04 + Math.sqrt(hash(i * 3 + 1)) * 0.5, a = hash(i * 3 + 2) * 6.283, x = HX + Math.cos(a) * r * 0.95, z = CZ + Math.sin(a) * r, s = 0.03 + hash(i * 3 + 3) * 0.035;
    const mound = 0.13 * Math.max(0, 1 - (r / 0.55) ** 2);                             // a low mound, highest over the firepot
    dm.position.set(x, TOP + mound + s * 0.3, z); dm.scale.set(s * (1 + hash(i) * 0.5), s * 0.75, s * (1 + hash(i + 9) * 0.5)); dm.rotation.set(hash(i + 4) * 3, hash(i + 5) * 3, 0); dm.updateMatrix(); coals.setMatrixAt(i, dm.matrix);
    seeds.push(hash(i * 7 + 2) * 6.28); core.push(Math.max(0, 1 - r / 0.24)); coals.setColorAt(i, cc.setRGB(0.05, 0.045, 0.045));
  }
  scene.add(coals);
  { const heap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.13, 18, 1), new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.95 })); heap.position.set(HX, TOP + 0.065, CZ); heap.scale.set(0.95, 1, 1); heap.name = 'forge-coalbed'; scene.add(heap); }   // the mounded bed of coal fines
  const bedGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: tex(Art.glowTex()), color: 0xff8a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  bedGlow.rotation.x = -Math.PI / 2; bedGlow.position.set(HX, TOP + 0.14, CZ); bedGlow.userData.noBatch = true; bedGlow.renderOrder = 3; scene.add(bedGlow);

  // ---------------- small flame licks over the core (no fireplace flames) ----------------
  const ftex = flameTexture(), fgeo = new THREE.PlaneGeometry(0.12, 0.2); fgeo.translate(0, 0.1, 0);
  const NFL = 6, flames = new THREE.InstancedMesh(fgeo, new THREE.MeshBasicMaterial({ map: ftex, color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), NFL);
  flames.name = 'forge-flames'; flames.userData.noBatch = true; flames.frustumCulled = false; flames.renderOrder = 4; scene.add(flames);
  const FL = Array.from({ length: NFL }, (_, i) => ({ x: HX + (hash(i + 40) - 0.5) * 0.16, z: CZ + (hash(i + 50) - 0.5) * 0.18, ry: (i / NFL) * Math.PI, sc: 0.7 + hash(i + 60) * 0.5, ph: hash(i + 70) * 6.28 }));
  // ---------------- a few embers drifting up into the hood ----------------
  const NE = 16, ep = new Float32Array(NE * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: tex(Art.glowTex()), color: 0xffa040, size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  embers.name = 'forge-embers'; embers.frustumCulled = false; embers.renderOrder = 4; scene.add(embers);

  // fire strength: 1 = idle forge; the story raises it while the fire is "fanned"
  const state = { fire: 1, t: 0 };
  function animateFire(t, k) {
    forgeLight.intensity = (9 + Math.sin(t * 9) * 1.2 + Math.sin(t * 23) * 0.8) * (0.55 + 0.45 * k);
    for (let i = 0; i < NFL; i++) {
      const f = FL[i], n = Math.sin(t * (7 + i * 1.3) + f.ph) * 0.5 + Math.sin(t * (13 + i) + f.ph * 2) * 0.5, h = (0.6 + 0.4 * n) * f.sc * (0.5 + 0.7 * k);
      dm.position.set(f.x + Math.sin(t * 5 + f.ph) * 0.01, TOP + 0.1, f.z); dm.rotation.set(0, f.ry, Math.sin(t * 9 + f.ph) * 0.12); dm.scale.set(0.9 + 0.15 * n, h, 1); dm.updateMatrix(); flames.setMatrixAt(i, dm.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NCOAL; i++) {
      const c = core[i], b = 0.55 + 0.45 * Math.sin(t * (2 + (i % 5) * 0.7) + seeds[i]);
      if (c <= 0) { const e = 0.008 + 0.012 * b; coals.setColorAt(i, cc.setRGB(e + 0.006, e + 0.004, e + 0.004)); continue; }   // dark raw coal / coke ring
      const a = c * (0.45 + 0.55 * b) * (0.55 + 0.6 * k); coals.setColorAt(i, cc.setRGB(0.2 + 1.8 * a, 0.04 + 0.7 * a * a, 0.01 + 0.12 * a * a));
    }
    coals.instanceColor.needsUpdate = true;
    bedGlow.material.opacity = (0.55 + 0.2 * Math.sin(t * 6)) * (0.55 + 0.6 * k); bedGlow.scale.setScalar(0.85 + 0.25 * k);
    for (let i = 0; i < NE; i++) {
      const life = ((t * (0.25 + hash(i) * 0.2) + hash(i + 5)) % 1), x0 = HX + (hash(i + 11) - 0.5) * 0.2, z0 = CZ + (hash(i + 21) - 0.5) * 0.2;
      ep[i * 3] = x0 + life * 0.15 + Math.sin(life * 9 + i) * 0.03; ep[i * 3 + 1] = TOP + 0.15 + life * (0.7 + k * 0.3); ep[i * 3 + 2] = z0 + Math.cos(life * 7 + i) * 0.03;
    }
    eg.attributes.position.needsUpdate = true;
  }
  tickers.push((dt, t) => { state.t = t; animateFire(t, state.fire); });
  animateFire(0, 1);

  // ---------------- the story ----------------
  const root = new THREE.Group(); root.name = 'forge-story'; root.visible = false; root.userData.noBatch = true; root.userData.noLOD = true; scene.add(root);
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a9096, metalness: 0.7, roughness: 0.45, emissive: 0x000000 });
  const barGeo = new THREE.BoxGeometry(0.56, 0.04, 0.09), bar = new THREE.Mesh(barGeo, steel); root.add(bar);
  const spr = new THREE.Mesh(sprocketGeometry(), steel); spr.visible = false; spr.userData.teeth = SPROCKET_TEETH; root.add(spr);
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
  const col = new THREE.Color(), emi = new THREE.Color(), HOME = { x: ANVIL.x, y: ANVIL.top + 0.024, z: ANVIL.z };
  let binds = { hammer: null, glow: null };

  const FIRE_IN = { x: 19.9, y: TOP + 0.12, z: CZ }, ANV_Z0 = HOME.z + 0.28;
  function tongsPose(T) {                                          // returns {x,y,z,ry}
    const b2 = timing.t[2], l2 = timing.len[2], b3 = timing.t[3], l3 = timing.len[3], b5 = timing.t[5], l5 = timing.len[5];
    const inFire = { x: FIRE_IN.x, y: FIRE_IN.y, z: FIRE_IN.z, ry: 0 };
    if (T < b2) return { x: inFire.x - 1.3, y: inFire.y + 0.1, z: inFire.z, ry: 0, hidden: true };
    if (T < b2 + l2) { const k = sm(seg(T, b2, b2 + l2 * 0.22)); return { x: inFire.x - 1.3 * (1 - k), y: inFire.y + 0.1 * (1 - k), z: inFire.z, ry: 0 }; }
    const anv = { x: HOME.x, y: HOME.y, z: ANV_Z0, ry: Math.PI / 2 };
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
    else { bar.position.set(HOME.x, HOME.y, HOME.z); bar.rotation.set(0, Math.PI / 2, 0); }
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
  // [lookX, lookY, lookZ (relative to the pivot), azimuth, radius, camera height, fov, portrait zoom-out]
  const KEYS = [
    [1.45, 0.9, 0.0, 3.05, 2.2, 1.55, 48, 1],      // 0 at the fire: the hearth, the small glowing core, hood above
    [1.45, 0.86, 0.0, 2.95, 1.6, 1.35, 42, 1],     // 1 the blower is cranked, the core brightens
    [1.35, 0.88, 0.0, 3.1, 1.3, 1.3, 38, 1],       // 2 the bar heats in the coals
    [0.0, 0.95, 0.0, 2.75, 2.6, 1.6, 46, 1],       // 3 out of the fire onto the anvil
    [-1.2, 0.95, 0.0, 3.4, 1.9, 1.45, 38, 1],      // 4 hammering
    [-1.2, 0.93, 0.0, 3.22, 1.5, 1.5, 34, 0],      // 5 close-up from the smith's side, the forge glowing behind: the teeth appear
    [-1.2, 0.93, 0.0, 3.1, 1.66, 1.5, 32, 0],      // 6 close-up of the finished, cooled sprocket
  ];


  const hermite = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  function path(T) {
    const D = timing.dur, kn = [0, ...timing.t.map((t, i) => t + timing.len[i] / 2), D], kv = [KEYS[0], ...KEYS, KEYS[KEYS.length - 1]];
    let i = 0; while (i < kn.length - 2 && T > kn[i + 1]) i++;
    const t0 = kn[i], t1 = kn[i + 1], u = clamp((T - t0) / (t1 - t0 || 1)), out = [];
    for (let k = 0; k < 8; k++) { const pm = i > 0 ? kv[i - 1][k] : kv[i][k], nx = i + 2 < kv.length ? kv[i + 2][k] : kv[i + 1][k]; out.push(hermite(kv[i][k], kv[i + 1][k], (kv[i + 1][k] - pm) / 2, (nx - kv[i][k]) / 2, u)); }
    const portrait = typeof innerWidth !== 'undefined' && innerWidth < 700, near = clamp(out[7]), r = out[4] * (portrait ? 1 + 0.25 * near : 1), cx = FORGE_ORIGIN[0], cz = FORGE_ORIGIN[1];   // v0.8.4: close-ups stay close on phones
    return { pos: V(cx + Math.cos(out[3]) * r, out[5] + (portrait ? 0.3 * near : 0), cz + Math.sin(out[3]) * r), look: V(cx + out[0], out[1], cz + out[2]), fov: portrait ? 36 + 6 * near : out[6] };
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
