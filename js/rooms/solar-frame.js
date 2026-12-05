// v0.8.1 welded solar frame exhibit (workshop room, west side). Real-scale galvanised square tube, WELDED, never bolted:
// three triangular side frames (back leg, front leg, rafter, tie, strut), three rails, four ties, six legs welded to steel
// base plates on concrete feet, four panels resting on the rails. NO bolts, brackets or clamps are modelled anywhere.
// Fillet welds are thin rounded seams along each joint edge (not blocky collars). Tubes and plates share a zinc material.
// Everything that animates is instanced (tubes, weld beads, plates, feet, panel frames + cells = 7 draw calls).
// The story ("Start the process") is a pure function of the clock T like the roundhouse build; T <= 0 or T >= dur = finished exhibit.
import * as THREE from 'three';

const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const backOut = (x) => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const seg = (T, a, b) => clamp((T - a) / ((b - a) || 1e-6));
const lerp = (a, b, k) => a + (b - a) * k;

export const SOLAR_ORIGIN = [12.45, -18.3];            // world x, z of the frame centre (frame faces east)
export const SOLAR_SILENT_LEN = [7.4, 9.2, 8.2, 6.4, 7.6, 7.2, 8.6];
export const SOLAR_VOICE_BEAT = 0.9;
export const SOLAR_PART_NAMES = ['solar-tubes', 'solar-beads', 'solar-plates', 'solar-feet', 'solar-panel-frames', 'solar-panel-cells'];

const TH = 25 * Math.PI / 180, TAN = Math.tan(TH), COS = Math.cos(TH), SIN = Math.sin(TH);
const SEC = 0.06, RSEC = 0.045, YF = 0.55, YB = YF + 2 * TAN, FOOT_H = 0.17, PLATE_H = 0.012, LIFT = FOOT_H + PLATE_H;
const ZS = [-1.85, 0, 1.85];
const NRM = new THREE.Vector3(SIN, COS, 0);                       // panel / slope normal (faces east and up)
const UPS = new THREE.Vector3(-COS, SIN, 0);                      // up-slope direction (toward the back)
const yr = (x) => YB - (x + 1) * TAN;                             // rafter centre line height at x

export function createSolarExhibit(W, o) {
  const { scene, M, pick, colBox, blobAt } = o;
  const ex = new THREE.Group(); ex.position.set(SOLAR_ORIGIN[0], 0, SOLAR_ORIGIN[1]); ex.userData.noBatch = true; scene.add(ex);
  const fr = new THREE.Group(); fr.userData.noBatch = true; ex.add(fr);                 // frame + panels (rides up onto the feet)
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- members ----------------
  const members = [];
  const add = (a, b, sec, hint, kind, group) => { members.push({ a: V(...a), b: V(...b), sec, hint, kind, group, id: members.length }); return members.length - 1; };
  const tri = ZS.map((z, i) => ({
    back: add([-1, 0, z], [-1, YB, z], SEC, V(0, 0, 1), 'leg', i),
    front: add([1, 0, z], [1, YF, z], SEC, V(0, 0, 1), 'leg', i),
    rafter: add([-1, YB, z], [1, YF, z], SEC, V(0, 0, 1), 'rafter', i),
    tie: add([-1 + SEC / 2, 0.3, z], [1 - SEC / 2, 0.3, z], SEC, V(0, 0, 1), 'tie', i),
    strut: add([-1 + SEC / 2, 0.32, z], [0.2, yr(0.2), z], SEC, V(0, 0, 1), 'strut', i),
  }));
  const railIds = [0.12, 1.1, 2.08].map((s) => {
    const base = V(1 - s * COS, YF + s * SIN, 0).addScaledVector(NRM, SEC / 2 + RSEC / 2);
    return add([base.x, base.y, -1.875], [base.x, base.y, 1.875], RSEC, NRM, 'rail', -1);
  });
  const tieZ = [];
  [-1, 1].forEach((x) => [[-1.85, 0], [0, 1.85]].forEach(([z0, z1]) => tieZ.push(add([x, 0.3, z0 + SEC / 2], [x, 0.3, z1 - SEC / 2], SEC, V(1, 0, 0), 'tieZ', -1))));
  const NM = members.length;                                                           // 22

  // orientation basis of a member: y = axis, x/z = section axes
  const basisOf = (dir, hint) => { const y = dir.clone().normalize(); let x = new THREE.Vector3().crossVectors(y, hint); if (x.lengthSq() < 1e-6) x = V(1, 0, 0); x.normalize(); const z = new THREE.Vector3().crossVectors(x, y).normalize(); return { x, y, z }; };
  members.forEach((m) => {
    const d = m.b.clone().sub(m.a); m.L = d.length(); m.dir = d.clone().normalize();
    m.P1 = m.a.clone().add(m.b).multiplyScalar(0.5); const B = basisOf(d, m.hint); m.B = B; m.Q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B.x, B.y, B.z));
    // laid out flat on the floor (stock, step 1 cuts them to length), east of the frame
    m.P0 = V(1.7 + 0.115 * m.id, m.sec / 2, 0); const B0 = basisOf(V(0, 0, 1), V(0, 1, 0)); m.Q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B0.x, B0.y, B0.z));
  });

  // ---------------- weld joints (a ring of beads at every joint) ----------------
  const joints = [];   // {m, pos, step, u0, u1}
  const endPos = (m, which, inset = 0.003) => (which === 'a' ? m.a.clone().addScaledVector(m.dir, inset) : m.b.clone().addScaledVector(m.dir, -inset));
  tri.forEach((t, i) => {
    const b0 = 0.03 + 0.31 * i; let k = 0; const J = (m, which) => { joints.push({ m, pos: endPos(members[m], which), step: 1, u0: b0 + 0.12 + 0.03 * k, u1: b0 + 0.12 + 0.03 * k + 0.05 }); k++; };
    J(t.back, 'b'); J(t.front, 'b'); J(t.tie, 'a'); J(t.tie, 'b'); J(t.strut, 'a'); J(t.strut, 'b');
  });
  const order3 = [tieZ[0], tieZ[1], tieZ[2], tieZ[3], railIds[0], railIds[1], railIds[2]];
  const win3 = {}; order3.forEach((m, n) => { win3[m] = 0.03 + n * 0.115; });
  tieZ.forEach((m) => { const s = win3[m]; joints.push({ m, pos: endPos(members[m], 'a'), step: 2, u0: s + 0.07, u1: s + 0.11 }); joints.push({ m, pos: endPos(members[m], 'b'), step: 2, u0: s + 0.09, u1: s + 0.13 }); });
  railIds.forEach((m) => ZS.forEach((z, k) => { const s = win3[m]; const p = members[m].P1.clone(); p.z = z; joints.push({ m, pos: p, step: 2, u0: s + 0.06 + 0.035 * k, u1: s + 0.06 + 0.035 * k + 0.045 }); }));
  tri.forEach((t, i) => { [t.back, t.front].forEach((m, j) => joints.push({ m, pos: endPos(members[m], 'a', 0.004), step: 4, u0: 0.55 + 0.06 * (i * 2 + j), u1: 0.55 + 0.06 * (i * 2 + j) + 0.065 })); });
  const NJ = joints.length;                                                             // 41
  // beads: one thin rounded fillet along each of the 4 square-section edges, instanced
  const BEAD_R = 0.0075;
  const beads = [];
  joints.forEach((jn, j) => {
    const m = members[jn.m], B = m.B, s = m.sec, ctr = jn.pos;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([fx, fz]) => {
      const out = B.x.clone().multiplyScalar(fx).addScaledVector(B.z, fz).normalize();
      const along = fx ? B.z : B.x;
      const side = out.clone().cross(along).normalize();
      const pos = ctr.clone().addScaledVector(out, s / 2 + BEAD_R * 0.22);
      beads.push({ pos, out, along, side, len: s * 0.88, j });
    });
  });
  const NB = beads.length;

  // ---------------- materials ----------------
  const zincNoise = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vZincWp;').replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 zp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n    zp = instanceMatrix * zp;\n#endif\n    vZincWp = (modelMatrix * zp).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZincWp;\nfloat zn(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat zs(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mix(mix(zn(i), zn(i + vec3(1,0,0)), f.x), mix(zn(i + vec3(0,1,0)), zn(i + vec3(1,1,0)), f.x), f.y); float b = mix(mix(zn(i + vec3(0,0,1)), zn(i + vec3(1,0,1)), f.x), mix(zn(i + vec3(0,1,1)), zn(i + vec3(1,1,1)), f.x), f.y); return mix(a, b, f.z); }').replace('#include <color_fragment>', '#include <color_fragment>\n  float sp = zs(vZincWp * 18.0) * 0.55 + zs(vZincWp * 43.0) * 0.45;\n  float cell = zs(vZincWp * 7.4);\n  diffuseColor.rgb *= 0.92 + 0.16 * sp + 0.06 * step(0.64, cell);\n  diffuseColor.rgb *= vec3(0.93, 0.99, 1.07);');
  };
  const zinc = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.45, metalness: 0.85, envMapIntensity: 0.7, emissive: 0x7a868e, emissiveIntensity: 0.18 });
  zinc.onBeforeCompile = zincNoise;
  const beadMat = new THREE.MeshStandardMaterial({ color: 0x7d858a, roughness: 0.55, metalness: 0.7, envMapIntensity: 0.65, emissive: 0x6a7378, emissiveIntensity: 0.12 });
  beadMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHot;\nvarying float vHot;\nvarying float vRoot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHot = aHot;\nvRoot = 1.0 - smoothstep(-0.25, 0.55, position.x);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHot;\nvarying float vRoot;').replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 haz = mix(vec3(0.48, 0.40, 0.30), vec3(0.30, 0.38, 0.50), 0.55);\n  diffuseColor.rgb = mix(diffuseColor.rgb, haz, vRoot * 0.38);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(1.0, 0.36, 0.07) * vHot * 5.0;');
  };
  const plateMat = zinc;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd2d6da, roughness: 0.4, metalness: 0.5, emissive: 0x4a4d50, emissiveIntensity: 0.25 });
  const cellCv = document.createElement('canvas'); cellCv.width = 512; cellCv.height = 300; {
    const x = cellCv.getContext('2d'); const g = x.createLinearGradient(0, 0, 512, 300); g.addColorStop(0, '#12254a'); g.addColorStop(0.5, '#1b3568'); g.addColorStop(1, '#0f2042'); x.fillStyle = g; x.fillRect(0, 0, 512, 300);
    x.strokeStyle = 'rgba(190,205,230,0.5)'; x.lineWidth = 2; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(i * 51.2, 0); x.lineTo(i * 51.2, 300); x.stroke(); } for (let j = 1; j < 6; j++) { x.beginPath(); x.moveTo(0, j * 50); x.lineTo(512, j * 50); x.stroke(); }
    x.strokeStyle = 'rgba(210,220,240,0.28)'; x.lineWidth = 1; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { for (let k = 1; k < 3; k++) { const px = i * 51.2 + k * 17; x.beginPath(); x.moveTo(px, j * 50); x.lineTo(px, j * 50 + 50); x.stroke(); } }
  }
  const cellTex = new THREE.CanvasTexture(cellCv); cellTex.colorSpace = THREE.SRGBColorSpace; cellTex.anisotropy = 4;
  const cellMat = new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: cellTex, roughness: 0.28, metalness: 0.35, emissive: 0x0b1a36, emissiveIntensity: 0.55, envMapIntensity: 1.3 });

  // ---------------- instanced meshes ----------------
  const mk = (geo, mat, n, name) => { const im = new THREE.InstancedMesh(geo, mat, n); im.name = name; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return im; };
  const tubes = mk(new THREE.BoxGeometry(1, 1, 1), zinc, NM, 'solar-tubes'); tubes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NM * 3).fill(1), 3); fr.add(tubes);
  const beadGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
  const beadMesh = mk(beadGeo, beadMat, NB, 'solar-beads'); beadMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3).fill(1), 3);
  const hotAttr = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1); hotAttr.setUsage(THREE.DynamicDrawUsage); beadGeo.setAttribute('aHot', hotAttr); fr.add(beadMesh);
  const legs = tri.flatMap((t) => [t.back, t.front]);   // 6 legs
  const plates = mk(new THREE.BoxGeometry(0.22, PLATE_H, 0.22), plateMat, 6, 'solar-plates'); ex.add(plates);
  const feet = mk(new THREE.BoxGeometry(0.42, FOOT_H, 0.42), new THREE.MeshStandardMaterial({ color: 0xb9bbbd, roughness: 0.95, metalness: 0, emissive: 0x4a4a4a, emissiveIntensity: 0.3 }), 6, 'solar-feet'); ex.add(feet);
  const panelGeo = new THREE.BoxGeometry(1.76, 0.035, 1.02), cellGeo = new THREE.PlaneGeometry(1.70, 0.96).rotateX(-Math.PI / 2).translate(0, 0.0186, 0);
  const pFrames = mk(panelGeo, frameMat, 4, 'solar-panel-frames'); fr.add(pFrames);
  const pCells = mk(cellGeo, cellMat, 4, 'solar-panel-cells'); fr.add(pCells);
  [tubes, pFrames, pCells, plates, feet].forEach((im) => pick(im, 'solar', 0));

  // panels: bay (z) x row (up the slope)
  const panels = [];
  [[-0.925, 0.55], [-0.925, 1.61], [0.925, 0.55], [0.925, 1.61]].forEach(([zc, s], i) => {
    const c = V(1 - s * COS, YF + s * SIN, zc).addScaledVector(NRM, SEC / 2 + RSEC + 0.0175);
    panels.push({ c, i, win: [0.04 + 0.22 * i, 0.04 + 0.22 * i + 0.2] });
  });
  const PB = { x: V(0, 0, 1), y: NRM.clone(), z: new THREE.Vector3().crossVectors(V(0, 0, 1), NRM).normalize() };

  // ---------------- scratch + helpers ----------------
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
  const setMember = (i, pos, quat, len, sec) => { _s.set(sec, Math.max(1e-4, len), sec); _m.compose(pos, quat, _s); tubes.setMatrixAt(i, _m); };
  const RAW = [0.22, 0.23, 0.25], ZINC = [1, 1, 1];
  const setMemberColor = (i, coat) => { tubes.setColorAt(i, _c.setRGB(lerp(RAW[0], ZINC[0], coat), lerp(RAW[1], ZINC[1], coat), lerp(RAW[2], ZINC[2], coat))); };
  const BRAW = [0.28, 0.28, 0.29], BZINC = [1, 1, 1];
  const setBead = (b, s, hot, coat) => {
    const e = beads[b], k = Math.max(1e-4, s);
    _x.copy(e.out).multiplyScalar(BEAD_R * k); _y.copy(e.along).multiplyScalar(e.len * k); _z.copy(e.side).multiplyScalar(BEAD_R * k);
    _m.makeBasis(_x, _y, _z).setPosition(e.pos); beadMesh.setMatrixAt(b, _m); hotAttr.setX(b, hot);
    beadMesh.setColorAt(b, _c.setRGB(lerp(BRAW[0], BZINC[0], coat), lerp(BRAW[1], BZINC[1], coat), lerp(BRAW[2], BZINC[2], coat)));
  };
  const jointBeads = joints.map((_, j) => beads.map((b, k) => (b.j === j ? k : -1)).filter((k) => k >= 0));
  const setPanel = (i, pos, s) => {
    _s.set(s, s, s); _m.makeBasis(_x.copy(PB.x).multiplyScalar(s), _y.copy(PB.y).multiplyScalar(s), _z.copy(PB.z).multiplyScalar(s)).setPosition(pos);
    pFrames.setMatrixAt(i, _m); pCells.setMatrixAt(i, _m);
  };
  const footXZ = legs.map((m) => [members[m].a.x, members[m].a.z]);
  const setFoot = (i, e, plateIn, lift) => {
    _q.identity(); _s.set(1, Math.max(1e-4, e), 1); _p.set(footXZ[i][0], FOOT_H * Math.max(1e-4, e) / 2, footXZ[i][1]); _m.compose(_p, _q, _s); feet.setMatrixAt(i, _m);
    const ps = Math.max(1e-4, plateIn); _s.set(ps, ps, ps); _p.set(footXZ[i][0], FOOT_H * e + PLATE_H / 2 + (1 - plateIn) * 0.25, footXZ[i][1]); _m.compose(_p, _q, _s); plates.setMatrixAt(i, _m);
  };

  // ---------------- story-only helpers (visible only while the story runs) ----------------
  const sroot = new THREE.Group(); sroot.visible = false; scene.add(sroot);
  const light = new THREE.PointLight(0xffb070, 0, 6, 2); sroot.add(light);
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 64; { const x = glowCv.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,245,220,1)'); g.addColorStop(0.25, 'rgba(255,170,80,0.7)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCv), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.name = 'solar-glow'; sroot.add(glow);
  const NSP = 56, spPos = new Float32Array(NSP * 3), spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xffc47a, size: 0.05, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparks.frustumCulled = false; sparks.name = 'solar-sparks'; sroot.add(sparks);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 1), new THREE.MeshBasicMaterial({ color: 0xe8c23a })); tape.name = 'solar-tape'; tape.position.set(SOLAR_ORIGIN[0] + 1.5, 0.004, SOLAR_ORIGIN[1]); sroot.add(tape);
  const spark = (pos, T, on) => {
    sparks.visible = on; if (!on) return;
    for (let i = 0; i < NSP; i++) {
      const a = i * 2.399, sp = 0.7 + 0.9 * ((i * 0.618) % 1), age = (((T * 3.2 + i * 0.371) % 1)) * 0.55;
      spPos[i * 3] = pos.x + Math.cos(a) * sp * age; spPos[i * 3 + 1] = pos.y + sp * 0.7 * age - 4.2 * age * age; spPos[i * 3 + 2] = pos.z + Math.sin(a) * sp * age;
    }
    spGeo.attributes.position.needsUpdate = true;
  };
  const worldOf = (p, lift) => V(SOLAR_ORIGIN[0] + p.x, p.y + lift, SOLAR_ORIGIN[1] + p.z);

  // ---------------- timing ----------------
  const timing = { t: [], len: SOLAR_SILENT_LEN.slice(), dur: 0 };
  const retime = (lens) => { let t = 0.6; timing.t = []; timing.len = lens; lens.forEach((l) => { timing.t.push(t); t += l; }); timing.dur = t + 1.4; };
  retime(SOLAR_SILENT_LEN);
  const stepP = (i, T) => seg(T, timing.t[i], timing.t[i] + timing.len[i]);

  // ---------------- the clock ----------------
  let lastKey = '';
  function apply(T) {
    const D = timing.dur, fin = T <= 0 || T >= D, full = fin || T < timing.t[0];
    const key = fin ? 'fin' : T.toFixed(3); if (key === lastKey && fin) return; lastKey = key;
    sroot.visible = !fin;
    // pre-roll: the finished exhibit dissolves (0 .. 0.6 s) so the build can start from bare floor
    const dis = (fin || T >= timing.t[0]) ? 1 : 1 - sm(seg(T, 0.02, timing.t[0]));
    ex.scale.setScalar(Math.max(1e-4, dis)); ex.visible = dis > 0.002 || fin;
    const p1 = full ? 1 : stepP(0, T), p2 = full ? 1 : stepP(1, T), p3 = full ? 1 : stepP(2, T), p4 = full ? 1 : stepP(3, T), p5 = full ? 1 : stepP(4, T), p6 = full ? 1 : stepP(5, T), p7 = full ? 1 : stepP(6, T);
    const tin = (i) => timing.t[i], len = (i) => timing.len[i];
    const tri2 = (g) => 0.03 + 0.31 * g;
    let weldPos = null, weldAmt = 0, cutPos = null;
    // --- members ---
    for (let i = 0; i < NM; i++) {
      const m = members[i];
      let cut = 1, mv = 1;
      if (!full) {
        const c0 = 0.05 + i * 0.04; cut = easeOut(seg(p1, c0, c0 + 0.07));
        if (m.group >= 0 && m.kind !== 'rail') { const b0 = tri2(m.group), k = [tri[m.group].back, tri[m.group].front, tri[m.group].rafter, tri[m.group].tie, tri[m.group].strut].indexOf(i); mv = sm(seg(p2, b0 + 0.012 * k, b0 + 0.012 * k + 0.13)); if (T < tin(1)) mv = 0; }
        else { const s = win3[i]; mv = sm(seg(p3, s, s + 0.09)); if (T < tin(2)) mv = 0; }
        if (p1 < 1 && T < tin(0) + len(0) && cut > 0 && cut < 1) { const f = members[i]; const zEnd = -f.L / 2 + f.L * cut; cutPos = V(SOLAR_ORIGIN[0] + f.P0.x, 0.05, SOLAR_ORIGIN[1] + zEnd); }
      }
      const L = m.L * (full ? 1 : Math.max(1e-3, cut));
      if (mv <= 0) {   // lying on the floor (growing as it is cut)
        _p.copy(m.P0); _p.z = -m.L / 2 + L / 2; if (full) _p.copy(m.P1);
        setMember(i, full ? m.P1 : _p, full ? m.Q1 : m.Q0, L, m.sec);
      } else {
        _p.lerpVectors(m.P0, m.P1, mv); _p.y += Math.sin(Math.PI * mv) * 0.35; _q.slerpQuaternions(m.Q0, m.Q1, mv);
        setMember(i, _p, _q, m.L, m.sec);
      }
      // galvanising sweep along the frame (step 4)
      const zc = m.P1.z, coat = full ? 1 : (T < tin(3) ? 0 : (T >= tin(3) + len(3) * 0.99 ? 1 : sm(seg(p4, 0.1 + 0.42 * ((zc + 1.9) / 3.8), 0.1 + 0.42 * ((zc + 1.9) / 3.8) + 0.34))));
      setMemberColor(i, coat);
    }
    tubes.instanceMatrix.needsUpdate = true; tubes.instanceColor.needsUpdate = true;
    // --- beads ---
    for (let j = 0; j < NJ; j++) {
      const jn = joints[j]; let s = 1, hot = 0, coat = 1;
      if (!full) {
        const pp = jn.step === 1 ? p2 : jn.step === 2 ? p3 : p5, st = jn.step === 1 ? 1 : jn.step === 2 ? 2 : 4, tw0 = tin(st) + jn.u0 * len(st), tw1 = tin(st) + jn.u1 * len(st);
        if (T < tw0) { s = 0; }
        else { const gr = seg(T, tw0, tw1); s = lerp(0.3, 1, sm(gr)); hot = (T < tw1 ? 1 : 1 - sm(seg(T, tw1, tw1 + 1.7))); if (T >= tw0 && T <= tw1 + 0.001) { weldPos = jn.pos; weldAmt = 1; weldPos = worldOf(jn.pos, LIFT * (p5 >= 1 ? 1 : liftAt(p5))); } }
        coat = T < tin(3) ? 0 : (T >= tin(3) + len(3) ? 1 : sm(seg(p4, 0.3, 0.9)));
        if (jn.step === 4 && T < tw0) s = 0;
      }
      jointBeads[j].forEach((b) => setBead(b, s <= 0 ? 1e-4 : s, hot, coat));
    }
    beadMesh.instanceMatrix.needsUpdate = true; beadMesh.instanceColor.needsUpdate = true; hotAttr.needsUpdate = true;
    // --- feet, plates, lift (step 5) ---
    const e5 = full ? 1 : sm(seg(p5, 0.05, 0.5)), plateIn = full ? 1 : easeOut(seg(p5, 0.02, 0.2)), liftNow = full ? LIFT : (T < tin(4) ? 0 : (FOOT_H * e5 + PLATE_H * plateIn));
    for (let i = 0; i < 6; i++) setFoot(i, T < tin(4) && !full ? 0 : e5, T < tin(4) && !full ? 0 : plateIn, liftNow);
    feet.instanceMatrix.needsUpdate = true; plates.instanceMatrix.needsUpdate = true; fr.position.y = liftNow;
    // --- panels (step 6) ---
    panels.forEach((pn) => {
      const e = full ? 1 : (T < tin(5) ? 0 : backOut(seg(p6, pn.win[0], pn.win[1])));
      const vis = full ? 1 : (T < tin(5) ? 0 : clamp(seg(p6, pn.win[0], pn.win[0] + 0.05)));
      _p.copy(pn.c).addScaledVector(UPS, (1 - e) * 1.7).addScaledVector(NRM, (1 - e) * 0.9);
      setPanel(pn.i, _p, vis <= 0 ? 1e-4 : 1);
      if (!full && T >= tin(5) && T < tin(5) + len(5) * pn.win[1] + 0.2 && vis > 0 && e < 0.985) { /* gliding in */ }
    });
    pFrames.instanceMatrix.needsUpdate = true; pCells.instanceMatrix.needsUpdate = true;
    cellMat.emissiveIntensity = full ? 0.55 : 0.55 + 0.6 * Math.sin(Math.PI * seg(p7, 0.1, 0.8)) * (T >= tin(6) ? 1 : 0);
    zinc.emissiveIntensity = full ? 0.34 : 0.34 + 0.4 * Math.sin(Math.PI * seg(p4, 0.05, 0.95)) * (T >= tin(3) ? 1 : 0);
    // --- tape, sparks, glow, light ---
    tape.visible = !full && T >= tin(0) && T < tin(1); if (tape.visible) { const k = sm(seg(p1, 0.0, 0.25)) * (1 - sm(seg(p1, 0.9, 1))); tape.scale.z = Math.max(1e-3, 3.9 * k); }
    const active = !full && ((weldPos && T >= tin(1) && T < tin(5) + len(4)) || (cutPos && T < tin(1)));
    const at = weldPos && T >= tin(1) ? weldPos : cutPos;
    if (active && at) { spark(at, T, true); glow.visible = true; glow.position.copy(at); const fl = 0.55 + 0.45 * Math.abs(Math.sin(T * 41) * Math.sin(T * 17)); glow.scale.setScalar((weldPos && T >= tin(1) ? 0.34 : 0.2) * fl); light.position.copy(at).add(V(0.15, 0.2, 0.15)); light.intensity = (weldPos && T >= tin(1) ? 14 : 5) * fl; }
    else { sparks.visible = false; glow.visible = false; light.intensity = 0; }
  }
  const liftAt = (p5) => (FOOT_H * sm(seg(p5, 0.05, 0.5)) + PLATE_H * easeOut(seg(p5, 0.02, 0.2))) / LIFT;

  // ---------------- camera ----------------
  // key = [lookX, lookY, lookZ, azimuth (0 = due east of the frame, + toward the south), radius, height, fov]
  const KEYS = [
    [2.2, 0.3, 0.0, 0.75, 4.8, 2.1, 50],
    [0.2, 0.8, -0.2, 0.45, 4.3, 1.8, 50],
    [0.0, 1.0, 0.0, -0.1, 4.6, 1.9, 50],
    [0.0, 0.9, 0.0, -0.5, 5.0, 1.9, 50],
    [0.6, 0.35, 0.0, -0.28, 3.6, 1.2, 48],
    [0.0, 1.1, 0.0, 0.35, 5.2, 2.0, 50],
    [0.0, 0.9, 0.0, 0.1, 6.2, 1.9, 50],
  ];
  const hermite = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  function path(T) {
    const D = timing.dur, kn = [0, ...timing.t.map((t, i) => t + timing.len[i] / 2), D], kv = [KEYS[0], ...KEYS, KEYS[KEYS.length - 1]];
    let i = 0; while (i < kn.length - 2 && T > kn[i + 1]) i++;
    const t0 = kn[i], t1 = kn[i + 1], u = clamp((T - t0) / (t1 - t0 || 1)), out = [];
    for (let k = 0; k < 7; k++) {
      const pm = i > 0 ? kv[i - 1][k] : kv[i][k], nx = i + 2 < kv.length ? kv[i + 2][k] : kv[i + 1][k];
      const m0 = (kv[i + 1][k] - pm) / 2, m1 = (nx - kv[i][k]) / 2;
      out.push(hermite(kv[i][k], kv[i + 1][k], m0, m1, u));
    }
    const portrait = typeof innerWidth !== 'undefined' && innerWidth < 700, r = out[4] * (portrait ? 1.3 : 1);
    const cx = SOLAR_ORIGIN[0], cz = SOLAR_ORIGIN[1];
    return { pos: V(cx + out[0] * 0 + Math.cos(out[3]) * r + (out[0] * 0.25), out[5] + (portrait ? 0.35 : 0), cz + Math.sin(out[3]) * r), look: V(cx + out[0], out[1], cz + out[2]), fov: portrait ? 34 : out[6] };
  }

  function setTiming({ voice, lang, caps } = {}) {
    const list = caps || api.caps || [];
    const lens = SOLAR_SILENT_LEN.map((base, i) => { const c = list[i]; const spoken = voice && c && c.audioSec && c.audioSec[lang || 'en']; return spoken ? Math.max(base * 0.9, spoken + SOLAR_VOICE_BEAT) : base; });
    retime(lens); list.forEach((c, i) => { if (timing.t[i] != null) c.t = timing.t[i]; }); api.dur = timing.dur; lastKey = ''; return timing.dur;
  }

  // ---------------- footprint, shadow, finished state ----------------
  colBox(SOLAR_ORIGIN[0] + 0.1, SOLAR_ORIGIN[1], 2.6, 4.1);
  blobAt(SOLAR_ORIGIN[0] + 0.1, SOLAR_ORIGIN[1], 3.4, 5.0);
  apply(0);
  const api = { root: ex, apply, path, setTiming, caps: null, setLang: () => {}, parts: { tubes, beads: beadMesh, plates, feet, pFrames, pCells }, counts: { members: NM, joints: NJ, beads: NB } };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: () => {} });
  return api;
}

// A small anvil on a tree stump (look only, picks the exhibit): merged by material in the world batcher.
export function createAnvilOnStump(o, x, z) {
  const { box, cyl, M, colBox, blobAt, pick } = o;
  const g = new THREE.Group(); g.position.set(x, 0, z); o.scene.add(g);
  const stump = cyl(0, 0.31, 0, 0.27, 0.32, 0.62, M.timberDark, g, 14), bark = cyl(0, 0.31, 0, 0.285, 0.335, 0.5, M.timber, g, 14);
  const body = box(0, 0.7, 0, 0.62, 0.12, 0.2, M.charInt, g), waist = box(0, 0.78, 0, 0.3, 0.06, 0.17, M.charInt, g), face = box(0, 0.86, 0, 0.5, 0.07, 0.24, M.charInt, g);
  const horn = cyl(0.36, 0.865, 0, 0.0, 0.085, 0.3, M.charInt, g, 10); horn.rotation.z = -Math.PI / 2; g.rotation.y = 1.15;
  [stump, bark, body, waist, face, horn].forEach((m) => pick && pick(m, 'solar', 0));
  colBox(x, z, 0.8, 0.8); blobAt(x, z, 1.2, 1.2);
  return g;
}
