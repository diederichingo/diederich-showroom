// v0.7.9 house-process hall: the Roundhouse project assembles itself on the floor.
// Members and sizes are read from assets/roundhouse/data/geometry.json (the viewer's model,
// copied read-only — this file never writes those sources). Animation follows the viewer's
// staggered, eased assembly (embed.js applyBuild), with hall-only measuring and marking at
// the start, and the roof last so the inside stays visible. Anonymous: "Projeto casa redonda".
// Parts that move on their own stay instanced or unmerged; static groups are merged per material.
import * as THREE from 'three';
const G = {
  R: 5000, plinth: { w: 400, h: 400 }, head: 2655,
  posts: [[-5000, -6000, 2127], [5000, -6000, 2127], [-5000, 6000, 3601], [5000, 6000, 3601], [0, -5000, 2250], [5000, 0, 2864], [0, 5000, 3478], [-5000, 0, 2864], [0, 0, 3044]],
  ext: [[9000, -6000, 2127], [9000, 0, 2864], [9000, 6000, 3601]],
  util: [[5970, -2600, 2330], [8970, -2600, 2330], [8970, -600, 2330], [5970, -600, 2330]],
  braces: [
    [-5000,-6000,'NS',1],[-5000,-6000,'EW',-1],[-5000,-6000,'EW',1],
    [5000,-6000,'NS',1],[5000,-6000,'EW',-1],[5000,-6000,'EW',1],
    [-5000,6000,'NS',-1],[-5000,6000,'EW',-1],[-5000,6000,'EW',1],
    [5000,6000,'NS',-1],[5000,6000,'EW',-1],[5000,6000,'EW',1],
    [0,-5000,'NS',-1],[0,-5000,'NS',1],
    [5000,0,'NS',-1],[5000,0,'NS',1],[5000,0,'EW',-1],[5000,0,'EW',1],
    [0,5000,'NS',-1],[0,5000,'NS',1],
    [-5000,0,'NS',-1],[-5000,0,'NS',1],[-5000,0,'EW',-1],[-5000,0,'EW',1],
    [9000,-6000,'NS',1],[9000,0,'NS',-1],[9000,0,'NS',1],[9000,6000,'NS',-1]
  ],
  beamXs: [-5000, 0, 5000, 9000], purlinYs: [-6125, -4500, -3000, -1500, 0, 1500, 3000, 4500, 6125],
  roof: { x0: -6000, x1: 10500, y0: -6200, y1: 6200 }, tan: 0.1227845609029046,
};
// v0.9.4 draft: the whole roof frame (beams, purlins, roof, posts, braces) stands RAISE mm higher than before, so the roof
// underside clears the door on the low (south) side. The round wall and its head plate now follow the sloping roof all the
// way round and meet the roof underside (they used to stop at a flat 2655 mm: a gap on the high side, a wall poking into the roof on the low side).
const RAISE = 800;
const soffitAt = (y) => 2127.215 + RAISE + (y + 6000) * G.tan;
const ROOF_UNDER = 415;                                  // soffit -> underside of the roof deck (purlin 200 + beam 240 - overlap)
const wallTopAt = (hy) => soffitAt(hy) + ROOF_UNDER;    // top of the wall and of the head plate at northing hy
const postTopMm = (hy, util) => soffitAt(hy) + (util ? ROOF_UNDER + 5 : 200);   // posts run up into the beam (utility posts: up to the roof underside)
const DOOR_A = -Math.PI / 2, DOOR_HALF = (1900 / 2) / 5000;
const DOOR_TOP = 2890;                                   // door box 400 + 2490
// Shell pieces as plain non-indexed geometry (positions + normals), house frame: x = r cos a, z = -r sin a (same as H()).
function shellGeoms(S, Y0, segs) {
  const mm = (v) => (v / 1000) * S, ph = mm(G.plinth.h), b0 = Y0 + ph;
  const hyOf = (r, a) => (r * Math.sin(a) / S) * 1000;
  const topY = (r, a) => Y0 + mm(wallTopAt(hyOf(r, a)));
  const geo = (P, N) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.computeBoundingSphere(); return g; };
  const tri = (P, N, a, b, c, nn) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const flip = (cx * nn[0][0] + cy * nn[0][1] + cz * nn[0][2]) < 0; const t = flip ? [a, c, b] : [a, b, c], tn = flip ? [nn[0], nn[2], nn[1]] : nn;
    t.forEach((q, i) => { P.push(q[0], q[1], q[2]); N.push(tn[i][0], tn[i][1], tn[i][2]); });
  };
  // radial surface at radius r between angles a0..a1, from yb(a) to yt(a); normal sign = +1 outward, -1 inward
  const radial = (P, N, r, a0, a1, yb, yt, sgn) => {
    for (let i = 0; i < segs; i++) {
      const A = a0 + (a1 - a0) * (i / segs), B = a0 + (a1 - a0) * ((i + 1) / segs);
      const pa = (a, y) => [r * Math.cos(a), y, -r * Math.sin(a)], na = (a) => [sgn * Math.cos(a), 0, -sgn * Math.sin(a)];
      tri(P, N, pa(A, yb(A)), pa(B, yb(B)), pa(B, yt(B)), [na(A), na(B), na(B)]);
      tri(P, N, pa(A, yb(A)), pa(B, yt(B)), pa(A, yt(A)), [na(A), na(B), na(A)]);
    }
  };
  // flat ring face between rIn and rOut at height y(r, a), normal up (+1) or down (-1)
  const face = (P, N, rIn, rOut, a0, a1, y, sgn) => {
    for (let i = 0; i < segs; i++) {
      const A = a0 + (a1 - a0) * (i / segs), B = a0 + (a1 - a0) * ((i + 1) / segs);
      const p = (r, a) => [r * Math.cos(a), y(r, a), -r * Math.sin(a)], n = [0, sgn, 0];
      tri(P, N, p(rIn, A), p(rOut, A), p(rOut, B), [n, n, n]);
      tri(P, N, p(rIn, A), p(rOut, B), p(rIn, B), [n, n, n]);
    }
  };
  const R = mm(G.R), hw = mm(75), hh = mm(100);
  // wall: open arc (door gap), base at the plinth top (y = 0 here, the mesh sits at b0 and is scaled in y while it rises)
  const W = [], WN = [];
  { const a0 = DOOR_A + DOOR_HALF, a1 = DOOR_A + Math.PI * 2 - DOOR_HALF; radial(W, WN, R, a0, a1, () => 0, (a) => topY(R, a) - b0, 1); }
  // lintel over the door: from the door top up to the roof underside
  const LP = [], LN = [];
  radial(LP, LN, R, DOOR_A - DOOR_HALF, DOOR_A + DOOR_HALF, () => mm(DOOR_TOP - 10), (a) => topY(R, a), 1);
  // head plate following the roof slope, full circle, just under the roof deck
  const HP = [], HN = [];
  { const a0 = 0, a1 = Math.PI * 2, top = (r) => (a) => topY(r, a);
    radial(HP, HN, R + hw, a0, a1, (a) => topY(R + hw, a) - hh, top(R + hw), 1);
    radial(HP, HN, R - hw, a0, a1, (a) => topY(R - hw, a) - hh, top(R - hw), -1);
    face(HP, HN, R - hw, R + hw, a0, a1, (r, a) => topY(r, a), 1);
    face(HP, HN, R - hw, R + hw, a0, a1, (r, a) => topY(r, a) - hh, -1); }
  return { wall: geo(W, WN), lintel: geo(LP, LN), head: geo(HP, HN), b0 };
}
// Foundation rule: every post stands on a stone block that sits on the ground / platform right under it.
// The ground (soil) covers the round wall disc + the extension strip; a post whose block is not fully on that gets its own soil patch.
const PAD = 600;
const onSoil = (hx, hy) => Math.hypot(Math.abs(hx) + PAD / 2, Math.abs(hy) + PAD / 2) < G.R + 600 || (hx - PAD / 2 >= 4400 && hx + PAD / 2 <= 10000 && Math.abs(hy) + PAD / 2 <= 6700);
// v0.9.3 draft: knee braces. H() mirrors northing into world z, but the old Euler tilt used the unmirrored
// `side`, so every N–S brace leaned the wrong way: its high end sat at the post and its low end stuck out
// (pointing down and outward). Now the brace's long axis is aligned with the direction from the foot on the
// post (below the soffit) up to the head out along the beam / roof edge, so every brace runs up from its post.
const BRACE_UP = new THREE.Vector3(0, 1, 0);
function braceQuaternion(ux, uz) {
  return new THREE.Quaternion().setFromUnitVectors(BRACE_UP, new THREE.Vector3(ux, 1, uz).normalize());
}
const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const seg = (T, a, b) => clamp((T - a) / ((b - a) || 1e-6));
// Default silent timings (seconds). setTiming() rewrites these when voice is on.
export const STEP_T = [0.6, 8.2, 15.4, 23.0, 31.8, 40.2];
export const RH_DUR = 50.2;
export const SILENT_LEN = [7.6, 7.2, 7.6, 8.8, 8.4, 8.6];
export const VOICE_BEAT = 0.9;

// ---- the drawing on the drafting table: plan + east elevation, architect style ----
export function drawRoundhouseSheet(c, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.fillStyle = '#f7f1e4'; x.fillRect(0, 0, W, H);
  // faint graph
  x.save();
  x.strokeStyle = 'rgba(80, 70, 50, 0.11)'; x.lineWidth = 1;
  const grid = Math.round(W / 56);
  for (let i = 0; i <= W; i += grid) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += grid) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.restore();
  // sheet border
  x.strokeStyle = '#2a3344'; x.lineWidth = Math.max(3, W / 400);
  x.strokeRect(W * 0.018, H * 0.022, W * 0.964, H * 0.956);
  x.lineWidth = 1;
  x.strokeRect(W * 0.024, H * 0.030, W * 0.952, H * 0.940);

  const ink = '#1c2433', faint = '#7a8494', rust = '#b35a2a';
  const pt = L === 'pt';
  const title = pt ? 'Projeto casa redonda' : 'Roundhouse project';
  const planL = pt ? 'PLANTA' : 'PLAN';
  const elevL = pt ? 'ALÇADO NASCENTE' : 'EAST ELEVATION';
  const note = pt ? 'Toque para entrar na casa em 3D' : 'Tap to walk into the house in 3D';
  const sub = pt ? 'Um projeto em curso · modelo de apresentação' : 'A project in progress · a model for presentation';

  // ---- plan (left) ----
  const s = (H * 0.58) / 12400, cx = W * 0.28, cy = H * 0.46;
  const P = (hx, hy) => [cx + hx * s, cy - hy * s];
  // roof rectangle (dashed)
  x.setLineDash([10, 7]); x.strokeStyle = faint; x.lineWidth = 2;
  const [ax, ay] = P(G.roof.x0, G.roof.y1), [bx, by] = P(G.roof.x1, G.roof.y0);
  x.strokeRect(ax, ay, bx - ax, by - ay);
  G.beamXs.forEach((bxm) => { const [p, q] = P(bxm, G.roof.y1), [, r] = P(bxm, G.roof.y0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke(); });
  x.setLineDash([]);
  // plinth ring
  x.strokeStyle = '#8a8373'; x.lineWidth = Math.max(6, G.plinth.w * s * 0.9);
  x.beginPath(); x.arc(cx, cy, G.R * s, 0, Math.PI * 2); x.stroke();
  // wall circle
  x.strokeStyle = ink; x.lineWidth = Math.max(2.5, W / 700);
  x.beginPath(); x.arc(cx, cy, G.R * s, 0, Math.PI * 2); x.stroke();
  // posts
  x.fillStyle = ink;
  const pw = Math.max(7, W * 0.0045);
  [...G.posts, ...G.ext].forEach(([hx, hy]) => { const [p, q] = P(hx, hy); x.fillRect(p - pw / 2, q - pw / 2, pw, pw); });
  // radius
  x.strokeStyle = rust; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + G.R * s, cy); x.stroke();
  x.fillStyle = rust; x.beginPath(); x.arc(cx, cy, 4, 0, Math.PI * 2); x.fill();
  x.font = `600 ${Math.round(H * 0.028)}px Inter, system-ui, sans-serif`;
  x.fillStyle = ink; x.textAlign = 'left';
  x.fillText(pt ? 'Parede redonda' : 'Round wall', cx + G.R * s * 0.22, cy - H * 0.035);
  // north
  x.strokeStyle = ink; x.lineWidth = 2;
  const nx = W * 0.08, ny = H * 0.14;
  x.beginPath(); x.moveTo(nx, ny + H * 0.05); x.lineTo(nx, ny); x.stroke();
  x.beginPath(); x.moveTo(nx - 6, ny + 10); x.lineTo(nx, ny); x.lineTo(nx + 6, ny + 10); x.stroke();
  x.font = `700 ${Math.round(H * 0.028)}px Inter, system-ui, sans-serif`; x.textAlign = 'center'; x.fillText('N', nx, ny - 8);
  x.textAlign = 'left';
  x.font = `700 ${Math.round(H * 0.032)}px Inter, system-ui, sans-serif`;
  x.fillStyle = ink; x.fillText(planL, W * 0.05, H * 0.09);

  // ---- east elevation (right) ----
  const e0 = W * 0.58, gy = H * 0.62, es = (W * 0.36) / 12400;
  const E = (hy, z) => [e0 + (hy + 6200) * es, gy - z * es];
  x.font = `700 ${Math.round(H * 0.032)}px Inter, system-ui, sans-serif`;
  x.fillText(elevL, e0, H * 0.09);
  // ground line
  x.strokeStyle = ink; x.lineWidth = 2;
  x.beginPath(); x.moveTo(e0 - 16, gy); x.lineTo(e0 + 12400 * es + 16, gy); x.stroke();
  // plinth
  x.fillStyle = '#c9c0ad';
  { const [p, q] = E(-G.R, G.plinth.h), [r] = E(G.R, 0); x.fillRect(p, q, r - p, G.plinth.h * es); x.strokeStyle = ink; x.lineWidth = 1.5; x.strokeRect(p, q, r - p, G.plinth.h * es); }
  // cob wall
  x.fillStyle = 'rgba(210, 186, 150, 0.85)';
  { const [p, q] = E(-G.R, wallTopAt(-G.R)), [r, q2] = E(G.R, wallTopAt(G.R)), [, t] = E(G.R, G.plinth.h);   // v0.9.4 draft: the wall follows the roof slope
    x.beginPath(); x.moveTo(p, t); x.lineTo(p, q); x.lineTo(r, q2); x.lineTo(r, t); x.closePath(); x.fill(); x.strokeStyle = ink; x.stroke(); }
  // door hint (south is left on this elevation? east elevation looks west: -y is left = south)
  x.fillStyle = '#6b4426';
  { const [p, q] = E(-950, 2100), [r, t] = E(950, G.plinth.h); x.fillRect(p, q, r - p, t - q); }
  // posts
  x.strokeStyle = ink; x.lineWidth = 3;
  [-6000, -5000, 0, 5000, 6000].forEach((hy) => {
    const [p, q] = E(hy, soffitAt(hy)), [, r] = E(hy, 0);
    x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke();
  });
  // 7° roof
  x.strokeStyle = ink; x.lineWidth = 4;
  x.beginPath();
  { const [p, q] = E(-6200, soffitAt(-6200) + 300), [r, t] = E(6200, soffitAt(6200) + 300); x.moveTo(p, q); x.lineTo(r, t); }
  x.stroke();
  x.fillStyle = 'rgba(70, 130, 80, 0.35)';
  x.beginPath();
  { const [p, q] = E(-6200, soffitAt(-6200) + 300), [r, t] = E(6200, soffitAt(6200) + 300); const thick = 18; x.moveTo(p, q); x.lineTo(r, t); x.lineTo(r, t - thick); x.lineTo(p, q - thick); }
  x.closePath(); x.fill();
  x.fillStyle = ink; x.font = `600 ${Math.round(H * 0.026)}px Inter, system-ui, sans-serif`;
  x.fillText('7°', E(200, soffitAt(200) + 500)[0], E(200, soffitAt(200) + 500)[1] - 12);

  // ---- title block ----
  const tbx = W * 0.58, tby = H * 0.72, tbw = W * 0.38, tbh = H * 0.22;
  x.fillStyle = 'rgba(247, 241, 228, 0.92)'; x.fillRect(tbx, tby, tbw, tbh);
  x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(tbx, tby, tbw, tbh);
  x.beginPath(); x.moveTo(tbx, tby + tbh * 0.38); x.lineTo(tbx + tbw, tby + tbh * 0.38); x.stroke();
  x.fillStyle = rust; x.font = `600 ${Math.round(H * 0.022)}px Inter, system-ui, sans-serif`;
  x.textAlign = 'left'; x.fillText(sub.toUpperCase(), tbx + 14, tby + H * 0.045);
  x.fillStyle = ink; x.font = `700 ${Math.round(H * 0.048)}px Georgia, serif`;
  x.fillText(title, tbx + 14, tby + H * 0.11);
  x.font = `500 ${Math.round(H * 0.024)}px Inter, system-ui, sans-serif`;
  x.fillText(note, tbx + 14, tby + H * 0.17);
}

export function createRoundhouseHall(W, o) {
  const { scene, M, pick, tex, langDraw, colBox, blobAt } = o;
  const C = o.center, S = o.scale, root = new THREE.Group(); root.position.set(C[0], 0, C[1]); root.rotation.y = Math.PI / 2; root.userData.noBatch = true; scene.add(root);
  const mm = (v) => (v / 1000) * S, Y0 = 0.12;
  const H = (hx, hy) => [mm(hx), mm(-hy)];
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const fade = (m) => { m.transparent = true; m.depthWrite = true; return m; };
  const v3 = new THREE.Vector3(), n3 = new THREE.Matrix3();
  function merge(meshes, material) {
    const parts = []; let n = 0;
    for (const mesh of meshes) {
      mesh.updateMatrix();
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push({ g, m: mesh.matrix.clone() }); n += g.attributes.position.count;
    }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let k = 0;
    for (const p of parts) {
      n3.getNormalMatrix(p.m);
      const pa = p.g.attributes.position, na = p.g.attributes.normal;
      for (let i = 0; i < pa.count; i++) {
        v3.fromBufferAttribute(pa, i).applyMatrix4(p.m); P[k * 3] = v3.x; P[k * 3 + 1] = v3.y; P[k * 3 + 2] = v3.z;
        v3.fromBufferAttribute(na, i).applyMatrix3(n3).normalize(); N[k * 3] = v3.x; N[k * 3 + 1] = v3.y; N[k * 3 + 2] = v3.z; k++;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }

  const R = mm(G.R), pitch = Math.atan(G.tan);
  // v0.8.5 (AP-16): the model now stands on a raised open platform (higher than the old table look); the centre starts empty
  const PLAT = o.platform || 0;
  if (PLAT > 0) {
    root.position.y = PLAT;
    const pw = mm(13400) + 0.3, pd = mm(17600) + 0.3, pc = [C[0], C[1] - mm(2250)];
    const slab = new THREE.Mesh(new THREE.BoxGeometry(pw, PLAT - 0.03, pd), M.charInt || mat(0x30343a)); slab.position.set(pc[0], (PLAT - 0.03) / 2, pc[1]); scene.add(slab);
    const top = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.06, 0.03, pd + 0.06), M.oakTop || mat(0xb08a5a)); top.position.set(pc[0], PLAT - 0.015, pc[1]); scene.add(top);
    if (M.led) { const led = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.1, 0.012, pd - 0.1), M.led); led.position.set(pc[0], 0.05, pc[1]); scene.add(led); }
    [slab, top].forEach((m) => { m.userData.noBatch = false; });
  }
  const site = new THREE.Group(); root.add(site);
  // soil under the model: round bed + extension strip + a patch under every post that would otherwise stand outside both (one merged mesh = one draw call)
  { const soilMat = M.soil || mat(0x5a4330), bits = [];
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(R + mm(600), R + mm(600), Y0, 48), soilMat); pad.position.y = Y0 / 2; bits.push(pad);
    const extPad = new THREE.Mesh(new THREE.BoxGeometry(mm(5600), Y0, mm(13400)), soilMat); extPad.position.set(mm(7200), Y0 / 2, 0); bits.push(extPad);
    // v0.9.4 draft: a corner post outside both soil areas used to have its block floating Y0 above the platform. It gets its own soil patch.
    [...G.posts, ...G.ext, ...G.util].filter(([hx, hy]) => !onSoil(hx, hy)).forEach(([hx, hy]) => { const [lx, lz] = H(hx, hy); const patch = new THREE.Mesh(new THREE.CylinderGeometry(mm(750), mm(750), Y0, 24), soilMat); patch.position.set(lx, Y0 / 2, lz); bits.push(patch); });
    site.add(merge(bits, soilMat)); }

  // 1. tape + pegs
  const gMeasure = new THREE.Group(); root.add(gMeasure);
  const tapeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 14), mat(0xd9a521)); tapeCase.position.set(-R - 0.1, Y0 + 0.03, 0); gMeasure.add(tapeCase);
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.025), mat(0xf0c419, { side: THREE.DoubleSide, transparent: true })); ribbon.rotation.x = -Math.PI / 2; gMeasure.add(ribbon);
  const pegN = 12, pegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.16, 0.025), mat(0xc8a06a), pegN + 1); gMeasure.add(pegs);
  const pegPos = [...Array(pegN)].map((_, i) => { const a = (i / pegN) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; }); pegPos.push([0, 0]);
  const string = new THREE.Mesh(new THREE.BoxGeometry(1, 0.006, 0.006), mat(0xffffff, { emissive: 0x444444, transparent: true })); gMeasure.add(string);

  // 2. lime circle
  const gMark = new THREE.Group(); root.add(gMark);
  const ringM = mat(0xf4f1e8, { emissive: 0x333333, transparent: true }); let ring = null, ringQ = -1;
  const ringTo = (p) => { const qn = Math.round(p * 96); if (qn === ringQ) return; ringQ = qn; p = qn / 96; if (ring) { gMark.remove(ring); ring.geometry.dispose(); ring = null; } if (p <= 0) return; ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 96, 1, 0, Math.PI * 2 * p), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = Y0 + 0.004; gMark.add(ring); };

  // 3. foundation
  const gFound = new THREE.Group(); root.add(gFound);
  const stoneM = mat(0xb9ad98);
  const rOut = R + mm(G.plinth.w / 2), rIn = R - mm(G.plinth.w / 2), ph = mm(G.plinth.h);
  const plinthBits = [];
  plinthBits.push(new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, ph, 64, 1, true), stoneM));
  plinthBits.push(new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, ph, 64, 1, true), stoneM));
  { const top = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 64), stoneM); top.rotation.x = -Math.PI / 2; top.position.y = ph / 2; plinthBits.push(top);
    const bot = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 64), stoneM); bot.rotation.x = Math.PI / 2; bot.position.y = -ph / 2; plinthBits.push(bot); }
  const plinth = merge(plinthBits, stoneM); plinth.userData.y0 = Y0 + ph / 2; plinth.position.y = plinth.userData.y0; gFound.add(plinth);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(rIn - 0.01, 48), mat(0x6b5340, { transparent: true })); floor.rotation.x = -Math.PI / 2; floor.position.y = Y0 + 0.008; gFound.add(floor);
  const allPosts = [...G.posts, ...G.ext, ...G.util];
  // v0.9.4 draft: the block runs from the platform / ground level (y 0) up to 250 mm above the soil, so it can never float
  const padH = Y0 + mm(250);
  const padBits = allPosts.map(([hx, hy]) => { const [lx, lz] = H(hx, hy); const m = new THREE.Mesh(new THREE.BoxGeometry(mm(PAD), padH, mm(PAD)), stoneM); m.position.set(lx, padH / 2, lz); return m; });
  const pads = merge(padBits, stoneM); pads.userData.y0 = 0; gFound.add(pads);

  // 4. posts (instanced, grow one by one) + sole plate
  const gFrame = new THREE.Group(); root.add(gFrame);
  const woodM = mat(0x9a6a3c), woodPost = mat(0x8b5a32), woodBrace = mat(0xb07840);
  const pw = mm(200);
  const nMain = G.posts.length + G.ext.length;
  const postH = allPosts.map(([, hy], i) => mm(postTopMm(hy, i >= nMain)));   // v0.9.4 draft: every post runs up to its beam (or the roof underside), whatever the roof height
  const postXZ = allPosts.map(([hx, hy]) => H(hx, hy));
  const postsMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(pw, 1, pw), woodPost, allPosts.length);
  postsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gFrame.add(postsMesh);
  const m4 = new THREE.Matrix4(), qid = new THREE.Quaternion(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  const setInst = (im, i, x, y, z, sx, sy, sz) => { m4.compose(vp.set(x, y, z), qid.identity(), vs.set(sx, sy, sz)); im.setMatrixAt(i, m4); };

  // sole plate (merged ring, rises with the posts)
  const plateBits = [];
  const soleH = mm(150);
  { const sole = new THREE.Mesh(new THREE.CylinderGeometry(R + mm(75), R + mm(75), soleH, 48, 1, true), woodM); sole.position.y = Y0 + ph + soleH / 2; plateBits.push(sole);
    const soleIn = new THREE.Mesh(new THREE.CylinderGeometry(R - mm(75), R - mm(75), soleH, 48, 1, true), woodM); soleIn.position.y = Y0 + ph + soleH / 2; plateBits.push(soleIn);
    const soleTop = new THREE.Mesh(new THREE.RingGeometry(R - mm(75), R + mm(75), 48), woodM); soleTop.rotation.x = -Math.PI / 2; soleTop.position.y = Y0 + ph + soleH; plateBits.push(soleTop); }
  const solePlate = merge(plateBits, woodM); solePlate.userData.y0 = 0; gFrame.add(solePlate);

  // braces instanced
  const braceLen = mm(1400), braceSec = mm(100);
  const bracePose = G.braces.map(([hx, hy, dir, side]) => {
    const [lx, lz] = H(hx, hy); const top = soffitAt(hy);
    const alongX = dir === 'EW' ? side : 0, alongY = dir === 'NS' ? side : 0;
    const [dx, dz] = H(alongX, alongY);
    const lenH = Math.hypot(dx, dz) || 1;
    const ux = dx / lenH, uz = dz / lenH;
    const midH = braceLen / Math.SQRT2 / 2;
    return { x: lx + ux * midH, y: Y0 + mm(top) - midH, z: lz + uz * midH, q: braceQuaternion(ux, uz) };
  });
  const bracesMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(braceSec, braceLen, braceSec), woodBrace, bracePose.length);
  bracesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gFrame.add(bracesMesh);

  // 5. ring beam (head plate) — after posts, before rafters
  const gRing = new THREE.Group(); root.add(gRing);
  const shell = shellGeoms(S, Y0, 64);   // v0.9.4 draft: sloped head plate + wall + door lintel, all following the roof
  const ringBeam = new THREE.Mesh(shell.head, woodM); ringBeam.userData.y0 = 0; gRing.add(ringBeam);

  // 6. rafters = the four 7° beams + purlins (real members), swing / drop in
  const gRafters = new THREE.Group(); root.add(gRafters);
  const beams = G.beamXs.map((bx) => {
    const span = mm(G.roof.y1 - G.roof.y0), len = span / Math.cos(pitch);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(mm(200), mm(240), len), woodM);
    const [lx] = H(bx, 0); const mid = soffitAt(0);
    mesh.userData.x0 = lx; mesh.userData.y0 = Y0 + mm(mid) + mm(120); mesh.userData.rx0 = pitch;
    mesh.position.set(lx, mesh.userData.y0, 0); mesh.rotation.x = pitch;
    gRafters.add(mesh); return mesh;
  });
  const woodPur = mat(0x8a6240);
  const purlins = G.purlinYs.map((py) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(mm(G.roof.x1 - G.roof.x0), mm(200), mm(150)), woodPur);
    const [, lz] = H(0, py);
    mesh.userData.x0 = mm((G.roof.x0 + G.roof.x1) / 2);
    mesh.userData.y0 = Y0 + mm(soffitAt(py)) + mm(240 + 100);
    mesh.userData.z0 = lz;
    mesh.position.set(mesh.userData.x0, mesh.userData.y0, lz);
    gRafters.add(mesh); return mesh;
  });

  // 7. walls, windows, door (before the roof)
  const gFinish = new THREE.Group(); root.add(gFinish);
  const cobM = fade(mat(0xe2cfac, { side: THREE.DoubleSide, emissive: 0x4a3620, emissiveIntensity: 0.45 }));
  const wall = new THREE.Mesh(shell.wall, cobM);
  wall.userData.y0 = shell.b0; wall.position.y = wall.userData.y0; gFinish.add(wall);
  // over the door: the wall continues up to the roof (arrives with the door)
  const lintel = new THREE.Mesh(shell.lintel, cobM); lintel.visible = false; gFinish.add(lintel);
  const glassM = fade(mat(0x1d2a38, { emissive: 0x6b4a22, emissiveIntensity: 0.6 }));
  const winA = [-0.9, -0.3, 0.5, 1.9, 2.6, 3.6, 4.4];
  const windows = winA.map((a) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(mm(40), mm(1900), mm(1000)), glassM);
    m.userData.x0 = Math.cos(a) * (R + 0.01);
    m.userData.y0 = Y0 + mm(580 + 950);
    m.userData.z0 = -Math.sin(a) * (R + 0.01);
    m.position.set(m.userData.x0, m.userData.y0, m.userData.z0); m.rotation.y = a;
    gFinish.add(m); return m;
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(mm(40), mm(2490), mm(1900)), fade(mat(0x6b4426)));
  const da = -Math.PI / 2;
  door.userData.x0 = Math.cos(da) * (R + 0.02); door.userData.y0 = Y0 + mm(400 + 1245); door.userData.z0 = -Math.sin(da) * (R + 0.02);
  door.position.set(door.userData.x0, door.userData.y0, door.userData.z0); door.rotation.y = da; gFinish.add(door);

  // 8. roof LAST — slides on so the inside is seen first
  const gRoof = new THREE.Group(); root.add(gRoof);
  const roofM = fade(mat(0x4a8a52, { roughness: 0.55 }));
  const roofUnder = mat(0x6b5340);
  const rw = mm(G.roof.x1 - G.roof.x0), rd = mm(G.roof.y1 - G.roof.y0) / Math.cos(pitch);
  const roofY = Y0 + mm(soffitAt(0)) + mm(240 + 200 + 90);
  const roofX = mm((G.roof.x0 + G.roof.x1) / 2);
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(rw, mm(180), rd), roofM);
  roofTop.rotation.x = pitch; roofTop.userData.x0 = roofX; roofTop.userData.y0 = roofY; roofTop.position.set(roofX, roofY, 0); gRoof.add(roofTop);
  const roofSoft = new THREE.Mesh(new THREE.BoxGeometry(rw - mm(200), mm(20), rd - mm(200)), roofUnder);
  roofSoft.rotation.x = pitch; roofSoft.userData.x0 = roofX; roofSoft.userData.y0 = roofY - mm(100); roofSoft.position.set(roofX, roofSoft.userData.y0, 0); gRoof.add(roofSoft);

  colBox(C[0], C[1] - mm(2250), mm(13400), mm(17600));
  blobAt(C[0], C[1] - mm(2250), mm(15000), mm(19000));

  const timing = { dur: RH_DUR };
  const stagger = (ps, i, n, spread = 0.55) => easeOut(clamp(ps * (1 + spread) - (n <= 1 ? 0 : (i / (n - 1)) * spread)));
  const win = (T, a, b) => seg(T, a, b);

  function apply(T) {
    const s = STEP_T, D = timing.dur;
    const t1 = s[0], t2 = s[1], t3 = s[2], t4 = s[3], t5 = s[4], t6 = s[5];
    const tapeP = sm(win(T, t1, t2 - 0.8));
    const siteClear = sm(win(T, t3 - 0.4, t3 + 1.2));
    // 1 measuring: tape unrolls, pegs drop one by one
    ribbon.visible = tapeP > 0 && siteClear < 1; ribbon.scale.x = Math.max(0.001, 2 * R * tapeP); ribbon.position.set(-R + R * tapeP, Y0 + 0.006, 0);
    if (ribbon.material) ribbon.material.opacity = 1 - siteClear;
    tapeCase.visible = ribbon.visible; if (tapeCase.material) { tapeCase.material.transparent = true; tapeCase.material.opacity = 1 - siteClear; }
    for (let i = 0; i <= pegN; i++) {
      const k = stagger(win(T, t1 + 1.0, t2 + 0.4), i, pegN + 1, 0.7) * (1 - siteClear);
      setInst(pegs, i, pegPos[i][0], Y0 + 0.08 * Math.max(0.001, k), pegPos[i][1], 1, Math.max(0.001, k), 1);
    }
    pegs.instanceMatrix.needsUpdate = true; pegs.visible = T > t1 + 0.8 && siteClear < 1;
    // 2 circle draws itself
    const mk = sm(win(T, t2 - 0.6, t3 - 0.3));
    ringTo(mk * (1 - siteClear * 0) > 0 ? mk : 0); if (ring) { ring.visible = siteClear < 1; ringM.opacity = 1 - siteClear; }
    const sw = mk > 0 && mk < 1 ? mk : (T > t1 + 2 && T < t2 ? 0.02 : -1);
    string.visible = sw >= 0 && siteClear < 1;
    if (sw >= 0) { const a = sw * Math.PI * 2; string.scale.x = R; string.position.set(Math.cos(a) * R / 2, Y0 + 0.05, -Math.sin(a) * R / 2); string.rotation.y = a; }
    if (string.material) string.material.opacity = 1 - siteClear;
    // 3 foundation rises
    const fd = sm(win(T, t3 - 0.8, t4 - 1.0));
    gFound.visible = fd > 0.01;
    const fdE = easeOut(fd);
    plinth.scale.y = Math.max(0.001, fdE); plinth.position.y = Y0 + (ph / 2) * fdE;
    pads.scale.y = Math.max(0.001, fdE);
    floor.visible = fd > 0.2; floor.material.opacity = clamp((fd - 0.2) / 0.6);
    // 4 posts grow one by one, sole plate, braces
    const postP = win(T, t4 - 1.0, t4 + (t5 - t4) * 0.62);
    postsMesh.visible = postP > 0.01;
    const dropPost = mm(1600);
    for (let i = 0; i < allPosts.length; i++) {
      const k = stagger(postP, i, allPosts.length, 0.65);
      const h = postH[i], [lx, lz] = postXZ[i];
      // v0.9.4 draft: the post box is 1 unit tall, so its y scale must be the real height h times the growth k. Before it was only k, so every
      // post was 1.0 tall whatever its height: the short posts sank below their blocks, the tall ones hung in the air above them.
      const sy = Math.max(0.001, h * k);
      setInst(postsMesh, i, lx, Y0 + sy / 2 + (1 - k) * 0.02, lz, 1, sy, 1);
    }
    postsMesh.instanceMatrix.needsUpdate = true;
    const soleP = sm(win(T, t4 - 0.4, t4 + 1.6));
    solePlate.visible = soleP > 0.02; solePlate.position.y = (1 - easeOut(soleP)) * -0.25; solePlate.scale.y = Math.max(0.001, easeOut(soleP));
    const brP = win(T, t4 + (t5 - t4) * 0.88, t6 - (t6 - t5) * 0.40);
    bracesMesh.visible = brP > 0.02;
    for (let i = 0; i < bracePose.length; i++) {
      const k = stagger(brP, i, bracePose.length, 0.45);
      const b = bracePose[i];
      m4.compose(vp.set(b.x, b.y + (1 - k) * mm(900), b.z), b.q, vs.set(1, 1, 1));
      bracesMesh.setMatrixAt(i, m4);
    }
    bracesMesh.instanceMatrix.needsUpdate = true;
    // 5 ring beam drops in
    const rbP = sm(win(T, t4 + (t5 - t4) * 0.40, t5 + 0.3));
    gRing.visible = rbP > 0.02; ringBeam.position.y = (1 - easeOut(rbP)) * mm(1400);
    // 6 rafters: beams swing down onto the posts, purlins drop / slide to the centre
    const bmP = win(T, t4 + (t5 - t4) * 0.82, t6 - (t6 - t5) * 0.50);
    gRafters.visible = bmP > 0.02;
    beams.forEach((m, i) => {
      const k = stagger(bmP, i, beams.length, 0.4);
      m.visible = k > 0.02;
      m.rotation.x = m.userData.rx0 + (1 - easeOut(k)) * 0.22;
      m.position.y = m.userData.y0 + (1 - easeOut(k)) * mm(700);
    });
    const puP = win(T, t4 + (t5 - t4) * 0.90, t6 - (t6 - t5) * 0.28);
    purlins.forEach((m, i) => {
      const k = stagger(puP, i, purlins.length, 0.5);
      m.visible = k > 0.02;
      const mid = (purlins.length - 1) / 2;
      const toward = (i - mid) * mm(900) * (1 - easeOut(k));
      m.position.set(m.userData.x0 + (1 - easeOut(k)) * mm(2200), m.userData.y0 + (1 - easeOut(k)) * mm(900), m.userData.z0 + toward);
    });
    // 7 walls rise, then windows and door
    const wP = sm(win(T, t5 - 0.5, t6 - 0.6));
    gFinish.visible = wP > 0.02;
    wall.scale.y = Math.max(0.001, easeOut(wP));
    wall.position.y = Y0 + ph;
    cobM.opacity = Math.max(0.15, easeOut(wP)); cobM.transparent = wP < 1;
    const opP = win(T, t5 + 0.7, t6 + 0.2);
    windows.forEach((m, i) => {
      const k = stagger(opP, i, windows.length, 0.45);
      m.visible = k > 0.02; m.position.y = m.userData.y0 + (1 - easeOut(k)) * mm(600);
      m.material.opacity = k; m.material.transparent = k < 1;
    });
    const dP = sm(win(T, t5 + 1.2, t6 + 0.3));
    door.visible = dP > 0.02; door.position.y = door.userData.y0 + (1 - easeOut(dP)) * mm(800);
    door.material.opacity = dP; door.material.transparent = dP < 1;
    lintel.visible = dP > 0.02; lintel.position.y = (1 - easeOut(dP)) * mm(800);
    // 8 roof slides on LAST
    const rf = sm(win(T, t6 - 0.3, D - 1.4));
    gRoof.visible = rf > 0.02;
    const slide = (1 - easeOut(rf)) * mm(9000);
    roofTop.position.set(roofTop.userData.x0 + slide, roofTop.userData.y0 + (1 - easeOut(rf)) * mm(500), 0);
    roofSoft.position.set(roofSoft.userData.x0 + slide, roofSoft.userData.y0 + (1 - easeOut(rf)) * mm(500), 0);
    roofM.opacity = Math.max(0.2, rf); roofM.transparent = rf < 1;
  }

  const lookC = new THREE.Vector3(C[0], 0, C[1] - mm(2250));
  // v0.9.5 draft: the build is watched from the SIDE. The house is long along the hall's north-south line (round part + open covered
  // extension) and its door and the low edge of the roof face the east walkway, so the camera stands south-east / east of it and
  // swings round from south-south-east to east-south-east. It is also higher (about 3.4 m, above the roof edge) so the green roof
  // deck shows from above instead of a dark sloping edge, and looks down at the house. v0.9.4 stood due south, at eye height,
  // so the roof was edge-on and the finished house read as a front view with the roof missing.
  // The camera stays inside the hall: east glass x -9 (we keep x <= -10), west wall x -21, drawing table at (-12.7, -13.0).
  // On a phone the story multiplies the fov by 1.8 (cap 100), hence 55 -> 99.
  function path(T) {
    const D = timing.dur, u = sm(seg(T, 0.25, Math.max(1, D - 1.8)));
    const portrait = (typeof innerWidth !== 'undefined' && innerWidth < 700);
    const az = 0.32 + 0.48 * u;                                    // angle from due south towards east: about 18 deg .. 46 deg (SSE -> SE)
    const r0 = portrait ? 7.4 : 7.4, xMax = -9.95;
    const r = Math.min(r0, (xMax - lookC.x) / Math.max(0.2, Math.sin(az)));
    const h = 3.5 - 0.3 * u;                                       // high enough to see onto the roof; a little lower at the end
    const lookY = portrait ? 1.1 : 0.95;
    const fov = portrait ? 55 : 58;                                // wide landscape screens (phone sideways, desktop) need the wider lens to keep the platform in frame
    return { pos: new THREE.Vector3(lookC.x + Math.sin(az) * r, h, lookC.z + Math.cos(az) * r), look: new THREE.Vector3(lookC.x, lookY, lookC.z), fov };
  }

  function setTiming({ voice, lang, caps } = {}) {
    const list = caps || this.caps || [];
    let t = 0.6;
    list.forEach((c, i) => {
      const spoken = voice && c.audioSec && c.audioSec[lang || 'en'];
      const base = SILENT_LEN[i] || 7.6;
      const len = spoken ? Math.max(base * 0.9, spoken + VOICE_BEAT) : base;
      c.t = t; STEP_T[i] = t; t += len;
    });
    timing.dur = t + 1.4;
    this.dur = timing.dur;
    return timing.dur;
  }

  // drafting table: board faces the walkway (east), tilted toward a standing visitor
  const DT = o.table, tg = new THREE.Group(); tg.position.set(DT[0], 0, DT[1]); tg.rotation.y = DT[2] || 0; scene.add(tg);
  const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, parent = tg) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); parent.add(me); return me; };
  const steel = M.steel || mat(0x8a8f96, { metalness: 0.6 }), dark = M.charInt || mat(0x222222), wood = M.timberLight || mat(0xc9a377);
  add(new THREE.CylinderGeometry(0.045, 0.06, 0.82, 10), dark, 0, 0.41, -0.15);
  add(new THREE.BoxGeometry(0.9, 0.04, 0.08), dark, 0, 0.02, -0.15); add(new THREE.BoxGeometry(0.08, 0.04, 0.8), dark, 0, 0.02, -0.15);
  add(new THREE.BoxGeometry(0.14, 0.06, 0.12), dark, 0, 0.84, -0.15);
  const tilt = -0.72, board = new THREE.Group(); board.position.set(0, 0.96, -0.08); board.rotation.x = tilt; tg.add(board);   // ~41° toward the visitor
  add(new THREE.BoxGeometry(1.40, 1.00, 0.035), wood, 0, 0, -0.02, 0, 0, 0, board);
  const dc = document.createElement('canvas'); dc.width = 2048; dc.height = 1408; const dtx = tex(dc);
  const sheetMat = new THREE.MeshStandardMaterial({ map: dtx, roughness: 0.78, metalness: 0.02, emissive: 0x3a3226, emissiveIntensity: 0.12, side: THREE.DoubleSide });
  const drawing = add(new THREE.PlaneGeometry(1.28, 0.88), sheetMat, 0, 0.02, 0.0, 0, 0, 0, board);
  pick(drawing, 'roundhouse', 0); drawing.userData.openRh = true;
  langDraw.push((L) => { drawRoundhouseSheet(dc, L); dtx.needsUpdate = true; });
  add(new THREE.BoxGeometry(1.44, 0.035, 0.06), wood, 0, -0.52, 0.02, 0, 0, 0, board);
  add(new THREE.BoxGeometry(1.3, 0.05, 0.012), mat(0xe9e4da), 0, -0.14, 0.03, 0, 0, 0, board);
  [-0.70, 0.70].forEach((sx) => add(new THREE.CylinderGeometry(0.003, 0.003, 0.96, 4), steel, sx, 0, 0.02, 0, 0, 0, board));
  [[-0.3, 0xc46835], [-0.22, 0x2b3a55], [-0.15, 0x3d6b3a]].forEach(([px, col]) => add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 6), mat(col), px, -0.505, 0.06, 0, 0, Math.PI / 2, board));
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 3), mat(0xf2efe6), 0.25, -0.50, 0.06, 0, 0, Math.PI / 2, board);
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), steel, -0.62, 0.62, 0.0, 0, 0, 0.0, board);
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 6), steel, -0.45, 0.9, 0.12, 0.5, 0, -1.0, board);
  add(new THREE.ConeGeometry(0.09, 0.13, 14, 1, true), M.orange || mat(0xc46835, { side: THREE.DoubleSide }), -0.26, 0.98, 0.26, 0.9, 0, 0.3, board);
  add(new THREE.SphereGeometry(0.03, 10, 8), M.light || mat(0xfff1d0, { emissive: 0xfff1d0, emissiveIntensity: 1 }), -0.26, 0.95, 0.29, 0, 0, 0, board);
  const spot = new THREE.SpotLight(0xfff3d6, 1.6, 2.6, 0.7, 0.55, 1);
  spot.position.set(-0.18, 0.72, 0.32); board.add(spot);
  spot.target.position.set(0, 0, 0.02); board.add(spot.target);
  add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 18), wood, 0, 0.66, 0.62); add(new THREE.CylinderGeometry(0.03, 0.04, 0.64, 8), dark, 0, 0.32, 0.62);
  add(new THREE.TorusGeometry(0.15, 0.012, 4, 16), dark, 0, 0.28, 0.62, Math.PI / 2); add(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 16), dark, 0, 0.015, 0.62);
  colBox(DT[0], DT[1], 1.5, 1.7); blobAt(DT[0], DT[1], 1.8, 2.0);

  apply(0);
  const api = { root, table: tg, drawing, apply, path, setTiming, caps: null, setLang: () => {} };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: (v) => { timing.dur = v; } });
  return api;
}

// v0.7.9.1: look-only architectural model on the empty oak table by The idea board
// (tabletop from idea.json: centre -16.3, -6.5, y 0.76). Tap zooms to a label; it does not open the viewer.
export function createRoundhouseMaquette(W, o) {
  const { scene, M, pick, view, marker, blobAt, tickers } = o;
  const TX = -16.3, TZ = -6.5, TY = 0.76;
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const v3 = new THREE.Vector3(), n3 = new THREE.Matrix3();
  function merge(meshes, material) {
    const parts = []; let n = 0;
    for (const mesh of meshes) {
      mesh.updateMatrix();
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
      if (!g.attributes.normal) g.computeVertexNormals();
      parts.push({ g, m: mesh.matrix.clone() }); n += g.attributes.position.count;
    }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let k = 0;
    for (const p of parts) {
      n3.getNormalMatrix(p.m);
      const pa = p.g.attributes.position, na = p.g.attributes.normal;
      for (let i = 0; i < pa.count; i++) {
        v3.fromBufferAttribute(pa, i).applyMatrix4(p.m); P[k * 3] = v3.x; P[k * 3 + 1] = v3.y; P[k * 3 + 2] = v3.z;
        v3.fromBufferAttribute(na, i).applyMatrix3(n3).normalize(); N[k * 3] = v3.x; N[k * 3 + 1] = v3.y; N[k * 3 + 2] = v3.z; k++;
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.computeBoundingSphere();
    return new THREE.Mesh(geo, material);
  }

  const root = new THREE.Group(); root.position.set(TX, TY, TZ); root.userData.noBatch = true; scene.add(root);

  // shallow oak tray on the existing table
  const trayM = M.oakTop || mat(0x8a6239, { roughness: 0.55 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.036, 1.28), trayM); tray.position.y = 0.018; root.add(tray);
  const rimBits = [];
  [[0, 0.028, -0.63, 1.86, 0.02, 0.022], [0, 0.028, 0.63, 1.86, 0.02, 0.022], [-0.92, 0.028, 0, 0.022, 0.02, 1.28], [0.92, 0.028, 0, 0.022, 0.02, 1.28]].forEach(([x, y, z, w, h, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.char || mat(0x3a2a1c)); m.position.set(x, y, z); rimBits.push(m);
  });
  root.add(merge(rimBits, M.char || mat(0x3a2a1c)));

  const spin = new THREE.Group(); spin.position.y = 0.036; root.add(spin);

  const grassM = mat(0x5c8a46, { roughness: 0.95, emissive: 0x1a3314, emissiveIntensity: 0.18 });
  const soilM = mat(0x6a5338, { roughness: 1 });
  const earth = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.94, 0.05, 28), soilM);
  earth.scale.set(0.98, 1, 0.66); earth.position.y = 0.025; spin.add(earth);
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.90, 0.018, 28), grassM);
  grass.scale.set(0.98, 1, 0.66); grass.position.y = 0.052; spin.add(grass);
  // a slightly higher meadow patch under the trees
  const meadow = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.016, 16), mat(0x4e7a3c, { roughness: 1, emissive: 0x14280e, emissiveIntensity: 0.2 }));
  meadow.position.set(-0.42, 0.058, -0.08); meadow.scale.set(1.15, 1, 0.8); spin.add(meadow);

  const pathM = mat(0x9a8060, { roughness: 1 });
  const path = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.01, 0.09), pathM);
  path.position.set(0.38, 0.056, 0.10); path.rotation.y = -0.32; spin.add(path);
  const path2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.01, 0.08), pathM);
  path2.position.set(0.08, 0.056, 0.02); path2.rotation.y = 0.4; spin.add(path2);

  // finished-state house, scaled from the same geometry.json members
  const S = 0.050;
  const mm = (v) => (v / 1000) * S, Y0 = 0.055;
  const H = (hx, hy) => [mm(hx), mm(-hy)];
  const pitch = Math.atan(G.tan);
  const R = mm(G.R);
  const house = new THREE.Group();
  house.position.set(-0.06, 0, 0.02);
  house.rotation.y = Math.PI / 2; // door faces the glass / walkway (+x)
  spin.add(house);

  const stoneM = mat(0xb9ad98, { roughness: 0.9 });
  const ph = mm(G.plinth.h);
  const rOut = R + mm(G.plinth.w / 2), rIn = R - mm(G.plinth.w / 2);
  const plinthBits = [];
  plinthBits.push(new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, ph, 32, 1, true), stoneM));
  plinthBits.push(new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, ph, 32, 1, true), stoneM));
  { const top = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 32), stoneM); top.rotation.x = -Math.PI / 2; top.position.y = ph / 2; plinthBits.push(top);
    const bot = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 32), stoneM); bot.rotation.x = Math.PI / 2; bot.position.y = -ph / 2; plinthBits.push(bot); }
  const plinth = merge(plinthBits, stoneM); plinth.position.y = Y0 + ph / 2; house.add(plinth);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(Math.max(0.01, rIn - 0.002), 24), mat(0x6b5340));
  floor.rotation.x = -Math.PI / 2; floor.position.y = Y0 + 0.002; house.add(floor);
  const allPosts = [...G.posts, ...G.ext, ...G.util];
  const padH = Y0 + mm(250);   // v0.9.4 draft: blocks run from the ground up (same rule as the hall model)
  const padBits = allPosts.map(([hx, hy]) => { const [lx, lz] = H(hx, hy); const m = new THREE.Mesh(new THREE.BoxGeometry(mm(PAD), padH, mm(PAD)), stoneM); m.position.set(lx, padH / 2, lz); return m; });
  house.add(merge(padBits, stoneM));

  const woodM = mat(0x8b5a32, { roughness: 0.8 });
  const woodBits = [];
  const pw = Math.max(mm(200), 0.008);
  const nMain = G.posts.length + G.ext.length;
  allPosts.forEach(([hx, hy], pi) => {
    const [lx, lz] = H(hx, hy); const h = mm(postTopMm(hy, pi >= nMain));
    const m = new THREE.Mesh(new THREE.BoxGeometry(pw, h, pw), woodM); m.position.set(lx, Y0 + h / 2, lz); woodBits.push(m);
  });
  const soleH = mm(150);
  { const sole = new THREE.Mesh(new THREE.CylinderGeometry(R + mm(75), R + mm(75), soleH, 24, 1, true), woodM); sole.position.y = Y0 + ph + soleH / 2; woodBits.push(sole);
    const soleIn = new THREE.Mesh(new THREE.CylinderGeometry(R - mm(75), R - mm(75), soleH, 24, 1, true), woodM); soleIn.position.y = Y0 + ph + soleH / 2; woodBits.push(soleIn);
    const soleTop = new THREE.Mesh(new THREE.RingGeometry(R - mm(75), R + mm(75), 24), woodM); soleTop.rotation.x = -Math.PI / 2; soleTop.position.y = Y0 + ph + soleH; woodBits.push(soleTop); }
  const shell = shellGeoms(S, Y0, 32);   // v0.9.4 draft: head plate follows the roof slope
  woodBits.push(new THREE.Mesh(shell.head, woodM));
  G.beamXs.forEach((bx) => {
    const span = mm(G.roof.y1 - G.roof.y0), len = span / Math.cos(pitch);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(mm(200), 0.008), Math.max(mm(240), 0.01), len), woodM);
    const [lx] = H(bx, 0); mesh.position.set(lx, Y0 + mm(soffitAt(0)) + mm(120), 0); mesh.rotation.x = pitch; woodBits.push(mesh);
  });
  G.purlinYs.forEach((py) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(mm(G.roof.x1 - G.roof.x0), Math.max(mm(200), 0.008), Math.max(mm(150), 0.007)), woodM);
    const [, lz] = H(0, py);
    mesh.position.set(mm((G.roof.x0 + G.roof.x1) / 2), Y0 + mm(soffitAt(py)) + mm(240 + 100), lz); woodBits.push(mesh);
  });
  const braceLen = mm(1400), braceSec = Math.max(mm(100), 0.006);
  G.braces.forEach(([hx, hy, dir, side]) => {
    const [lx, lz] = H(hx, hy);
    const alongX = dir === 'EW' ? side : 0, alongY = dir === 'NS' ? side : 0;
    const [dx, dz] = H(alongX, alongY);
    const lenH = Math.hypot(dx, dz) || 1;
    const ux = dx / lenH, uz = dz / lenH;
    const midH = braceLen / Math.SQRT2 / 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(braceSec, braceLen, braceSec), woodM);
    m.position.set(lx + ux * midH, Y0 + mm(soffitAt(hy)) - midH, lz + uz * midH);
    m.quaternion.copy(braceQuaternion(ux, uz));
    woodBits.push(m);
  });
  house.add(merge(woodBits, woodM));

  const cobM = mat(0xe2cfac, { side: THREE.DoubleSide, roughness: 0.95, emissive: 0x4a3620, emissiveIntensity: 0.35 });
  const wall = new THREE.Mesh(shell.wall, cobM); wall.position.y = shell.b0; house.add(wall);
  const lintel = new THREE.Mesh(shell.lintel, cobM); house.add(lintel);   // wall above the door, up to the roof
  const glassM = mat(0x1d2a38, { roughness: 0.2, metalness: 0.3, emissive: 0x6b4a22, emissiveIntensity: 0.45 });
  const winA = [-0.9, -0.3, 0.5, 1.9, 2.6, 3.6, 4.4];
  const winBits = winA.map((a) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(mm(80), 0.006), mm(1900), mm(1000)), glassM);
    m.position.set(Math.cos(a) * (R + 0.003), Y0 + mm(580 + 950), -Math.sin(a) * (R + 0.003)); m.rotation.y = a; return m;
  });
  house.add(merge(winBits, glassM));
  const door = new THREE.Mesh(new THREE.BoxGeometry(Math.max(mm(80), 0.006), mm(2490), mm(1900)), mat(0x6b4426));
  const da = -Math.PI / 2;
  door.position.set(Math.cos(da) * (R + 0.004), Y0 + mm(400 + 1245), -Math.sin(da) * (R + 0.004)); door.rotation.y = da; house.add(door);

  const roofM = mat(0x4a8a52, { roughness: 0.55, emissive: 0x1a3318, emissiveIntensity: 0.15 });
  const roofUnder = mat(0x6b5340);
  const rw = mm(G.roof.x1 - G.roof.x0), rd = mm(G.roof.y1 - G.roof.y0) / Math.cos(pitch);
  const roofY = Y0 + mm(soffitAt(0)) + mm(240 + 200 + 90);
  const roofX = mm((G.roof.x0 + G.roof.x1) / 2);
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(rw, Math.max(mm(180), 0.01), rd), roofM);
  roofTop.rotation.x = pitch; roofTop.position.set(roofX, roofY, 0); house.add(roofTop);
  const roofSoft = new THREE.Mesh(new THREE.BoxGeometry(rw - mm(200), mm(20), rd - mm(200)), roofUnder);
  roofSoft.rotation.x = pitch; roofSoft.position.set(roofX, roofY - mm(100), 0); house.add(roofSoft);

  // solar panels on the 7° roof
  const panelM = mat(0x1a2744, { metalness: 0.65, roughness: 0.22, emissive: 0x0a1530, emissiveIntensity: 0.25 });
  const panelBits = [];
  const lift = mm(180) / 2 + mm(22);
  // 2x2 array on the lower (south) half of the mono-pitch roof
  [[-2800, -4200], [800, -4200], [-2800, -2400], [800, -2400]].forEach(([hx, hy]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(mm(3000), mm(28), mm(1400)), panelM);
    const [lx, lz] = H(hx, hy);
    const y = Y0 + mm(soffitAt(hy)) + mm(240 + 200 + 90) + lift * Math.cos(pitch);
    m.position.set(lx, y, lz); m.rotation.x = pitch; panelBits.push(m);
  });
  house.add(merge(panelBits, panelM));

  // low-poly forest (two instanced meshes: trunks + crowns)
  const trees = [
    [-0.52, -0.28, 0.85], [-0.62, -0.10, 1.05], [-0.48, 0.08, 0.72],
    [-0.70, 0.02, 0.95], [-0.38, -0.22, 0.60], [-0.58, 0.22, 0.80],
    [-0.30, 0.16, 0.55], [-0.74, -0.18, 0.70], [-0.44, 0.32, 0.48],
    [-0.66, 0.30, 0.62], [-0.36, -0.36, 0.50], [-0.80, 0.12, 0.88]
  ];
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.018, 0.16, 6), M.bark || mat(0x5b4636), trees.length);
  const crownIM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 0.20, 6), M.leafDark || mat(0x2f6b46, { roughness: 1, emissive: 0x10301c, emissiveIntensity: 0.4 }), trees.length);
  const m4 = new THREE.Matrix4(), qid = new THREE.Quaternion(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  trees.forEach(([x, z, s], i) => {
    const th = 0.16 * s;
    m4.compose(vp.set(x, 0.055 + th / 2, z), qid.identity(), vs.set(s, s, s)); trunkIM.setMatrixAt(i, m4);
    m4.compose(vp.set(x, 0.055 + th + 0.09 * s, z), qid.identity(), vs.set(s, s, s)); crownIM.setMatrixAt(i, m4);
  });
  trunkIM.instanceMatrix.needsUpdate = true; crownIM.instanceMatrix.needsUpdate = true;
  spin.add(trunkIM, crownIM);

  // display lamp on the table (fixed, not spinning) + soft spotlight
  // lamp on the wall / lobby corner, so a zoom from the glass does not look through the shade
  const arm = new THREE.Group(); arm.position.set(-0.78, 0, 0.50); root.add(arm);
  const dark = M.char || mat(0x3a2a1c);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 8), dark); post.position.y = 0.21; arm.add(post);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.46, 8), dark); boom.rotation.z = -Math.PI / 2.3; boom.position.set(0.18, 0.44, -0.08); arm.add(boom);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.11, 12, 1, true), M.orange || mat(0xc46835, { side: THREE.DoubleSide }));
  shade.position.set(0.36, 0.36, -0.14); shade.rotation.x = 0.55; shade.rotation.z = -0.35; arm.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), M.light || mat(0xfff1d0, { emissive: 0xfff1d0, emissiveIntensity: 1 }));
  bulb.position.set(0.34, 0.33, -0.12); arm.add(bulb);
  const spot = new THREE.SpotLight(0xfff0d2, 2.0, 3.4, 0.62, 0.55, 1);
  spot.position.set(0.34, 0.38, -0.12); arm.add(spot);
  spot.target.position.set(0.78, 0.12, -0.50); arm.add(spot.target);

  if (tickers) tickers.push((dt, t) => {
    spin.rotation.y += dt * 0.10;
    spot.intensity = 1.75 + 0.35 * Math.sin((t || 0) * 0.65);
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.85, 1.28), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.42; root.add(hit); pick(hit, 'maquette', 0);
  view('maquette', new THREE.Vector3(TX, TY + 0.22, TZ), new THREE.Vector3(1, 0.22, 0.12), { w: 1.9, h: 0.9 }, { minD: 2.35 });
  // no i-marker: zoom sits close, and a distance-scaled sprite would cover the model
  blobAt(TX, TZ, 2.4, 1.9);
  return { root, spin, house, arm, tray, mats: { glassM, cobM, roofM, grassM, soilM } };   // v0.9.2: the house-wall screen reuses the house and its materials
}
