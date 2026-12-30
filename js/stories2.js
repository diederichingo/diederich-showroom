// v0.3 process stories for the Animation room (cinematic time-lapse of light) and Project planning (living blueprint).
// Deterministic functions of T (Skip / Replay / Pause stay trivial). Generic invented house and cabin; nothing from any client project.
import * as THREE from 'three';
import * as Art from './art.js?v=0.9.14';
const clamp = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (T, a, b) => clamp((T - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);

// ============ ANIMATION ROOM: a snow-globe stage where day turns to night while a camera circles ============
export const ANIM_CAPS = [
  { t: 0.6, en: 'It begins with a still picture.', pt: 'Começa com uma imagem parada.' },
  { t: 5.0, en: 'I set a path for the camera.', pt: 'Defino um caminho para a câmara.' },
  { t: 10.0, en: 'Day turns to dusk, then to night.', pt: 'O dia passa a crepúsculo, depois à noite.' },
  { t: 17.5, en: 'The stills begin to move.', pt: 'As imagens começam a mover-se.' },
  { t: 22.0, en: 'Light, time and space tell the story.', pt: 'A luz, o tempo e o espaço contam.' },
  { t: 27.5, en: 'A short film you can feel from far away.', pt: 'Um filme curto que se sente à distância.' },
];
export function createAnimationStory(W) {
  // v0.9.2: the whole demo now plays INSIDE the wall screen (js/rooms/anim-screen.js renders its own scene into a
  // render target). Nothing is added to the showroom scene, so the demo sky and ground can never cover the room.
  // The camera simply stands in front of the house design wall and drifts closer; end() hands the screen back to its loop.
  const DUR = 33, scr = () => W.anim && W.anim.screen;
  const WX = -21 + 0.4, WY = 2.2, WZ = -13.5;   // the screen on the west wall (home coordinates, moved by the room transform)
  function apply(T) {
    const s = scr(); if (!s) return;
    const on = T > 0 && T < DUR; W.anim.storyOn = on;
    if (!on) { s.setStory(null); return; }
    // beat 1: a still picture (frozen frame, morning light)
    if (T < 5) { s.setStory({ u: 0.16, cam: 'orbit', t: 0, freeze: true }); return; }
    // beat 2: the camera path draws itself around the house, a little camera rides it (seen from above)
    const pd = sm(seg(T, 5, 7.6)), f = (T - 5) / 9;
    if (T < 10) { s.setStory({ u: 0.22, cam: 'over', k: sm(seg(T, 5, 7)), path: Math.max(0.002, pd), camIcon: T > 6, f }); return; }
    // beat 3: day turns to dusk, then night (still from above, the path stays)
    if (T < 17.5) { s.setStory({ u: 0.22 + 0.55 * sm(seg(T, 10, 17)), cam: 'over', k: 1 - 0.4 * sm(seg(T, 10, 13)), path: 1, camIcon: true, f }); return; }
    // beat 4: the stills begin to move: we look through the little camera as it rides the path
    if (T < 22) { s.setStory({ u: 0.77 + 0.1 * sm(seg(T, 17.5, 22)), cam: 'ride', f: 0.62 + (T - 17.5) * 0.05 }); return; }
    // beat 5+6: light, time and space: night -> dawn -> day while the camera orbits; then the normal loop
    s.setStory({ u: (0.87 + 0.35 * sm(seg(T, 22, 30))) % 1, cam: 'orbit', t: (T - 22) * 1.6 });
  }
  function path(T) {
    const k = sm(seg(T, 3, 9));
    const pos = V(WX + 3.9 - 0.7 * k, 1.75 + Math.sin(T * 0.2) * 0.04, WZ + Math.sin(T * 0.11) * 0.35), look = V(WX - 0.4, WY - 0.05, WZ), fov = 55;
    return { pos, look, fov };
  }
  return { dur: DUR, caps: ANIM_CAPS, apply, path, setLang() {}, end() { W.anim.storyOn = false; const s = scr(); if (s) s.setStory(null); } };
}

// ============ PROJECT PLANNING: a living blueprint, three lists, a ghost frame ============
export const PLAN_CAPS = [
  { t: 0.6, en: 'The design is agreed. Now I count.', pt: 'O desenho está acordado. Agora conto.' },
  { t: 5.0, en: 'Every piece gets a length and a name.', pt: 'Cada peça ganha um comprimento e um nome.' },
  { t: 11.0, en: 'A cut list, materials, tools — all in order.', pt: 'Lista de corte, materiais, ferramentas — em ordem.' },
  { t: 17.0, en: 'The lists go out to the people who build.', pt: 'As listas vão para quem constrói.' },
  { t: 22.0, en: 'Timber, fixings and glass arrive as planned.', pt: 'Madeira, fixações e vidro chegam como previsto.' },
  { t: 28.0, en: 'Nothing is missing. The numbers all fit.', pt: 'Não falta nada. Os números encaixam.' },
];
const LISTS = {
  en: [['Cut list', ['Sill 4 × 3.60 m', 'Post 6 × 2.40 m', 'Rafter 8 × 2.10 m', 'Ridge 1 × 3.80 m', 'Brace 4 × 1.20 m']], ['Materials', ['Pine 90×90, 14 pcs', 'Pine 45×145, 10 pcs', 'Screws 6×120, 200', 'Glass 4 panes', 'Roof sheets 12']], ['Tools', ['Mitre saw', 'Drill / driver', 'Level 1.2 m', 'Chisels', 'Clamps ×6']]],
  pt: [['Lista de corte', ['Soleira 4 × 3,60 m', 'Pilar 6 × 2,40 m', 'Caibro 8 × 2,10 m', 'Cumeeira 1 × 3,80 m', 'Escora 4 × 1,20 m']], ['Materiais', ['Pinho 90×90, 14 pç', 'Pinho 45×145, 10 pç', 'Parafusos 6×120, 200', 'Vidro 4 painéis', 'Chapas telhado 12']], ['Ferramentas', ['Serra de esquadria', 'Berbequim / aparafusadora', 'Nível 1,2 m', 'Formões', 'Grampos ×6']]],
};
const WHO = { en: ['Carpenter', 'Timber yard', 'Glazier'], pt: ['Carpinteiro', 'Serração', 'Vidraceiro'] };
export function createPlanningStory(W) {
  const DUR = 33, bx = -15.6, bz = -20.5, by = 1.75;  // blueprint wall in the middle of the room, facing +x (the door side)
  const root = new THREE.Group(); W.scene.add(root); root.visible = false;
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 640; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false, transparent: true, side: THREE.DoubleSide })); bp.position.set(bx, by, bz); bp.rotation.y = Math.PI / 2; root.add(bp);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.08), W.M.char); stand.position.set(bx - 0.02, 0.375, bz); root.add(stand);
  // three list cards
  const cards = [0, 1, 2].map((i) => { const c = document.createElement('canvas'); c.width = 400; c.height = 480; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.74), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; root.add(m); return { c, t, m }; });
  // figures that receive the lists
  const figs = [[-13.0, -22.9], [-13.0, -18.1], [-12.3, -20.5]].map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: [0x5a6e8a, 0x8a6a4a, 0x4f7a6a][i], roughness: 0.9 });
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 4, 10), mat); b.position.y = 0.6; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), W.M.skin); h.position.y = 1.28; g.add(h);
    const lc = document.createElement('canvas'); lc.width = 320; lc.height = 90; const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, transparent: true, depthTest: false })); l.scale.set(0.7, 0.2, 1); l.position.y = 1.65; g.add(l); g.userData = { lc, lt }; return g; });
  // ghost frame (line timbers) of a small generic cabin, built in front of the blueprint
  const fx = -13.9, fz = -20.5, M2 = [];
  const add = (a, b) => M2.push([V(...a), V(...b)]);
  const X0 = -0.9, X1 = 0.9, Z0 = -1.2, Z1 = 1.2, H = 1.1, R = 1.65;
  add([X0, 0, Z0], [X0, 0, Z1]); add([X1, 0, Z0], [X1, 0, Z1]); add([X0, 0, Z0], [X1, 0, Z0]); add([X0, 0, Z1], [X1, 0, Z1]);
  [Z0, 0, Z1].forEach((z) => { add([X0, 0, z], [X0, H, z]); add([X1, 0, z], [X1, H, z]); });
  add([X0, H, Z0], [X0, H, Z1]); add([X1, H, Z0], [X1, H, Z1]);
  [Z0, -0.6, 0, 0.6, Z1].forEach((z) => { add([X0, H, z], [0, R, z]); add([X1, H, z], [0, R, z]); });
  add([0, R, Z0], [0, R, Z1]); add([X0, 0, Z0], [X0, H * 0.6, Z0 + 0.5]); add([X1, 0, Z1], [X1, H * 0.6, Z1 - 0.5]);
  const fPos = new Float32Array(M2.length * 6); const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const frameL = new THREE.LineSegments(fG, new THREE.LineBasicMaterial({ color: new THREE.Color(0x9fd8ff).multiplyScalar(1.7), transparent: true })); frameL.position.set(fx, 0.02, fz); frameL.frustumCulled = false; root.add(frameL);
  const glassM = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), glassM); pane.position.set(fx + X1, 0.6, fz); pane.rotation.y = Math.PI / 2; root.add(pane);
  let L = 'pt';
  function setLang(l) { L = l; figs.forEach((g, i) => { const x = g.userData.lc.getContext('2d'); x.clearRect(0, 0, 320, 90); x.fillStyle = 'rgba(20,40,70,.9)'; x.beginPath(); x.roundRect(4, 6, 312, 78, 20); x.fill(); x.fillStyle = '#cfe9ff'; x.font = '700 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((WHO[l] ?? WHO.en)[i], 160, 46, 300); g.userData.lt.needsUpdate = true; }); }
  setLang('pt');
  let lastKey = '';
  function drawBlueprint(T) {
    const x = bc.getContext('2d'), w = 1024, h = 640;
    const key = L + Math.round(T * 15); if (key === lastKey) return; lastKey = key;
    x.fillStyle = '#0d3561'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(160,205,255,0.12)'; x.lineWidth = 1; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    x.strokeStyle = '#e8f4ff'; x.fillStyle = '#e8f4ff'; x.lineWidth = 4;
    const stamp = sm(seg(T, 0.3, 2)); x.globalAlpha = stamp;
    // plan outline (stamped)
    const px = 90, py = 90, pw = 420, ph = 300; x.strokeRect(px, py, pw, ph); x.beginPath(); x.moveTo(px + 150, py + ph); x.lineTo(px + 150, py + ph - 8); x.stroke();
    x.font = '700 26px sans-serif'; x.fillText(L === 'pt' ? 'ABRIGO DE MADEIRA — PLANTA' : 'TIMBER SHELTER — PLAN', px, py - 30); x.globalAlpha = 1;
    // members draw on, each with a length and a name
    const mem = [[px, py + 60, px + pw, py + 60, '3,60'], [px, py + ph - 60, px + pw, py + ph - 60, '3,60'], [px + 60, py, px + 60, py + ph, '2,40'], [px + pw / 2, py, px + pw / 2, py + ph, '2,40'], [px + pw - 60, py, px + pw - 60, py + ph, '2,40'], [px, py + ph / 2, px + pw, py + ph / 2, '3,80']];
    mem.forEach(([x0, y0, x1, y1, lab], i) => { const k = sm(seg(T, 4.5 + i * 0.9, 5.6 + i * 0.9)); if (k <= 0) return; x.strokeStyle = '#7fd0ff'; x.lineWidth = 6; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); x.stroke();
      if (k > 0.95) { x.fillStyle = '#ffd38a'; x.font = '600 20px sans-serif'; const lx = (x0 + x1) / 2, ly = (y0 + y1) / 2; x.fillText((L === 'pt' ? ['S1', 'S2', 'P1', 'P2', 'P3', 'C1'] : ['S1', 'S2', 'P1', 'P2', 'P3', 'R1'])[i] + ' · ' + lab + ' m', lx + 6, ly - 8); } });
    // dimension ticks
    const dk = sm(seg(T, 9, 10.5)); if (dk > 0) { x.globalAlpha = dk; x.strokeStyle = '#ffd38a'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py + ph + 40); x.lineTo(px + pw, py + ph + 40); x.moveTo(px, py + ph + 30); x.lineTo(px, py + ph + 50); x.moveTo(px + pw, py + ph + 30); x.lineTo(px + pw, py + ph + 50); x.stroke(); x.fillStyle = '#ffd38a'; x.font = '600 24px sans-serif'; x.fillText('3,60 m', px + pw / 2 - 40, py + ph + 74); x.globalAlpha = 1; }
    // lists written on the right
    const lists = LISTS[L] ?? LISTS.en; lists.forEach(([title, rows], i) => { const k = seg(T, 11 + i * 1.6, 13 + i * 1.6); if (k <= 0 || T > 17.5) return; const lx = 560 + i * 150, ly = 100; x.fillStyle = '#ffd38a'; x.font = '700 22px sans-serif'; x.fillText(title, lx, ly, 140); x.fillStyle = '#e8f4ff'; x.font = '18px sans-serif'; const n = Math.floor(k * rows.length + 0.001); rows.slice(0, n).forEach((r, j) => x.fillText(r, lx, ly + 34 + j * 30, 142)); });
    // final ticks
    const tk = seg(T, 28, 30); if (tk > 0) { x.fillStyle = '#9dff9d'; x.font = '700 30px sans-serif'; x.fillText('✓ ' + (L === 'pt' ? 'Tudo confere: 0 sobras' : 'All checked: 0 left over'), 560, 560); }
    bt.needsUpdate = true;
  }
  function drawCard(i) { const { c, t } = cards[i]; const x = c.getContext('2d'); const [title, rows] = (LISTS[L] ?? LISTS.en)[i]; x.fillStyle = '#f6f1e6'; x.fillRect(0, 0, 400, 480); x.fillStyle = '#0d3561'; x.fillRect(0, 0, 400, 70); x.fillStyle = '#fff'; x.font = '700 34px sans-serif'; x.fillText(title, 20, 48, 360); x.fillStyle = '#2b2e31'; x.font = '26px sans-serif'; rows.forEach((r, j) => { x.fillText('☐ ' + r, 20, 120 + j * 66, 360); }); t.needsUpdate = true; }
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (!on) return;
    drawBlueprint(T);
    // cards slide out of the blueprint to the figures (beat 4), then fade
    cards.forEach((cd, i) => { if (T < 17) { cd.m.visible = false; return; } if (cd.L !== L) { drawCard(i); cd.L = L; } const k = sm(seg(T, 17 + i * 0.5, 19.5 + i * 0.5)); const f = figs[i].position; cd.m.visible = T < 23; cd.m.position.set(bx + 0.08 + (f.x + 0.3 - bx) * k, by + 0.1 - 0.35 * k, bz + (i - 1) * 0.9 * (1 - k) + (f.z - bz) * k); cd.m.scale.setScalar(1 - 0.35 * k); });
    figs.forEach((g, i) => { const v = sm(seg(T, 16.5 + i * 0.3, 17.5 + i * 0.3)) * (1 - sm(seg(T, 23, 24.5))); g.visible = v > 0.01; g.scale.setScalar(0.001 + v); });
    // ghost frame: members fly back from the figures and land in place (beat 5), stay (beat 6)
    const n = M2.length; for (let i = 0; i < n; i++) { const [a, b] = M2[i]; const k = back(seg(T, 21.5 + i * 0.16, 22.6 + i * 0.16)); const src = figs[i % 3].position; const off = V(src.x - fx, 1.0, src.z - fz).multiplyScalar(1 - k); const lift = (1 - k) * 0.5;
      const A = a.clone().add(off), B = b.clone().add(off); A.y += lift; B.y += lift; const hid = T < 21.5 + i * 0.16; fPos.set(hid ? [0, -9, 0, 0, -9, 0] : [A.x, A.y, A.z, B.x, B.y, B.z], i * 6); }
    fG.attributes.position.needsUpdate = true; frameL.visible = T > 21.4; glassM.opacity = 0.25 * sm(seg(T, 26, 27.5));
  }
  function back(x) { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function path(T) {
    // stand back near the door side, look at the blueprint; drift toward the frame later
    let pos = V(-10.6, 1.75, -20.5 + Math.sin(T * 0.15) * 0.3), look = V(bx, by - 0.05, bz), fov = 52;
    const k1 = sm(seg(T, 4, 6)) * (1 - sm(seg(T, 15.5, 17))); pos.lerp(V(-12.4, 1.75, -20.5), k1); // closer for the drawing
    const k2 = sm(seg(T, 16, 18)); pos.lerp(V(-9.6, 2.5, -20.5), k2); look.lerp(V(-13.6, 0.9, -20.5), k2);
    const k3 = sm(seg(T, 24, 27)); pos.lerp(V(-10.8, 2.1, -22.4), k3); look.lerp(V(-14.2, 0.8, -20.2), k3);
    return { pos, look, fov };
  }
  return { dur: DUR, caps: PLAN_CAPS, apply, path, setLang, end() { root.visible = false; } };
}
