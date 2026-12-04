// v0.7.8 house-process hall: the Roundhouse project assembles itself on the floor in six steps
// (measuring -> marking the circle -> foundation -> wood frames & posts -> roof -> finished house),
// plus the architect's drafting table with the roundhouse drawing (opens the roundhouse viewer).
// Sizes come from assets/roundhouse/data/geometry.json (mm, house centre origin, +x east, +y north). Anonymous project.
import * as THREE from 'three';
const G = {
  R: 5000, plinth: { w: 400, h: 400 }, head: 2655,
  posts: [[-5000, -6000, 2127], [5000, -6000, 2127], [-5000, 6000, 3601], [5000, 6000, 3601], [0, -5000, 2250], [5000, 0, 2864], [0, 5000, 3478], [-5000, 0, 2864], [0, 0, 3044]],
  ext: [[9000, -6000, 2127], [9000, 0, 2864], [9000, 6000, 3601]],
  beamXs: [-5000, 0, 5000, 9000], purlinYs: [-6125, -4500, -3000, -1500, 0, 1500, 3000, 4500, 6125],
  roof: { x0: -6000, x1: 10500, y0: -6200, y1: 6200 }, tan: 0.1227845609029046,
};
const topAt = (y) => 3044 + (y / 1000) * G.tan * 1000 + 0;   // roof underside at the centre post, rising to the north
const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (T, a, b) => clamp((T - a) / (b - a));
export const STEP_T = [0.6, 7.6, 14.6, 21.6, 28.6, 35.6];
export const RH_DUR = 44;

// ---- the drawing on the drafting table: plan + east elevation from the same numbers ----
export function drawRoundhouseSheet(c, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.fillStyle = '#f4efe3'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#d8cfbd'; x.lineWidth = 1; for (let i = 0; i < W; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 0; j < H; j += 24) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.strokeStyle = '#2b3a55'; x.lineWidth = 3; x.strokeRect(14, 14, W - 28, H - 28);
  const ink = '#24324d';
  // plan (left)
  const s = (H * 0.62) / 12400, cx = W * 0.27, cy = H * 0.43; const P = (hx, hy) => [cx + hx * s, cy - hy * s];
  x.setLineDash([10, 7]); x.strokeStyle = '#7d8aa3'; x.lineWidth = 2; const [ax, ay] = P(G.roof.x0, G.roof.y1), [bx, by] = P(G.roof.x1, G.roof.y0); x.strokeRect(ax, ay, bx - ax, by - ay);
  G.beamXs.forEach((bxm) => { const [p, q] = P(bxm, G.roof.y1), [, r] = P(bxm, G.roof.y0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke(); }); x.setLineDash([]);
  x.strokeStyle = ink; x.lineWidth = (G.plinth.w * s); x.beginPath(); x.arc(cx, cy, G.R * s, 0, Math.PI * 2); x.stroke();
  x.fillStyle = ink; [...G.posts, ...G.ext].forEach(([hx, hy]) => { const [p, q] = P(hx, hy); x.fillRect(p - 5, q - 5, 10, 10); });
  x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + G.R * s * Math.cos(-0.6), cy + G.R * s * Math.sin(-0.6)); x.stroke();
  x.font = `600 ${Math.round(H * 0.03)}px Inter, Arial, sans-serif`; x.fillText('R 5.00 m', cx + 24, cy - 30);
  x.font = `600 ${Math.round(H * 0.032)}px Inter, Arial, sans-serif`; x.fillText(L === 'pt' ? 'PLANTA' : 'PLAN', W * 0.05, H * 0.08);
  x.beginPath(); x.moveTo(W * 0.47, H * 0.12); x.lineTo(W * 0.47, H * 0.05); x.stroke(); x.fillText('N', W * 0.462, H * 0.045);
  // east elevation (right)
  const e0 = W * 0.56, gy = H * 0.66, es = (W * 0.38) / 12400; const E = (hy, z) => [e0 + (hy + 6200) * es, gy - z * es];
  x.fillText(L === 'pt' ? 'ALÇADO NASCENTE' : 'EAST ELEVATION', e0, H * 0.08);
  x.lineWidth = 2; x.beginPath(); x.moveTo(e0 - 10, gy); x.lineTo(e0 + 12400 * es + 10, gy); x.stroke();
  x.fillStyle = '#c9c0ad'; { const [p, q] = E(-G.R, G.plinth.h), [r] = E(G.R, 0); x.fillRect(p, q, r - p, G.plinth.h * es); }
  x.strokeStyle = ink; { const [p, q] = E(-G.R, G.head), [r, t] = E(G.R, G.plinth.h); x.strokeRect(p, q, r - p, t - q); }
  x.lineWidth = 3; x.beginPath(); { const [p, q] = E(-6200, 2127 - 60), [r, t] = E(6200, 3601 + 60); x.moveTo(p, q); x.lineTo(r, t); } x.stroke();
  x.lineWidth = 1.5; [[-6000, 2127], [-5000, 2250], [0, 3044], [5000, 3478], [6000, 3601]].forEach(([hy, z]) => { const [p, q] = E(hy, z), [, r] = E(hy, 0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke(); });
  x.font = `500 ${Math.round(H * 0.026)}px Inter, Arial, sans-serif`; x.fillStyle = ink; x.fillText('7°', E(0, 3300)[0], E(0, 3300)[1] - 14);
  // title block
  const tb = [W * 0.56, H * 0.74, W * 0.41, H * 0.21]; x.lineWidth = 2; x.strokeRect(...tb);
  x.fillStyle = '#c46835'; x.font = `700 ${Math.round(H * 0.03)}px Inter, Arial, sans-serif`; x.fillText(L === 'pt' ? 'UM PROJETO EM CURSO' : "A PROJECT I'M WORKING ON NOW", tb[0] + 16, tb[1] + H * 0.05);
  x.fillStyle = ink; x.font = `600 ${Math.round(H * 0.05)}px Georgia, serif`; x.fillText(L === 'pt' ? 'Projeto casa redonda' : 'Roundhouse project', tb[0] + 16, tb[1] + H * 0.11);
  x.font = `500 ${Math.round(H * 0.026)}px Inter, Arial, sans-serif`; x.fillText(L === 'pt' ? 'Toque para entrar na casa em 3D' : 'Tap to walk into the house in 3D', tb[0] + 16, tb[1] + H * 0.165);
}

export function createRoundhouseHall(W, o) {
  const { scene, M, pick, tex, langDraw, colBox, blobAt } = o;
  const C = o.center, S = o.scale, root = new THREE.Group(); root.position.set(C[0], 0, C[1]); root.rotation.y = Math.PI / 2; root.userData.noBatch = true; scene.add(root);   // house east -> hall north
  const mm = (v) => (v / 1000) * S, Y0 = 0.12;
  const H = (hx, hy) => [mm(hx), mm(-hy)];   // house plan -> root local (x, z)
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const fade = (m) => { m.transparent = true; m.depthWrite = true; return m; };
  // site pad (static)
  { const pad = new THREE.Mesh(new THREE.BoxGeometry(mm(17600), Y0, mm(13400)), M.soil || mat(0x5a4330)); pad.position.set(mm(2250), Y0 / 2, 0); root.add(pad); }
  const R = mm(G.R);
  // step 1: tape measure (case + ribbon), pegs, string
  const tapeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), mat(0xd9a521)); tapeCase.position.set(-R - 0.1, Y0 + 0.03, 0); root.add(tapeCase);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.025), mat(0xf0c419, { side: THREE.DoubleSide })); ribbon.rotation.x = -Math.PI / 2; root.add(ribbon);
  const pegN = 12, pegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.16, 0.025), mat(0xc8a06a), pegN + 1); root.add(pegs);
  const pegPos = [...Array(pegN)].map((_, i) => { const a = (i / pegN) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; }); pegPos.push([0, 0]);
  const string = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, 0.006), mat(0xffffff, { emissive: 0x444444 })); root.add(string);
  // step 2: lime circle
  const ringM = mat(0xf4f1e8, { emissive: 0x333333 }); let ring = null, ringQ = -1; const ringTo = (p) => { const qn = Math.round(p * 64); if (qn === ringQ) return; ringQ = qn; p = qn / 64; if (ring) { root.remove(ring); ring.geometry.dispose(); } if (p <= 0) { ring = null; return; } ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 64, 1, 0, Math.PI * 2 * p), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = Y0 + 0.004; root.add(ring); };
  // step 3: plinth ring + post footings
  const plinthG = new THREE.CylinderGeometry(R + mm(200), R + mm(200), mm(G.plinth.h), 64, 1, true); const plinthIn = new THREE.CylinderGeometry(R - mm(200), R - mm(200), mm(G.plinth.h), 64, 1, true);
  const stoneM = mat(0xb9ad98); const plinth = new THREE.Group(); [plinthG, plinthIn].forEach((g, i) => { const m = new THREE.Mesh(g, stoneM); if (i) m.material = stoneM; plinth.add(m); });
  { const top = new THREE.Mesh(new THREE.RingGeometry(R - mm(200), R + mm(200), 64), stoneM); top.rotation.x = -Math.PI / 2; top.position.y = mm(G.plinth.h) / 2; plinth.add(top); }
  plinth.position.y = Y0 + mm(G.plinth.h) / 2; root.add(plinth);
  const allPosts = [...G.posts, ...G.ext];
  const foot = new THREE.InstancedMesh(new THREE.BoxGeometry(mm(600), mm(250), mm(600)), stoneM, allPosts.length); root.add(foot);
  // step 4: posts, beams, studs, head plate
  const woodM = mat(0x9a6a3c); const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(mm(200), 1, mm(200)), woodM, allPosts.length); root.add(posts);
  const studN = 28, studH = mm(G.head - G.plinth.h); const studs = new THREE.InstancedMesh(new THREE.BoxGeometry(mm(100), 1, mm(150)), woodM, studN); root.add(studs);
  const headRing = new THREE.Mesh(new THREE.TorusGeometry(R, mm(80), 4, 64), woodM); headRing.rotation.x = Math.PI / 2; headRing.position.y = Y0 + mm(G.head); root.add(headRing);
  const beamGeos = G.beamXs.map((bx) => { const len = mm(G.roof.y1 - G.roof.y0) / Math.cos(Math.atan(G.tan)); const g = new THREE.BoxGeometry(mm(200), mm(240), len); g.rotateX(Math.atan(G.tan)); const [lx] = H(bx, 0); g.translate(lx, Y0 + mm(topAt(0)) + mm(120), 0); return g; });
  const beams = new THREE.Group(); beamGeos.forEach((g) => beams.add(new THREE.Mesh(g, woodM))); root.add(beams);
  // step 5: purlins + roof
  const purl = new THREE.Group(); G.purlinYs.forEach((py) => { const g = new THREE.BoxGeometry(mm(G.roof.x1 - G.roof.x0), mm(200), mm(150)); const [, lz] = H(0, py); g.translate(mm((G.roof.x0 + G.roof.x1) / 2), Y0 + mm(topAt(py)) + mm(340), lz); purl.add(new THREE.Mesh(g, woodM)); }); root.add(purl);
  const roofM = fade(mat(0x5f7f4a)); const roofG = new THREE.BoxGeometry(mm(G.roof.x1 - G.roof.x0), mm(180), mm(G.roof.y1 - G.roof.y0) / Math.cos(Math.atan(G.tan))); roofG.rotateX(Math.atan(G.tan));
  const roof = new THREE.Mesh(roofG, roofM); const roofY = Y0 + mm(topAt(0)) + mm(530); root.add(roof);
  // step 6: cob wall + windows + door
  const cobM = fade(mat(0xe2cfac, { side: THREE.DoubleSide, emissive: 0x4a3620, emissiveIntensity: 0.5 })); const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, mm(G.head - G.plinth.h), 64, 1, true), cobM); wall.position.y = Y0 + mm(G.plinth.h) + mm(G.head - G.plinth.h) / 2; root.add(wall);
  const glassM = fade(mat(0x1d2a38, { emissive: 0x6b4a22, emissiveIntensity: 0.6 })); const winA = [-0.9, -0.3, 0.5, 1.9, 2.6, 3.6, 4.4]; const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(mm(1000), mm(1900), mm(40)), glassM, winA.length); root.add(wins);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  winA.forEach((a, i) => { q.setFromAxisAngle(up, a + Math.PI / 2); v.set(Math.cos(a) * (R + 0.01), Y0 + mm(580 + 950), -Math.sin(a) * (R + 0.01)); m4.compose(v, q, sc.set(1, 1, 1)); wins.setMatrixAt(i, m4); });
  const door = new THREE.Mesh(new THREE.BoxGeometry(mm(40), mm(2490), mm(1900)), fade(mat(0x6b4426))); const da = -Math.PI / 2; door.position.set(Math.cos(da) * (R + 0.02), Y0 + mm(400 + 1245), -Math.sin(da) * (R + 0.02)); door.rotation.y = da; root.add(door);
  [pegs, foot, posts, studs, wins].forEach((im) => { im.frustumCulled = false; });
  colBox(C[0], C[1] - mm(2250), mm(13400), mm(17600));
  blobAt(C[0], C[1] - mm(2250), mm(15000), mm(19000));
  const setInst = (im, i, x, y, z, sx, sy, sz) => { m4.compose(v.set(x, y, z), q.identity(), sc.set(sx, sy, sz)); im.setMatrixAt(i, m4); };
  function apply(T) {
    const st = STEP_T, p = (k, a = 0.4, b = 5.6) => sm(seg(T, st[k] + a, st[k] + b));
    // 1 measuring
    const pr = p(0, 0.5, 3.2), done6 = p(5, 0.5, 4.0);
    ribbon.visible = pr > 0 && done6 < 1; ribbon.scale.x = Math.max(0.001, 2 * R * pr); ribbon.position.set(-R + R * pr, Y0 + 0.006, 0); tapeCase.visible = ribbon.visible;
    for (let i = 0; i <= pegN; i++) { const k = sm(seg(T, st[0] + 2.4 + i * 0.22, st[0] + 2.8 + i * 0.22)) * (1 - done6); const [px, pz] = pegPos[i]; setInst(pegs, i, px, Y0 + 0.08 * k, pz, 1, Math.max(0.001, k), 1); }
    pegs.instanceMatrix.needsUpdate = true; pegs.visible = T > st[0] + 2.4 && done6 < 1;
    // 2 marking (string sweeps round the centre peg)
    const mk = p(1, 0.6, 5.4); ringTo(mk * (1 - done6) > 0 ? mk : 0); if (ring) ring.visible = done6 < 1;
    const sw = mk > 0 && mk < 1 ? mk : (T > st[0] + 3 && T < st[1] ? 0.08 : -1); string.visible = sw >= 0; if (sw >= 0) { const a = sw * Math.PI * 2; string.scale.x = R; string.position.set(Math.cos(a) * R / 2, Y0 + 0.05, -Math.sin(a) * R / 2); string.rotation.y = a; }
    // 3 foundation
    const fd = p(2, 0.4, 4.2); plinth.visible = fd > 0; plinth.scale.y = Math.max(0.001, fd); plinth.position.y = Y0 + mm(G.plinth.h) * fd / 2;
    allPosts.forEach(([hx, hy], i) => { const k = sm(seg(T, st[2] + 2.5 + i * 0.12, st[2] + 3.2 + i * 0.12)); const [lx, lz] = H(hx, hy); setInst(foot, i, lx, Y0 + mm(125) * k, lz, 1, Math.max(0.001, k), 1); }); foot.instanceMatrix.needsUpdate = true; foot.visible = T > st[2] + 2.5;
    // 4 frames & posts
    allPosts.forEach(([hx, hy, top], i) => { const k = sm(seg(T, st[3] + 0.4 + i * 0.25, st[3] + 1.4 + i * 0.25)); const [lx, lz] = H(hx, hy); const h = mm(top + 200); setInst(posts, i, lx, Y0 + h * k / 2, lz, 1, Math.max(0.001, h * k), 1); }); posts.instanceMatrix.needsUpdate = true; posts.visible = T > st[3] + 0.4;
    for (let i = 0; i < studN; i++) { const a = (i / studN) * Math.PI * 2, k = sm(seg(T, st[3] + 2.0 + i * 0.06, st[3] + 2.6 + i * 0.06)); setInst(studs, i, Math.cos(a) * R, Y0 + mm(G.plinth.h) + studH * k / 2, -Math.sin(a) * R, 1, Math.max(0.001, studH * k), 1); } studs.instanceMatrix.needsUpdate = true; const studOn = T > st[3] + 2.0;
    const hr = p(3, 4.2, 5.2); headRing.visible = hr > 0; headRing.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * hr));
    const bm = p(3, 4.6, 6.0); beams.visible = bm > 0; beams.position.y = (1 - bm) * 1.2;
    // 5 roof
    const pu = p(4, 0.4, 2.6); purl.visible = pu > 0; purl.position.y = (1 - pu) * 1.0;
    const rf = p(4, 2.6, 5.4); roof.visible = rf > 0; roof.position.y = roofY + (1 - rf) * 1.4; roofM.opacity = rf; roofM.transparent = rf < 1;
    // 6 finished
    const fn = done6; wall.visible = fn > 0; cobM.opacity = fn; cobM.transparent = fn < 1; wins.visible = fn > 0.5; door.visible = fn > 0.5; studs.visible = studOn && fn < 1;
  }
  // camera path: slow orbit from the walkway side, low for measuring, higher for the roof
  const local = (x, y, z) => root.localToWorld(new THREE.Vector3(x, y, z));
  function path(T) {
    const k = sm(seg(T, 0, RH_DUR)), az = 0.25 + 1.0 * k + 0.12 * Math.sin(T * 0.25);   // world azimuth around the model, +x (walkway) to +z (entrance)
    const r = 4.9 - 0.6 * sm(seg(T, STEP_T[0], STEP_T[1])) + 0.5 * sm(seg(T, STEP_T[3], STEP_T[5])) + 0.9 * sm(seg(T, STEP_T[5], STEP_T[5] + 4)), h = 1.7 + 1.3 * sm(seg(T, STEP_T[1], STEP_T[4])) - 1.75 * sm(seg(T, STEP_T[5], STEP_T[5] + 4));
    const c = new THREE.Vector3(C[0], 0, C[1] - mm(2250));
    return { pos: new THREE.Vector3(c.x + Math.sin(az) * r, h, c.z + Math.cos(az) * r), look: new THREE.Vector3(c.x, 0.5 + 0.3 * sm(seg(T, STEP_T[3], STEP_T[5])) - 0.25 * sm(seg(T, STEP_T[5], STEP_T[5] + 4)), c.z), fov: 58 };
  }
  // drafting table (free-standing, tilted board, parallel ruler, lamp, stool, pencils, scale ruler)
  const DT = o.table, tg = new THREE.Group(); tg.position.set(DT[0], 0, DT[1]); tg.rotation.y = DT[2] || 0; scene.add(tg);
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, parent = tg) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); parent.add(me); return me; };
  const steel = M.steel || mat(0x8a8f96, { metalness: 0.6 }), dark = M.charInt || mat(0x222222), wood = M.timberLight || mat(0xc9a377);
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.82, 10), dark, 0, 0.41, -0.15);                       // pedestal
  add(new THREE.BoxGeometry(0.9, 0.04, 0.08), dark, 0, 0.02, -0.15); add(new THREE.BoxGeometry(0.08, 0.04, 0.8), dark, 0, 0.02, -0.15);   // feet
  add(new THREE.BoxGeometry(0.14, 0.06, 0.12), dark, 0, 0.84, -0.15);                                   // tilt head
  const tilt = -0.65, board = new THREE.Group(); board.position.set(0, 0.93, -0.12); board.rotation.x = tilt; tg.add(board);   // ~37 degrees
  add(new THREE.BoxGeometry(1.32, 0.94, 0.035), wood, 0, 0, -0.02, 0, 0, 0, board);
  const dc = document.createElement('canvas'); dc.width = 1400; dc.height = 960; const dtx = tex(dc);
  const drawing = add(new THREE.PlaneGeometry(1.2, 0.82), new THREE.MeshBasicMaterial({ map: dtx, toneMapped: false }), 0, 0.02, 0.0, 0, 0, 0, board); pick(drawing, 'roundhouse', 0);
  langDraw.push((L) => { drawRoundhouseSheet(dc, L); dtx.needsUpdate = true; });
  add(new THREE.BoxGeometry(1.36, 0.035, 0.06), wood, 0, -0.49, 0.02, 0, 0, 0, board);                  // pencil ledge
  add(new THREE.BoxGeometry(1.3, 0.05, 0.012), mat(0xe9e4da), 0, -0.12, 0.03, 0, 0, 0, board);          // parallel ruler
  [-0.67, 0.67].forEach((sx) => add(new THREE.CylinderGeometry(0.003, 0.003, 0.9, 4), steel, sx, 0, 0.02, 0, 0, 0, board));
  [[-0.3, 0xc46835], [-0.22, 0x2b3a55], [-0.15, 0x3d6b3a]].forEach(([px, col]) => add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 6), mat(col), px, -0.475, 0.06, 0, 0, Math.PI / 2, board));
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 3), mat(0xf2efe6), 0.25, -0.47, 0.06, 0, 0, Math.PI / 2, board);   // triangular scale ruler
  // lamp clamped at the top-left corner
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), steel, -0.62, 0.62, 0.0, 0, 0, 0.0, board);
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 6), steel, -0.45, 0.9, 0.12, 0.5, 0, -1.0, board);
  const shade = add(new THREE.ConeGeometry(0.09, 0.13, 14, 1, true), M.orange || mat(0xc46835, { side: THREE.DoubleSide }), -0.26, 0.98, 0.26, 0.9, 0, 0.3, board);
  const bulb = add(new THREE.SphereGeometry(0.03, 10, 8), M.light || mat(0xfff1d0, { emissive: 0xfff1d0 }), -0.26, 0.95, 0.29, 0, 0, 0, board); void shade; void bulb;
  // stool in front, where the architect sits
  add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 18), wood, 0, 0.66, 0.62); add(new THREE.CylinderGeometry(0.03, 0.04, 0.64, 8), dark, 0, 0.32, 0.62);
  add(new THREE.TorusGeometry(0.15, 0.012, 4, 16), dark, 0, 0.28, 0.62, Math.PI / 2); add(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 16), dark, 0, 0.015, 0.62);
  colBox(DT[0], DT[1], 1.5, 1.7); blobAt(DT[0], DT[1], 1.8, 2.0);
  return { root, table: tg, drawing, apply, path, dur: RH_DUR, setLang: () => {} };
}
