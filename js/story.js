// "Start the process" — design office story: the model comes alive
// (measure -> sketches -> wireframe -> solid -> drawings -> trades -> self-building house -> walkthrough).
// Timeline = deterministic function of T (so Skip / Replay / Pause are trivial). A generic invented house; nothing from any client project.
import * as THREE from 'three';
import * as Art from './art.js?v=0.6.4.2';

const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (T, a, b) => clamp((T - a) / (b - a));
const back = (x) => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const DUR = 45;

export function createDesignStory(W, pickFn) {
  const root = W.houseAnchor, Y0 = 0.18;
  const parts = [], toDispose = [];
  const mats = (color, op = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: op, roughness: 0.8, emissive: 0xffb36b, emissiveIntensity: 0.1, ...extra });
  // trade signs ring (world offsets relative to the anchor, local coordinates)
  const TRADES = { en: ['Wood', 'Carpenter', 'Concrete', 'Windows', 'Roofing', 'Interior', 'Electricity', 'Plumbing'], pt: ['Madeira', 'Carpinteiro', 'Betão', 'Janelas', 'Telhado', 'Interior', 'Eletricidade', 'Canalização'] };
  const signPos = TRADES.en.map((_, i) => { const a = (i / 8) * Math.PI * 2 + 0.4; return new THREE.Vector3(Math.cos(a) * 2.1, Y0 + 1.1 + (i % 2) * 0.6, Math.sin(a) * 2.1); });
  const signs = signPos.map((p, i) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, toneMapped: false, opacity: 0, depthWrite: false })); m.material.map.colorSpace = THREE.SRGBColorSpace; m.position.copy(p); m.userData.c = c; root.add(m); m.visible = false; return m; });
  function setLang(L) {
    signs.forEach((s, i) => { const x = s.userData.c.getContext('2d'); x.fillStyle = '#2f3236'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#c9794a'; x.lineWidth = 8; x.strokeRect(8, 8, 496, 176); x.fillStyle = '#f0e6d8'; x.font = '700 56px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(TRADES[L][i], 256, 100); s.material.map.needsUpdate = true; });
  }
  setLang('pt');

  // part registry: kind 'core' follows the full schedule, 'late' only the assembly
  const wallBoxes = (axis, fixed, a0, a1, h, th, openings, col) => {
    const out = []; let cur = a0; const op = openings.slice().sort((p, q) => p.a - q.a);
    const mk = (u0, u1, y0, y1) => { if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return; const w = u1 - u0; out.push({ geo: axis === 'x' ? new THREE.BoxGeometry(w, y1 - y0, th) : new THREE.BoxGeometry(th, y1 - y0, w), pos: axis === 'x' ? [(u0 + u1) / 2, Y0 + (y0 + y1) / 2, fixed] : [fixed, Y0 + (y0 + y1) / 2, (u0 + u1) / 2], col }); };
    for (const o of op) { mk(cur, o.a, 0, h); mk(o.a, o.b, 0, o.y0); mk(o.a, o.b, o.y1, h); cur = o.b; } mk(cur, a1, 0, h); return out;
  };
  const add = (kind, geo, pos, color, o = {}) => {
    const m = new THREE.Mesh(geo, mats(color, o.op ?? 1, o.mat)); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); root.add(m);
    const src = o.src ?? 0; parts.push({ m, kind, home: new THREE.Vector3(...pos), src, a0: o.a0, a1: o.a1, base: o.op ?? 1, pop: o.pop, rot0: o.rot ? m.rotation.clone() : null, roof: o.roof });
    pickFn(m); return m;
  };
  const HX = 1.6, HZ = 1.2, WH = 1.4, wcol = 0xece7da;
  // foundation (concrete=2), frame posts (wood=0), walls (carpenter=1), roof (roofing=4), windows (3), door, interior (5), wires (6), pipes (7)
  add('core', new THREE.BoxGeometry(3.5, 0.14, 2.7), [0, Y0 + 0.07 - 0.0, 0], 0xb9b6ae, { src: 2, a0: 26.6, a1: 28.4 });
  const posts = [[-HX, -HZ], [0, -HZ], [HX, -HZ], [-HX, HZ], [HX, HZ], [0.8, HZ]];
  posts.forEach(([x, z], i) => add('core', new THREE.BoxGeometry(0.12, WH, 0.12), [x, Y0 + 0.14 + WH / 2 - 0.07, z], 0xa8814f, { src: 0, a0: 28.0 + i * 0.28, a1: 29.6 + i * 0.28 }));
  const T_ = 0.1, Wy = Y0 + 0.14;
  const wallDefs = [
    ...wallBoxes('x', HZ, -HX, HX, WH, T_, [{ a: -0.25, b: 0.25, y0: 0, y1: 0.95 }, { a: 0.8, b: 1.35, y0: 0.4, y1: 1.0 }], wcol),
    ...wallBoxes('x', -HZ, -HX, HX, WH, T_, [{ a: -1.2, b: -0.5, y0: 0.4, y1: 1.0 }, { a: 0.5, b: 1.2, y0: 0.4, y1: 1.0 }], wcol),
    ...wallBoxes('z', HX, -HZ, HZ, WH, T_, [{ a: -0.5, b: 0.5, y0: 0.4, y1: 1.0 }], wcol),
    ...wallBoxes('z', -HX, -HZ, HZ, WH, T_, [{ a: -0.4, b: 0.4, y0: 0.4, y1: 1.0 }], wcol),
  ];
  wallDefs.forEach((w, i) => add('core', w.geo, [w.pos[0], w.pos[1] + 0.14, w.pos[2]], w.col, { src: 1, a0: 28.6 + (i % 5) * 0.3, a1: 30.3 + (i % 5) * 0.3 }));
  // roof: two sloped panels + ridge beam (roofing = 4)
  const slope = Math.atan2(0.8, HZ + 0.25), len = Math.hypot(0.8, HZ + 0.25);
  [[-1, 1], [1, -1]].forEach(([s], i) => add('core', new THREE.BoxGeometry(HX * 2 + 0.5, 0.06, len), [0, Y0 + 0.14 + WH + 0.4 + 0.03, s * (HZ + 0.25) / 2], 0x3d4147, { src: 4, a0: 30.0 + i * 0.5, a1: 32.0 + i * 0.5, rot: [s * -slope * -1, 0, 0], roof: true }));
  add('core', new THREE.BoxGeometry(HX * 2 + 0.55, 0.08, 0.1), [0, Y0 + 0.14 + WH + 0.8 + 0.04, 0], 0xb4693a, { src: 4, a0: 31.5, a1: 32.5, roof: true });
  [-1, 1].forEach((s, i) => { const sh = new THREE.Shape(); sh.moveTo(-(HZ + 0.1), 0); sh.lineTo(HZ + 0.1, 0); sh.lineTo(0, 0.72); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(0.04, 0, 0);
    add('core', g, [s * (HX - 0.08), Y0 + 0.14 + WH, 0], wcol, { src: 4, a0: 30.6 + i * 0.4, a1: 32.2 + i * 0.4, roof: true }); });
  // windows (glass) + door
  const glass = { mat: { roughness: 0.05, metalness: 0.2, emissive: 0xffc88a, emissiveIntensity: 0.35 } };
  [[0, 0.7, HZ + 0.005, 0.5, 0.6], [1.075, 0.7, HZ + 0.005, 0.55, 0.6]].forEach(([x, y, z, w, h], i) => add('core', new THREE.BoxGeometry(w, h, 0.02), [x, Y0 + 0.14 + y, z], 0xbfe0f0, { op: 0.4, src: 3, a0: 32.4 + i * 0.3, a1: 33.6 + i * 0.3, pop: true, ...glass }));
  [[-0.85, -HZ - 0.005, 0.7], [0.85, -HZ - 0.005, 0.7]].forEach(([x, z, w], i) => add('core', new THREE.BoxGeometry(w, 0.6, 0.02), [x, Y0 + 0.14 + 0.7, z], 0xbfe0f0, { op: 0.4, src: 3, a0: 32.8 + i * 0.3, a1: 34.0 + i * 0.3, pop: true, ...glass }));
  add('core', new THREE.BoxGeometry(0.02, 0.6, 1.0), [HX + 0.005, Y0 + 0.14 + 0.7, 0], 0xbfe0f0, { op: 0.4, src: 3, a0: 33.2, a1: 34.4, pop: true, ...glass });
  add('core', new THREE.BoxGeometry(0.02, 0.6, 0.8), [-HX - 0.005, Y0 + 0.14 + 0.7, 0], 0xbfe0f0, { op: 0.4, src: 3, a0: 33.4, a1: 34.6, pop: true, ...glass });
  add('core', new THREE.BoxGeometry(0.46, 0.93, 0.04), [0, Y0 + 0.14 + 0.465, HZ + 0.01], 0x6b4a2b, { src: 0, a0: 34.0, a1: 35.0, pop: true }).userData.door = true;
  // interior (late, src 5)
  const L = (g, p, c, a0, o = {}) => add('late', g, [p[0], p[1], p[2]], c, { src: 5, a0, a1: a0 + 1.3, ...o });
  const fy = Y0 + 0.14;
  L(new THREE.BoxGeometry(0.1, 0.9, 1.0), [-0.5, fy + 0.45, -0.7], 0xece7da, 34.6);                                     // partition
  L(new THREE.BoxGeometry(0.7, 0.18, 1.0), [-1.1, fy + 0.09 + 0.1, -0.55], 0x7a6a8a, 35.2);                             // bed
  L(new THREE.BoxGeometry(0.7, 0.06, 0.3), [-1.25, fy + 0.3, -0.9], 0xf2f2f2, 35.5);                                    // pillow area
  L(new THREE.BoxGeometry(0.9, 0.22, 0.34), [0.9, fy + 0.11, 0.6], 0x6f7568, 35.7);                                     // sofa
  L(new THREE.BoxGeometry(0.4, 0.16, 0.4), [0.55, fy + 0.2, 0.0], 0xa8814f, 36.0);                                      // table
  L(new THREE.BoxGeometry(0.8, 0.34, 0.26), [0.9, fy + 0.17, -0.9], 0xcfae7c, 36.2);                                    // kitchen counter
  // services: wires (6) and pipes (7), "draw on" by scale
  [[-1.0, -1.0, 0.2], [0.6, -1.0, 0.8], [1.45, 0.2, 1.0]].forEach(([x, z, h], i) => L(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 6), [x, fy + 1.2 + i * 0.03, z], 0xffcf4a, 33.6 + i * 0.35, { src: 6, rot: [0, 0, Math.PI / 2], pop: true, a1: 35.2 + i * 0.3 }));
  [[-1.4, -0.6], [1.4, -0.9]].forEach(([x, z], i) => L(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), [x, fy + 0.45, z], 0x4a8fd0, 34.0 + i * 0.4, { src: 7, pop: true, a1: 35.6 + i * 0.4 }));

  // wireframe house (edges of the core parts, local coords, y relative to house base)
  const wirePos = [];
  parts.filter((p) => p.kind === 'core').forEach((p) => { p.m.updateMatrix(); const eg = new THREE.EdgesGeometry(p.m.geometry); const g = eg.clone().applyMatrix4(p.m.matrix); const a = g.attributes.position; for (let i = 0; i < a.count; i++) wirePos.push(a.getX(i), a.getY(i) - Y0, a.getZ(i)); });
  const wireMat = new THREE.LineBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0 });
  const wireGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wirePos, 3));
  const wire = new THREE.LineSegments(wireGeo, wireMat); wire.position.y = Y0; wire.scale.y = 0.001; root.add(wire);

  // tape/points, dimension lines, sketches, sheets, Tom
  const pt = (arr) => new THREE.BufferGeometry().setFromPoints(arr.map((a) => new THREE.Vector3(...a)));
  const ptsC = [[-HX - 0.2, Y0 + 0.02, -HZ - 0.2], [HX + 0.2, Y0 + 0.02, -HZ - 0.2], [HX + 0.2, Y0 + 0.02, HZ + 0.2], [-HX - 0.2, Y0 + 0.02, HZ + 0.2]];
  const cornerSph = ptsC.map((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb25e })); s.position.set(...p); s.scale.setScalar(0.001); root.add(s); return s; });
  const outline = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(5 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffd9a8, transparent: true })); root.add(outline); outline.frustumCulled = false;
  const tape = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(2 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffd23a, transparent: true })); root.add(tape); tape.frustumCulled = false;
  const dimLines = [[[-HX - 0.2, Y0 + 0.35, HZ + 0.55], [HX + 0.2, Y0 + 0.35, HZ + 0.55]], [[HX + 0.55, Y0 + 0.35, -HZ - 0.2], [HX + 0.55, Y0 + 0.35, HZ + 0.2]]].map((pp) => { const l = new THREE.Line(pt(pp), new THREE.LineBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0 })); root.add(l); return l; });
  const sketches = [0, 1, 2, 3, 4].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(Art.sketchTex(k)), transparent: true, side: THREE.DoubleSide, opacity: 0, toneMapped: false })); m.material.map.colorSpace = THREE.SRGBColorSpace; root.add(m); m.visible = false; return m; });
  const sheetCv = [Art.sheetPlan(), Art.sheetCut(), Art.sheetMat(), Art.sheetPlan(), Art.sheetCut(), Art.sheetMat(), Art.sheetPlan(), Art.sheetCut()];
  const sheets = sheetCv.map((c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, side: THREE.DoubleSide, opacity: 0, toneMapped: false })); m.material.map.colorSpace = THREE.SRGBColorSpace; root.add(m); m.visible = false; return m; });
  const tom = new THREE.Group(); { const b = new THREE.MeshStandardMaterial({ color: 0x2f3a4a }), o = new THREE.MeshStandardMaterial({ color: 0xe0701c }), s = new THREE.MeshStandardMaterial({ color: 0xd9a77e });
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.07), b); leg.position.y = 0.085; const tr = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.08), o); tr.position.y = 0.245; const hd = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), s); hd.position.y = 0.35; const hat = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb4693a })); hat.position.y = 0.36; tom.add(leg, tr, hd, hat); }
  tom.position.set(0, Y0, 0); tom.scale.setScalar(0.001); root.add(tom);
  const house = new THREE.Vector3(0, Y0 + 0.7, 0);
  const drawPoly = (line, pts, p) => { const a = line.geometry.attributes.position; const n = pts.length - 1; const f = p * n; for (let i = 0; i < pts.length; i++) { let q; if (i <= f) q = pts[i]; else if (i - 1 <= f) { const k = f - (i - 1); const A = pts[i - 1], B = pts[i]; q = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]; } else q = pts[Math.max(0, Math.floor(f))] ?? pts[0]; a.setXYZ(i, ...q); } a.needsUpdate = true; };
  const closed = [...ptsC, ptsC[0]];
  const tomPath = [[2.2, 1.9], [-HX - 0.35, HZ + 0.35], [-HX - 0.35, -HZ - 0.35], [HX + 0.35, -HZ - 0.35]];

  const hide = (o, v) => { o.visible = v; };
  function apply(T) {
    // beat 1: Tom, tape and corner points (1.5 - 11)
    const tIn = sm(seg(T, 1.4, 2.6)) * (1 - sm(seg(T, 9.8, 11)));
    tom.scale.setScalar(Math.max(0.001, tIn)); tom.visible = tIn > 0.01;
    const wp = seg(T, 2.4, 6.4) * (tomPath.length - 1), wi = Math.min(tomPath.length - 2, Math.floor(wp)), wk = wp - wi; const tx = tomPath[wi][0] + (tomPath[wi + 1][0] - tomPath[wi][0]) * sm(wk), tz = tomPath[wi][1] + (tomPath[wi + 1][1] - tomPath[wi][1]) * sm(wk);
    tom.position.set(tx, Y0, tz); tom.rotation.y = Math.atan2(-(tomPath[wi + 1][0] - tomPath[wi][0]), -(tomPath[wi + 1][1] - tomPath[wi][1])) + Math.PI;
    cornerSph.forEach((s, i) => { const k = back(seg(T, 3.0 + i * 0.8, 3.8 + i * 0.8)) * (1 - sm(seg(T, 10, 11.5))); s.scale.setScalar(Math.max(0.001, k)); s.visible = k > 0.01; });
    outline.visible = T > 3.0 && T < 12; drawPoly(outline, closed, sm(seg(T, 3.2, 7.0))); outline.material.opacity = 1 - sm(seg(T, 10.5, 12));
    tape.visible = T > 2.4 && T < 10; { const a = tape.geometry.attributes.position; a.setXYZ(0, tx, Y0 + 0.18, tz); a.setXYZ(1, ptsC[0][0], Y0 + 0.05, ptsC[0][2]); a.needsUpdate = true; } tape.material.opacity = 1 - sm(seg(T, 8.5, 10));
    // beat 2: dimension lines fade into sketches
    dimLines.forEach((l, i) => { l.visible = T > 6.5 && T < 11.5; l.material.opacity = sm(seg(T, 6.6 + i * 0.6, 7.8 + i * 0.6)) * (1 - sm(seg(T, 9.8, 11.2))); });
    sketches.forEach((s, i) => {
      const a0 = 8.4 + i * 0.35, vis = sm(seg(T, a0, a0 + 1.2)) * (1 - sm(seg(T, 13.0 + i * 0.1, 14.4 + i * 0.1)));
      const ang = i * 1.26 + T * 0.18, rr = 1.55 - sm(seg(T, 11.4, 14.2)) * 1.4; s.visible = vis > 0.01; s.material.opacity = vis;
      s.position.set(Math.cos(ang) * rr, Y0 + 1.0 + Math.sin(T * 1.2 + i) * 0.05 + sm(seg(T, 11.4, 14.2)) * 0.2, Math.sin(ang) * rr); s.rotation.y = (i - 2) * 0.22; s.scale.setScalar(1 - sm(seg(T, 12.5, 14.4)) * 0.6);
    });
    // beat 3: sketches rise into a wireframe
    const wUp = sm(seg(T, 11.8, 15.6)); wire.scale.y = Math.max(0.001, wUp); wire.visible = T > 11.8 && T < 26;
    wireMat.opacity = wUp * (1 - sm(seg(T, 17.0, 19.5)) * 0.8) * (1 - sm(seg(T, 24, 25.5)));
    // beat 4: solid skin. beats 5-7: parts leave to the trades and come back
    const solid = sm(seg(T, 16.2, 19.4)), out = sm(seg(T, 23.2, 25.4));
    parts.forEach((p) => {
      let op = 0, off = 0, sc = 1; const k = p.src;
      if (p.kind === 'core' && T < 25.4) { op = solid * (1 - out); off = out; }
      else if (p.kind === 'core' || p.kind === 'late') { const q = seg(T, p.a0, p.a1); if (T >= p.a0 || p.kind === 'core' && T >= 25.4 && T >= p.a0) { op = sm(seg(T, p.a0, p.a0 + 0.4)); off = 1 - sm(q); } else { op = 0; off = 1; } }
      if (p.kind === 'core' && T < 25.4 && T < 16.2) op = 0;
      const sp = signPos[k];
      const src = new THREE.Vector3(sp.x, sp.y - Y0, sp.z).multiplyScalar(1);
      p.m.position.copy(p.home).addScaledVector(src.clone().add(new THREE.Vector3(0, 0, 0)), off * 0.9);
      if (p.pop) { sc = op > 0 ? Math.max(0.001, back(seg(T, p.a0 ?? 0, (p.a1 ?? 1)))) : 0.001; if (T < 25.4 && p.kind === 'core') sc = Math.max(0.001, solid) * (1 - out) + 0.001; }
      p.m.scale.setScalar(sc);
      let roofLift = 0; if (p.roof) { roofLift = sm(seg(T, 37.0, 38.6)) * (1 - sm(seg(T, 42.2, 43.8))); p.m.position.y += roofLift * 1.6; p.m.position.z += roofLift * 0.3; }
      if (p.m.userData.door) { const o = sm(seg(T, 38.0, 39.0)) * (1 - sm(seg(T, 43.2, 44.2))); p.m.position.x += o * 0.55; p.m.position.z += 0.05 * o; }
      p.m.visible = op > 0.01 && sc > 0.01; p.m.material.opacity = op * p.base;
    });
    // beat 4/5: drawings peel off, fly to trade signs
    sheets.forEach((s, i) => {
      const peel = sm(seg(T, 17.6 + i * 0.25, 19.6 + i * 0.25)), fly = sm(seg(T, 22.0 + i * 0.2, 24.2 + i * 0.2)), vis = peel * (1 - sm(seg(T, 25, 26)));
      const a = (i / 8) * Math.PI * 2 + 0.4, near = new THREE.Vector3(Math.cos(a) * 1.2, Y0 + 0.6 + (i % 3) * 0.2, Math.sin(a) * 1.0);
      s.position.copy(house).lerp(near, peel).lerp(new THREE.Vector3(signPos[i].x * 0.9, signPos[i].y - 0.1, signPos[i].z * 0.9), fly); s.rotation.y = ((i % 3) - 1) * 0.3; s.scale.setScalar(0.4 + peel * 0.8 - fly * 0.2); s.visible = vis > 0.01; s.material.opacity = vis;
    });
    signs.forEach((s, i) => { const v = sm(seg(T, 21.4 + i * 0.12, 22.6 + i * 0.12)) * (1 - sm(seg(T, 25.4, 27 + i * 0.1))); s.visible = v > 0.01; s.material.opacity = v; s.rotation.y = 0; const sc = 0.8 + v * 0.2; s.scale.setScalar(sc); });
  }

  // camera path: orbit overview while the house builds, then a walk through the finished house
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const local = (x, y, z) => root.localToWorld(new THREE.Vector3(x, y, z));
  function path(T) {
    const c = root.localToWorld(new THREE.Vector3(0, 0, 0)); // anchor
    const orbit = () => { const az = 0.55 * Math.sin(T * 0.16), r = 5.4 - 0.5 * sm(seg(T, 10, 20)), h = 2.7 - 0.3 * sm(seg(T, 20, 36)); const d = new THREE.Vector3(Math.sin(az) * r, h, Math.cos(az) * r); /* local: +z faces the entrance */
      return { pos: local(d.x, d.y, d.z), look: local(0, Y0 + 0.65, 0), fov: 55 }; };
    let r = orbit();
    const w = seg(T, 37.2, 38.8), wk = (u) => sm(seg(T, 37.2 + u, 39.4 + u));
    if (T >= 37.2) {
      const E = Y0 + 0.14 + 0.78, keys = [ // [time, camera local, look local]
        [37.2, [0, 2.2, 5.0], [0, Y0 + 0.65, 0]], [39.0, [0, E + 0.1, 3.0], [0, E - 0.1, 0.5]], [40.4, [0, E, 1.6], [-0.9, E - 0.25, -0.2]], [42.0, [0.2, E, 0.5], [1.0, E - 0.3, -0.7]], [43.2, [0.0, 1.8, 3.4], [0, Y0 + 0.5, 0]], [45, [0, 2.4, 5.0], [0, Y0 + 0.6, 0]]];
      let i = 0; while (i < keys.length - 2 && T > keys[i + 1][0]) i++; const A = keys[i], B = keys[i + 1], u = sm(seg(T, A[0], B[0]));
      const p = new THREE.Vector3(...A[1]).lerp(new THREE.Vector3(...B[1]), u), l = new THREE.Vector3(...A[2]).lerp(new THREE.Vector3(...B[2]), u);
      const wpos = local(p.x, p.y, p.z), wl = local(l.x, l.y, l.z); const k = sm(seg(T, 37.2, 38.0)); r = { pos: r.pos.clone().lerp(wpos, k), look: r.look.clone().lerp(wl, k), fov: 55 + 8 * sm(seg(T, 38.2, 39.4)) * (1 - sm(seg(T, 42.4, 43.4))) };
    }
    return r;
  }
  return { dur: DUR, apply, path, setLang, parts, signs };
}
