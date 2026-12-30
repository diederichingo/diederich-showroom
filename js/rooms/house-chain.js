// v0.9.12: "From idea to finished house: all from one hand". Ten stations along the west wall of the house-process hall,
// joined by one warm light line, plus a headline banner. Text comes from data/rooms/hall.json ("chain").
// All ten faces share one texture atlas (one draw call); frames are one merged mesh; hit areas are invisible.
import * as THREE from 'three';
import { RHM } from './roundhouse-data.js?v=0.9.12';
import { Geo, aabb } from './roundhouse-geo.js?v=0.9.12';

export const CHAIN = { x: -20.8, y: 1.72, w: 1.62, h: 2.16, z0: -6.3, step: 2.02 };
export const BANNER = { w: 4.8, h: 0.9, x: -12.9, y: 3.55, z: -14.3 };
export const stationZ = (i) => CHAIN.z0 - i * CHAIN.step;
const INK = '#2a2420', RUST = '#b35a2a', PAPER = '#f8f3ea', SANS = 'Inter, system-ui, sans-serif', SERIF = 'Georgia, serif';

function wrap(x, text, maxW) { const out = []; let line = ''; for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function para(x, text, X, Y, maxW, lh, max = 9) { const ls = wrap(x, text, maxW).slice(0, max); ls.forEach((l, i) => x.fillText(l, X, Y + i * lh)); return Y + ls.length * lh; }

// ---------- drawn examples (600 x 400 design space) ----------
export function drawChainArt(x, kind, L) {
  const pt = L === 'pt', T = (en, p) => (pt ? p : en);
  let q = 11; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const pencil = (pts, col = '#4a4540', w = 2, passes = 2) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let k = 0; k < passes; k++) { x.globalAlpha = k ? 0.4 : 0.85; x.beginPath(); pts.forEach(([a, b], i) => { const j = 1.6; i ? x.lineTo(a + (rnd() - 0.5) * j * 2, b + (rnd() - 0.5) * j * 2) : x.moveTo(a + (rnd() - 0.5) * j, b + (rnd() - 0.5) * j); }); x.stroke(); } x.globalAlpha = 1; };
  const circ = (cx, cy, r, n = 48, over = 0.25) => [...Array(n + 1)].map((_, i) => { const a = i / n * (Math.PI * 2 + over) - 1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const txt = (s, X, Y, size = 20, col = INK, wt = 500, al = 'left', f = SANS) => { x.font = wt + ' ' + size + 'px ' + f; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y); x.textAlign = 'left'; };
  const hand = (s, X, Y, size = 22, col = '#4a4540', al = 'left') => txt(s, X, Y, size, col, 'italic 400', al, SERIF);
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 600, 400);
  const R = RHM.roof;
  if (kind === 'idea') {
    x.fillStyle = '#f6ead6'; x.fillRect(0, 0, 600, 400);
    x.fillStyle = '#e9b44c'; x.beginPath(); x.arc(490, 85, 38, 0, 7); x.fill();
    x.fillStyle = '#b9c79a'; x.beginPath(); x.moveTo(0, 300); x.quadraticCurveTo(300, 250, 600, 300); x.lineTo(600, 400); x.lineTo(0, 400); x.fill();
    x.fillStyle = '#e2c9a4'; x.beginPath(); x.moveTo(170, 300); x.lineTo(170, 170); x.lineTo(400, 200); x.lineTo(400, 300); x.fill(); pencil([[170, 300], [170, 170]]); pencil([[400, 300], [400, 200]]);
    for (const a of [200, 255, 345]) { x.fillStyle = '#a9c8d6'; x.fillRect(a, 222, 34, 56); pencil([[a, 222], [a + 34, 222], [a + 34, 278], [a, 278], [a, 222]], '#4a4540', 1.5, 1); }
    x.fillStyle = '#6f9e48'; x.beginPath(); x.moveTo(110, 150); x.lineTo(470, 196); x.lineTo(470, 212); x.lineTo(110, 166); x.fill(); pencil([[110, 150], [470, 196], [470, 212], [110, 166], [110, 150]]);
    pencil([[130, 168], [130, 300]], '#8a5a34', 5, 1); pencil([[450, 210], [450, 300]], '#8a5a34', 5, 1);
    hand(T('A round house', 'Uma casa redonda'), 40, 70, 34, INK); hand(T('of timber and earth,', 'de madeira e terra,'), 40, 108, 26); hand(T('under a green roof.', 'sob um telhado verde.'), 300, 360, 28, INK, 'center');
  } else if (kind === 'listen') {
    x.fillStyle = '#fbf6e9'; x.fillRect(0, 0, 600, 400); x.strokeStyle = '#e3d8c3'; x.lineWidth = 1; for (let y = 92; y < 400; y += 62) { x.beginPath(); x.moveTo(30, y); x.lineTo(570, y); x.stroke(); }
    [T('Lots of light, doors to the garden', 'Muita luz, portas para o jardim'), T('An open living space', 'Uma sala aberta'), T('Earth floor and natural walls', 'Chão de terra e paredes naturais'), T('Own solar power', 'Energia solar própria'), T('A covered veranda', 'Uma varanda coberta')].forEach((s, i) => { const y = 82 + i * 62; pencil([[44, y - 12], [54, y - 2], [74, y - 26]], RUST, 4, 1); hand(s, 96, y - 4, 29, INK); });
  } else if (kind === 'sketch') {
    x.fillStyle = '#f7f0e0'; x.fillRect(0, 0, 600, 400);
    const s = 21, cx = 150, cy = 200, P = (a, b) => [cx + a * s, cy + b * s];
    pencil([P(R.x0, R.z0), P(R.x1, R.z0), P(R.x1, R.z1), P(R.x0, R.z1), P(R.x0, R.z0)], '#6f9e48', 2.5);
    pencil(circ(cx, cy, 5 * s), '#4a4540', 3); pencil(RHM.inner.pts.map((p) => P(...p)), '#a8744a', 3);
    pencil([P(4.6, 2.6), P(7.35, 2.6), P(7.35, 0.2), P(5.1, 0.2)]);
    for (const p of RHM.pieces) if (p.k === 'post') { const [a, b] = P(p.s[0][1], p.s[0][3]); x.fillStyle = RUST; x.fillRect(a - 4, b - 4, 8, 8); }
    hand(T('roof on its own posts', 'telhado em pilares próprios'), 180, 50, 24, INK, 'center'); hand(T('round wall', 'parede redonda'), 180, 360, 24, INK, 'center');
    const e = 20, E = (z, y) => [465 + z * e, 270 - y * e * 1.3], so = (z) => RHM.soffit0 - z * RHM.tan;
    pencil([E(-6.2, 0), E(6.2, 0)]); pencil([E(-5, 0), E(-5, so(-5) + 0.3)]); pencil([E(5, 0), E(5, so(5) + 0.3)]); pencil([E(0, 0), E(0, so(0))]);
    pencil([E(-5.75, so(-5.75) + 0.5), E(5.75, so(5.75) + 0.5)], '#6f9e48', 6, 1); pencil([E(-5.75, so(-5.75) + 0.2), E(5.75, so(5.75) + 0.2)], '#8a5a34', 3);
    hand(T('one gentle slope', 'uma só inclinação'), 465, 100, 24, INK, 'center'); hand('N', 360, 305, 20); hand('S', 560, 305, 20);
  } else if (kind === 'materials') {
    const rows = [['#c9975c', T('Wood', 'Madeira'), T('678 timber pieces', '678 peças de madeira')], ['#8d969f', T('Metal', 'Metal'), T('592 kg of steel bars', '592 kg de aço em varão')], ['#a39a88', T('Stone', 'Pedra'), T('10.6 m³ of floor gravel', '10,6 m³ de gravilha')], ['#5d6d7e', T('Connections', 'Ligações'), T('88 steel brace shoes', '88 sapatas de aço')]];
    rows.forEach(([c, a, b], i) => { const y = 18 + i * 94; x.fillStyle = i % 2 ? '#f6f0e6' : '#efe6d8'; x.fillRect(16, y, 568, 82); x.fillStyle = c; x.fillRect(16, y, 18, 82); txt(a, 54, y + 34, 28, INK, 700); txt(b, 54, y + 66, 24, '#5a5048'); });
  } else if (kind === 'phases') {
    const ph = [[T('Planning', 'Planeamento'), 0, 1.2], [T('Foundation', 'Fundação'), 1.2, 2.0], [T('Frame', 'Estrutura'), 2.0, 3.0], [T('Roof', 'Cobertura'), 3.0, 3.4], [T('Walls', 'Paredes'), 3.4, 4.1], [T('Finishes', 'Acabamentos'), 4.3, 5.3], [T('Solar power', 'Energia solar'), 3.4, 4.6]];
    const cols = ['#8d7b68', '#9a958c', '#c9975c', '#6f9e48', '#c98a5a', '#b35a2a', '#3f5a8a'];
    txt(T('Seven phases', 'Sete fases'), 20, 40, 28, INK, 700, 'left', SERIF);
    ph.forEach(([n, a, b], i) => { const y = 62 + i * 46; txt(n, 20, y + 26, 22, INK, 600); x.fillStyle = '#f1ebe1'; x.fillRect(200, y + 6, 380, 26); x.fillStyle = cols[i]; x.beginPath(); x.roundRect(200 + a / 5.3 * 380, y + 6, (b - a) / 5.3 * 380, 26, 6); x.fill(); });
  } else if (kind === 'manage') {
    txt(T('Site checklist', 'Lista de controlo'), 30, 50, 30, INK, 700, 'left', SERIF);
    [T('Materials ordered', 'Materiais encomendados'), T('Site power ready', 'Energia pronta na obra'), T('Checked before concrete', 'Verificado antes de betonar'), T('Timber delivery checked', 'Madeira conferida'), T('Photos before covering', 'Fotos antes de tapar'), T('Handover file', 'Dossier de entrega')].forEach((s, i) => { const y = 100 + i * 52;
      x.strokeStyle = INK; x.lineWidth = 2.5; x.strokeRect(32, y - 24, 28, 28); if (i < 2) pencil([[37, y - 11], [45, y - 2], [62, y - 28]], '#4f8a3a', 5, 1); txt(s, 80, y, 26); });
  }
}
export function chainArtURL(kind, L) { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.scale(1.5, 1.5); drawChainArt(x, kind, L); return c.toDataURL('image/jpeg', 0.88); }
const DRAWN = new Set(['idea', 'listen', 'sketch', 'materials', 'phases', 'manage']);
const imgSrc = (k, L) => 'assets/chain/' + k + (k.startsWith('view') ? '' : '-' + L) + '.jpg';

function drawStation(x, st, i, n, L, im) {   // 600 x 800
  const pt = L === 'pt';
  x.fillStyle = PAPER; x.fillRect(0, 0, 600, 800);
  x.fillStyle = '#2b2622'; x.fillRect(0, 0, 600, 150);
  x.fillStyle = '#e0a15e'; x.beginPath(); x.arc(78, 75, 46, 0, 7); x.fill();
  x.fillStyle = '#2b2622'; x.font = '700 50px ' + SERIF; x.textAlign = 'center'; x.fillText(String(i + 1), 78, 92); x.textAlign = 'left';
  x.fillStyle = '#fbf3e6'; let fs = 46; x.font = '600 ' + fs + 'px ' + SERIF; let ls = wrap(x, st.t[L], 440); if (ls.length > 2) { fs = 38; x.font = '600 ' + fs + 'px ' + SERIF; ls = wrap(x, st.t[L], 440); }
  ls.forEach((l, k) => x.fillText(l, 142, 75 + fs * 0.34 + (k - (ls.length - 1) / 2) * fs * 1.1));
  const ax = 30, ay = 178, aw = 540, ah = 360;
  x.save(); x.beginPath(); x.rect(ax, ay, aw, ah); x.clip();
  if (DRAWN.has(st.art)) { x.translate(ax, ay); x.scale(aw / 600, ah / 400); drawChainArt(x, st.art, L); }
  else { x.fillStyle = '#fff'; x.fillRect(ax, ay, aw, ah); if (im) { const cover = st.art.startsWith('view'), k = (cover ? Math.max : Math.min)(aw / im.width, ah / im.height); x.drawImage(im, ax + (aw - im.width * k) / 2, ay + (ah - im.height * k) / 2, im.width * k, im.height * k); } }
  x.restore(); x.strokeStyle = '#d8ccb8'; x.lineWidth = 2; x.strokeRect(ax, ay, aw, ah);
  x.fillStyle = INK; x.font = '500 29px ' + SANS; para(x, st.s[L], 34, 586, 532, 37, 4);
  // progress dots
  for (let k = 0; k < n; k++) { x.fillStyle = k <= i ? RUST : '#d8ccb8'; x.beginPath(); x.arc(42 + k * 24, 762, k === i ? 9 : 6, 0, 7); x.fill(); }
  x.fillStyle = RUST; x.font = '700 24px ' + SANS; x.textAlign = 'right'; x.fillText(pt ? 'Ver exemplo ›' : 'See example ›', 566, 770); x.textAlign = 'left';
}

export function createHouseChain(o) {
  const { scene, data, pick, view, tex, langDraw, phone } = o; if (!data) return null;
  const { x: X, y: Y, w: W, h: H } = CHAIN, n = data.stages.length;
  const root = new THREE.Group(); root.name = 'houseChain'; root.userData.noBatch = true; scene.add(root);
  const k = phone ? 0.6 : 0.85, cw = Math.round(600 * k), ch = Math.round(800 * k), cols = 5, rows = 2;
  const cv = document.createElement('canvas'); cv.width = cw * cols; cv.height = ch * rows; const cx = cv.getContext('2d'), atlas = tex(cv);
  const P = [], U = [], I = [], g = new Geo(), led = new Geo(), hitM = new THREE.MeshBasicMaterial({ visible: false });
  const hits = [];
  data.stages.forEach((st, i) => {
    const z = stationZ(i), c = i % cols, r = Math.floor(i / cols), u0 = c / cols, u1 = (c + 1) / cols, v1 = 1 - r / rows, v0 = 1 - (r + 1) / rows, b = i * 4;
    P.push(X, Y - H / 2, z + W / 2, X, Y - H / 2, z - W / 2, X, Y + H / 2, z - W / 2, X, Y + H / 2, z + W / 2); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    g.color(0x2b2622).solid(aabb(X - 0.07, X - 0.012, Y - H / 2 - 0.05, Y + H / 2 + 0.05, z - W / 2 - 0.05, z + W / 2 + 0.05));
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(W, H), hitM); hit.position.set(X + 0.01, Y, z); hit.rotation.y = Math.PI / 2; root.add(hit); pick(hit, st.id, 0); hits.push(hit);
    view(st.id, new THREE.Vector3(X, Y, z), new THREE.Vector3(1, 0, 0), { w: W, h: H }, { sizeP: { w: W * 1.05, h: H }, minD: 2.2 });
  });
  // one continuous light line under all stations: the chain
  led.color(0xffffff).solid(aabb(X - 0.06, X - 0.03, 0.42, 0.45, stationZ(n - 1) - W / 2, stationZ(0) + W / 2));
  for (let i = 0; i < n; i++) led.solid(aabb(X - 0.06, X - 0.02, 0.39, 0.48, stationZ(i) - 0.12, stationZ(i) + 0.12));
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); fg.setIndex(I); fg.computeBoundingSphere();
  const faces = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false, color: 0xe8e8e8 })); root.add(faces);

  // headline banner, hanging across the hall in view from the entrance and behind the build camera
  const { w: BW, h: BH, x: BX, y: BY, z: BZ } = BANNER;
  const bc = document.createElement('canvas'); bc.width = 2048; bc.height = 384; const bx = bc.getContext('2d'), bt = tex(bc);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false, color: 0xe8e8e8 })); banner.position.set(BX, BY, BZ); root.add(banner); pick(banner, 'hall', 0);
  g.color(0x2b2622).solid(aabb(BX - BW / 2 - 0.06, BX + BW / 2 + 0.06, BY - BH / 2 - 0.06, BY + BH / 2 + 0.06, BZ - 0.1, BZ - 0.015));
  for (const d of [-2.0, 2.0]) g.solid(aabb(BX + d - 0.01, BX + d + 0.01, BY + BH / 2, 4.6, BZ - 0.06, BZ - 0.04));
  led.solid(aabb(BX - BW / 2, BX + BW / 2, BY - BH / 2 - 0.09, BY - BH / 2 - 0.065, BZ - 0.06, BZ - 0.02));
  view('hall', new THREE.Vector3(BX, BY, BZ), new THREE.Vector3(0, 0, 1), { w: BW, h: BH }, { minD: 5 });
  root.add(new THREE.Mesh(g.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })));
  root.add(new THREE.Mesh(led.geometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc27a).multiplyScalar(1.6) })));

  const cache = {}; let cur = null, near = false; const later = [];
  // the example pictures load only when the visitor comes near the hall
  faces.onBeforeRender = (r, s, cam) => { if (near || cam.position.x > -3 || cam.position.y > 8) return; near = true; later.splice(0).forEach((f) => f()); };
  const cell = (i, L, im) => { cx.save(); cx.setTransform(k, 0, 0, k, (i % cols) * cw, Math.floor(i / cols) * ch); cx.beginPath(); cx.rect(0, 0, 600, 800); cx.clip(); drawStation(cx, data.stages[i], i, n, L, im); cx.restore(); };
  langDraw.push((L) => {
    if (L === cur) return; cur = L;
    data.stages.forEach((st, i) => { if (DRAWN.has(st.art)) { cell(i, L); return; } const s = imgSrc(st.art, L);
      if (cache[s] && cache[s].complete && cache[s].naturalWidth) { cell(i, L, cache[s]); return; } cell(i, L);
      const im = cache[s] || (cache[s] = new Image()); im.addEventListener('load', () => { if (cur === L) { cell(i, L, im); atlas.needsUpdate = true; } }); if (!im.src) { if (near) im.src = s; else later.push(() => { if (!im.src) im.src = s; }); } });
    atlas.needsUpdate = true;
    bx.fillStyle = '#2b2622'; bx.fillRect(0, 0, 2048, 384); bx.textAlign = 'center';
    const [a, b] = data.head[L].split(/:\s*/); bx.fillStyle = '#fbf3e6'; bx.font = '600 128px ' + SERIF; bx.fillText(a, 1024, 160, 1960); bx.fillStyle = '#f0b070'; bx.font = 'italic 500 112px ' + SERIF; bx.fillText(b, 1024, 310, 1960);
    bt.needsUpdate = true;
  });
  return { root, stages: data.stages, hits, banner: { x: BX, y: BY, z: BZ } };
}
