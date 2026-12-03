// v0.4 process stories: Websites (paper cut-out), Digger rental (toy diorama / stop-motion), Abundia (whiteboard cartoon).
import * as THREE from 'three';
import { clamp, sm, seg, V, lerp, stepT, back, mat, bxm, cvs, plane, show, figure, stage, keyPath, tight, heart, trace, circ } from './storykit.js?v=0.4.4.1';

// =============== WEBSITES + APERTO: paper cut-out and UI layers ===============
export const WEB_CAPS = [
  { t: 0.6, en: 'We start with a blank page.', pt: 'Começamos com uma página em branco.' },
  { t: 3.0, en: 'Structure first, then colour and words.', pt: 'Primeiro a estrutura, depois cor e palavras.' },
  { t: 8.3, en: 'It opens clearly on a phone.', pt: 'Abre-se com clareza num telemóvel.' },
  { t: 14.0, en: 'Aperto is for people who trained for the work.', pt: 'O Aperto é para quem se formou para o trabalho.' },
  { t: 19.5, en: 'A handshake: trust you can see.', pt: 'Um aperto de mão: confiança que se vê.' },
  { t: 25.5, en: 'The platform is growing, not yet open.', pt: 'A plataforma está a crescer, ainda não abriu.' },
];
export function createWebsitesStory(W) {
  const DUR = 32, { root, S } = stage(W, { x: -14.5, z: -27.5, rot: Math.PI / 2 }); let L = 'pt';
  const paper = mat(0xf8f5ee, { roughness: 1 });
  const phoneG = new THREE.Group(); S.add(phoneG);
  const phone = bxm(0.26, 0.016, 0.46, mat(0x2c3036)); phone.position.set(0.78, 0.008, 0.08); phoneG.add(phone);
  const sheetG = new THREE.Group(); phoneG.add(sheetG); const sheet = bxm(0.9, 0.012, 0.6, paper); sheet.position.y = 0.006; sheetG.add(sheet);
  const blocks = []; const mk = (w, d, x, zb, col) => { const g = new THREE.Group(); g.position.set(x, 0.012, zb); const m = bxm(w, 0.012, d, mat(0xdddddd)); m.position.set(0, 0.006, d / 2); g.add(m); sheetG.add(g); blocks.push({ g, m, col: new THREE.Color(col) }); };
  mk(0.78, 0.1, 0, -0.26, 0x2c3036); [0.5, 0.46, 0.4].forEach((w, i) => mk(w, 0.028, -0.39 + w / 2 + 0.0, -0.12 + i * 0.07, 0x8a8f96)); mk(0.22, 0.22, 0.27, -0.12, 0x5f9ea0); mk(0.22, 0.07, -0.26, 0.2, 0xd1783a);
  const grey = new THREE.Color(0xdddddd), tmp = new THREE.Color();
  // job sheet
  const jobG = new THREE.Group(); S.add(jobG); const jobP = bxm(0.7, 0.012, 0.5, paper); jobP.position.y = 0.006; jobG.add(jobP);
  const jc = cvs(560, 400); const jp = plane(jc, 0.7, 0.5); jp.rotation.x = -Math.PI / 2; jp.position.y = 0.014; jobG.add(jp);
  const drawJob = () => { const x = jc.x; x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, 560, 400); x.fillStyle = '#2c3036'; x.fillRect(24, 24, 512, 56); x.fillStyle = '#f4efe6'; x.font = '700 34px sans-serif'; x.fillText(L === 'pt' ? 'Trabalho: remodelar uma cozinha' : 'Job: renovate a kitchen', 40, 62, 480); x.fillStyle = '#c8c3b6'; [110, 140, 170].forEach((y, i) => x.fillRect(24, y, 440 - i * 60, 14));
    [90, 280, 470].forEach((cx, i) => { x.fillStyle = ['#8aa0b8', '#b89a78', '#8fb08a'][i]; x.beginPath(); x.arc(cx, 270, 52, 0, 7); x.fill(); x.fillStyle = '#f2d8bf'; x.beginPath(); x.arc(cx, 252, 22, 0, 7); x.fill(); x.fillStyle = '#d1783a'; x.beginPath(); x.arc(cx + 38, 312, 20, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 24px sans-serif'; x.fillText('✓', cx + 29, 321); });
    x.fillStyle = '#6b6f75'; x.font = '24px sans-serif'; x.textAlign = 'center'; x.fillText(L === 'pt' ? 'com formação · verificado' : 'trained · verified', 280, 380); x.textAlign = 'left'; jc.t.needsUpdate = true; };
  // aperto badge: two circles + handshake
  const bad = new THREE.Group(); S.add(bad);
  const cA = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 40), mat(0xb4693a, { transparent: true, opacity: 0.92 })), cB = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 40), mat(0x2c3036, { transparent: true, opacity: 0.88 }));
  cA.position.y = 0.007; cB.position.y = 0.014; bad.add(cA, cB);
  const hc = cvs(400, 260); { const x = hc.x; x.clearRect(0, 0, 400, 260); x.fillStyle = '#f4efe6'; x.strokeStyle = '#f4efe6'; x.lineWidth = 6;
    x.beginPath(); x.moveTo(30, 190); x.lineTo(150, 110); x.lineTo(210, 110); x.lineTo(260, 150); x.lineTo(180, 200); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(370, 190); x.lineTo(250, 100); x.lineTo(190, 110); x.lineTo(260, 170); x.lineTo(330, 215); x.closePath(); x.fillStyle = '#e8d8c3'; x.fill();
    x.strokeStyle = '#8f6a4a'; x.lineWidth = 5; [[200, 150, 270, 190], [180, 135, 250, 175], [220, 120, 285, 160]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }); hc.t.needsUpdate = true; }
  const hp = plane(hc, 0.4, 0.26); hp.rotation.x = -Math.PI / 2; hp.position.y = 0.03; bad.add(hp);
  // coming soon slip with a pin
  const sc = cvs(520, 200); const slipG = new THREE.Group(); S.add(slipG); const slip = bxm(0.4, 0.012, 0.16, mat(0xf2d46a, { roughness: 1 })); slip.position.y = 0.006; slipG.add(slip); const sp = plane(sc, 0.4, 0.16); sp.rotation.x = -Math.PI / 2; sp.position.y = 0.014; slipG.add(sp);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), mat(0xc8302a)); pin.position.set(-0.16, 0.035, -0.05); slipG.add(pin);
  const drawSlip = () => { const x = sc.x; x.fillStyle = '#f2d46a'; x.fillRect(0, 0, 520, 200); x.fillStyle = '#4a3a10'; x.textAlign = 'center'; x.font = '700 72px Georgia, serif'; x.fillText(L === 'pt' ? 'Em breve' : 'Coming soon', 260, 120, 480); x.textAlign = 'left'; sc.t.needsUpdate = true; };
  function setLang(l) { L = l; drawJob(); drawSlip(); } setLang('pt');
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (!on) return;
    // 1 sheet drops
    const k1 = seg(T, 0.4, 2.2); sheetG.position.set(-0.35, (1 - sm(k1)) * 2.2, 0); sheetG.rotation.z = (1 - k1) * 0.35; sheetG.visible = T > 0.4;
    // 2 blocks fold, then colour
    blocks.forEach((b, i) => { const f = sm(seg(T, 3 + i * 0.45, 4.3 + i * 0.45)); b.g.rotation.x = -(1 - f) * Math.PI / 2; b.m.material.color.copy(grey).lerp(b.col, sm(seg(T, 6, 8))); });
    // 3 sheet shrinks onto the paper phone
    const k3 = sm(seg(T, 8.3, 12)); if (T > 8.3) { sheetG.position.set(lerp(-0.35, 0.78, k3), lerp(0, 0.02, k3), lerp(0, 0.08, k3)); sheetG.scale.setScalar(lerp(1, 0.22, k3)); sheetG.rotation.y = -k3 * Math.PI / 2; }
    phone.visible = T > 7.8; phone.scale.setScalar(Math.max(0.001, back(seg(T, 7.8, 9.2))));
    // phone pair slides aside for the job sheet
    const k4 = sm(seg(T, 13.6, 15.4)), k5 = 1 - sm(seg(T, 19.2, 20.4)); phoneG.position.set(-0.78 * k4 - 0.78 * 0 + (-0.78 * k4 * 0), 0, 0.35 * k4); phoneG.position.x = -1.6 * k4; phoneG.scale.setScalar(lerp(1, 0.75, k4) * Math.max(0.001, k5)); phoneG.visible = k5 > 0.01;
    // 4 job sheet
    const j = seg(T, 14, 16); jobG.visible = T > 14 && T < 20.6; jobG.position.set(0.1, (1 - sm(j)) * 1.5, 0.05); jobG.rotation.z = (1 - j) * -0.25; jobG.scale.setScalar(Math.max(0.001, 1 - sm(seg(T, 19.2, 20.4))));
    // 5 badge
    bad.visible = T > 19.5; const m5 = sm(seg(T, 19.8, 22.6)); cA.position.x = lerp(-1.0, -0.17, m5); cB.position.x = lerp(1.0, 0.17, m5); show(hp, back(seg(T, 22.4, 23.8))); hp.visible = T > 22.4;
    // 6 slip drops and pins
    const s6 = seg(T, 25.5, 27.2); slipG.visible = T > 25.5; slipG.position.set(0.16, (1 - sm(s6)) * 1.1, 0.4); slipG.rotation.z = (1 - s6) * 0.4 + 0.06; pin.visible = T > 27.2; pin.scale.setScalar(Math.max(0.001, back(seg(T, 27.2, 27.8))));
  }
  const keys = [[0, [0, 2.1, 2.2], [0, 0.9, 0]], [2.5, [0, 2.0, 1.5], [-0.3, 0.85, 0]], [8, [0.3, 1.9, 1.3], [0.4, 0.85, 0.1]], [13, [0, 1.9, 1.3], [0, 0.85, 0.1]], [19, [0, 1.85, 1.2], [0, 0.85, 0]], [25, [0, 1.85, 1.2], [0, 0.85, 0.1]], [32, [0, 2.1, 2.4], [0, 0.9, 0]]];
  return { dur: DUR, caps: WEB_CAPS, apply, path: (T) => keyPath(keys, T, root), setLang, end() { root.visible = false; } };
}

// =============== DIGGER RENTAL: toy diorama, stepped like stop-motion ===============
export const RENT_CAPS = [
  { t: 0.6, en: 'You need the machine, not a driver.', pt: 'Precisa da máquina, não de um condutor.' },
  { t: 4.5, en: 'We read the hours on the meter.', pt: 'Lemos as horas no conta-horas.' },
  { t: 9.5, en: 'The digger arrives on a trailer.', pt: 'A escavadora chega num reboque.' },
  { t: 14.5, en: 'You work. Fuel is yours.', pt: 'Trabalha. O combustível é seu.' },
  { t: 19.5, en: 'You bring it back, and we read again.', pt: 'Traz de volta, e lemos outra vez.' },
  { t: 25.0, en: 'The hours are the hire. That is all.', pt: 'As horas são o aluguer. É só isto.' },
];
export function createRentalStory(W) {
  const DUR = 31, { root, S } = stage(W, { x: -14.5, z: -34.5, rot: Math.PI / 2 });
  const felt = bxm(2.2, 0.02, 1.4, mat(0x4f7a5a, { roughness: 1 })); felt.position.y = 0.01; S.add(felt);
  const cnt = bxm(0.8, 0.2, 0.3, W.M.whiteInt); cnt.position.set(-0.75, 0.12, -0.35); S.add(cnt); const ct = bxm(0.84, 0.02, 0.34, W.M.timberLight); ct.position.set(-0.75, 0.23, -0.35); S.add(ct);
  const card = plane(cvs(260, 170), 0.26, 0.17); { const c = cvs(260, 170); c.x.fillStyle = '#f6f1e6'; c.x.fillRect(0, 0, 260, 170); c.x.strokeStyle = '#b4693a'; c.x.lineWidth = 8; c.x.strokeRect(8, 8, 244, 154); c.x.fillStyle = '#2c3036'; c.x.font = '700 44px Georgia, serif'; c.x.textAlign = 'center'; c.x.fillText('Aluguer', 130, 80); c.x.font = 'italic 34px Georgia, serif'; c.x.fillText('Hire', 130, 125); c.t.needsUpdate = true; card.material.map = c.t; }
  card.rotation.x = -Math.PI / 2; S.add(card);
  const key = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 14), W.M.copper); r.rotation.x = Math.PI / 2; key.add(r); const sh = bxm(0.07, 0.01, 0.012, W.M.copper); sh.position.x = 0.06; key.add(sh); } S.add(key);
  // hour meter
  const meter = bxm(0.34, 0.12, 0.14, W.M.charInt); meter.position.set(-0.25, 0.08, 0.3); S.add(meter);
  const mc = cvs(340, 110), md = plane(mc, 0.3, 0.1); md.rotation.x = -Math.PI / 2; md.position.set(-0.25, 0.142, 0.3); S.add(md);
  const digits = (cv, v, col = '#ffd38a') => { const x = cv.x; x.fillStyle = '#10151c'; x.fillRect(0, 0, cv.w, cv.h); x.fillStyle = col; x.font = '700 82px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.floor(v)).padStart(5, '0'), cv.w / 2, cv.h / 2 + 4); cv.t.needsUpdate = true; };
  const polC = cvs(340, 110), pol = plane(polC, 0.15, 0.05); pol.rotation.x = -Math.PI / 2; digits(polC, 148); S.add(pol);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); flash.position.set(-0.25, 0.3, 0.3); S.add(flash);
  // trailer + digger + renter
  const tr = new THREE.Group(); S.add(tr); { const d = bxm(0.95, 0.03, 0.34, W.M.char); d.position.y = 0.09; tr.add(d); [[-0.35, 0.18], [-0.35, -0.18], [0.3, 0.18], [0.3, -0.18]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), W.M.rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.055, z); tr.add(w); }); const bar = bxm(0.4, 0.02, 0.03, W.M.steel); bar.position.set(-0.65, 0.09, 0); tr.add(bar); }
  const dg = W.makeDigger(); dg.scale.setScalar(0.17); S.add(dg);
  const man = figure(W, 0x3f6e8a, 0.2); S.add(man);
  const can = bxm(0.05, 0.075, 0.03, mat(0xc8302a)); S.add(can);
  const pA = cvs(300, 110), pB = cvs(300, 110), pR = cvs(300, 160); digits(pA, 148, '#ffd38a'); digits(pB, 153, '#ffd38a');
  { const x = pR.x; x.fillStyle = '#f6f1e6'; x.fillRect(0, 0, 300, 160); x.strokeStyle = '#b4693a'; x.lineWidth = 8; x.strokeRect(8, 8, 284, 144); x.fillStyle = '#2c3036'; x.font = '700 90px Georgia, serif'; x.textAlign = 'center'; x.fillText('5 h', 150, 108); pR.t.needsUpdate = true; }
  const plA = plane(pA, 0.3, 0.11), plB = plane(pB, 0.3, 0.11), plR = plane(pR, 0.34, 0.18); [plA, plB, plR].forEach((p) => { p.rotation.x = -0.9; S.add(p); });
  const hop = (a, b, k, h = 0.25) => V(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * h, lerp(a[2], b[2], k));
  const DG0 = [1.5, 0.02, -0.4];
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (!on) return; const t = stepT(T, 8);
    // 1 card + key hop onto the desk
    const kc = seg(t, 0.5, 3.4), kk = seg(t, 1.6, 3.8); card.position.copy(hop([0.3, 1.4, 0.2], [-0.75, 0.245, -0.35], sm(kc), 0.35)); card.rotation.z = (1 - kc) * 1.0; card.visible = t > 0.5;
    key.position.copy(hop([0.5, 1.3, 0.3], [-0.5, 0.245, -0.28], sm(kk), 0.3)); key.visible = t > 1.6;
    // 2 meter rolls, photo
    const v1 = Math.floor(148 * sm(seg(t, 4.6, 7.6))); const v2 = 148 + Math.floor(5 * sm(seg(t, 19.8, 22.6))); const v = T < 15 ? v1 : v2; if (this_v !== v) { digits(mc, v); this_v = v; }
    const ph = seg(t, 8.0, 9.8); pol.visible = t > 8.0; pol.position.copy(hop([-0.25, 0.15, 0.3], [0.1, 0.03, 0.55], sm(ph), 0.45)); pol.rotation.z = (1 - ph) * 0.6; flash.visible = t > 7.8 && t < 8.15;
    // 3 trailer docks, digger hops on
    const tk = sm(seg(t, 9.8, 11.8)), tOut = sm(seg(t, 23.2, 25.2)); tr.position.set(lerp(2.2, 0.55, tk) + tOut * 1.8, 0.02, 0.15); tr.visible = t > 9.8 && T < 25.4;
    const dk = sm(seg(t, 11.8, 13.6)), dBack = sm(seg(t, 19.2, 21.6)), dOn = [0.55 + 0.05, 0.12, 0.15];
    let dp; if (t < 11.8) dp = V(...DG0); else if (t < 19.2) dp = hop(DG0, dOn, dk, 0.3); else dp = hop(dOn, [-0.6, 0.02, 0.02], dBack, 0.3); dg.position.copy(dp); dg.rotation.y = t < 19.2 ? 0 : 0.2; if (t < 19.2 && t > 11.8 && dk >= 1) dg.position.set(tr.position.x + 0.05, 0.12, 0.15);
    // 4 renter takes the seat, can stays
    const mk = seg(t, 14.6, 16.6), seat = V(dg.position.x - 0.04, dg.position.y + 0.15, dg.position.z); man.visible = t > 14.4; if (t < 22.8) { man.position.copy(hop([1.2, 0.02, 0.5], [seat.x, seat.y, seat.z], sm(mk), 0.25)); if (mk >= 1) man.position.copy(seat); } else man.position.copy(hop([seat.x, seat.y, seat.z], [-0.25, 0.02, 0.3], sm(seg(t, 22.8, 24)), 0.2));
    can.visible = t > 15; can.position.set(1.2, 0.04, 0.38 + (1 - sm(seg(t, 15, 15.8))) * 0.4);
    // 6 readings subtract into an hours mark
    const r1 = sm(seg(t, 25.2, 26.6)), mg = sm(seg(t, 27.4, 28.8)); plA.visible = plB.visible = t > 25.2 && t < 29; plA.position.set(lerp(-0.45, -0.2, mg), 0.1 + r1 * 0.4, 0.62); plB.position.set(lerp(0.15, -0.2, mg), 0.1 + r1 * 0.4, 0.62); plA.scale.setScalar(Math.max(0.001, 1 - mg)); plB.scale.setScalar(Math.max(0.001, 1 - mg));
    plR.visible = t > 28.6; plR.position.set(-0.2, 0.42, 0.62); plR.scale.setScalar(Math.max(0.001, back(seg(t, 28.6, 29.6))));
  }
  let this_v = -1;
  const keys = [[0, [0.2, 2.1, 2.6], [-0.1, 0.95, 0]], [4.5, [-0.3, 1.9, 1.5], [-0.3, 0.9, 0.1]], [9, [0.3, 1.9, 1.7], [0.5, 0.95, 0]], [14, [0.5, 1.8, 1.4], [0.6, 0.95, 0.1]], [19, [0, 1.8, 1.7], [-0.1, 0.95, 0]], [24, [-0.2, 1.8, 1.4], [-0.2, 1.0, 0.2]], [31, [0, 2.1, 2.8], [0, 1.0, 0]]];
  return { dur: DUR, caps: RENT_CAPS, apply: (T) => apply.call(null, T), path: (T) => keyPath(keys, T, root), setLang() {}, end() { root.visible = false; } };
}

// =============== ABUNDIA: a whiteboard cartoon that draws itself ===============
export const ABU_CAPS = [
  { t: 0.6, en: 'I find something good on the land.', pt: 'Encontro algo bom na terra.' },
  { t: 6.0, en: 'A small pin on the map — a gift.', pt: 'Um alfinete no mapa — um presente.' },
  { t: 11.5, en: 'Keep it private, or share it.', pt: 'Mantenha-o privado, ou partilhe.' },
  { t: 17.0, en: 'Extra fruit, a message, a neighbour.', pt: 'Fruta a mais, uma mensagem, um vizinho.' },
  { t: 23.0, en: 'Community is abundance. Community is freedom.', pt: 'Comunidade é abundância. Comunidade é liberdade.' },
  { t: 28.5, en: 'A day full of abundance, made together.', pt: 'Um dia cheio de abundância, feito juntos.' },
];
export function createAbundiaStory(W) {
  const DUR = 35, root = new THREE.Group(); root.position.set(8.3, 0, -28.2); root.rotation.y = -Math.PI / 2; W.scene.add(root); root.visible = false;
  const fr = bxm(3.12, 1.99, 0.06, W.M.timberDark); fr.position.y = 1.4; root.add(fr); [-1.3, 1.3].forEach((x) => { const l = bxm(0.08, 0.5, 0.08, W.M.char); l.position.set(x, 0.25, -0.02); root.add(l); });
  const tray = bxm(1.4, 0.04, 0.12, W.M.steel); tray.position.set(0, 0.42, 0.06); root.add(tray);
  const B = cvs(1280, 800), board = plane(B, 3.0, 1.875, { depthWrite: true }); board.position.set(0, 1.4, 0.035); root.add(board);
  let L = 'pt', lastKey = '';
  const INK = '#2b3a55', GREEN = '#3f7a3a', RED = '#d5223a', ORG = '#e0701c', BRN = '#8a5a34';
  const pageA = (T, s, e) => sm(seg(T, s, s + 0.5)) * (1 - sm(seg(T, e - 0.5, e)));
  const t3 = { en: ['Fig', 'Private', 'Shared'], pt: ['Figo', 'Privado', 'Partilhado'] };
  function draw(T) {
    const key = L + Math.round(T * 12); if (key === lastKey) return; lastKey = key; const x = B.x; x.globalAlpha = 1; x.fillStyle = '#f8f7f1'; x.fillRect(0, 0, 1280, 800); x.strokeStyle = '#dedbd0'; x.lineWidth = 3; x.strokeRect(10, 10, 1260, 780);
    const tr = (pts, k, col, w) => trace(x, pts, k, col, w);
    // page 1: a fig on the land, recognised
    { const a = pageA(T, 0.4, 6.4); if (a > 0) { x.globalAlpha = a; const k = seg(T, 0.8, 5.2);
      tr([[80, 600], [300, 560], [560, 590], [800, 540], [1100, 590], [1220, 580]], sm(seg(k, 0, 0.25)), BRN, 8);
      tr([[600, 590], [596, 500], [610, 430], [590, 360]], seg(k, 0.2, 0.4), BRN, 14);
      [[520, 300, 110], [650, 280, 120], [590, 200, 100], [470, 380, 80], [700, 380, 80]].forEach(([cx, cy, r], i) => tr(circ(cx, cy, r, 30), seg(k, 0.4 + i * 0.07, 0.5 + i * 0.07), GREEN, 8));
      [[540, 330], [640, 250], [600, 400], [700, 340]].forEach(([cx, cy], i) => { if (seg(k, 0.76 + i * 0.03, 0.82 + i * 0.03) > 0.5) { x.fillStyle = '#6a2f6a'; x.beginPath(); x.arc(cx, cy, 20, 0, 7); x.fill(); } });
      tr(circ(1000, 400, 110, 30), seg(k, 0.85, 0.95), ORG, 8); tr([[1078, 478], [1150, 560]], seg(k, 0.9, 0.97), ORG, 12);
      if (k > 0.95) { x.fillStyle = INK; x.font = '700 64px Georgia, serif'; x.textAlign = 'center'; x.fillText(t3[L][0] + ' ✓', 1000, 410); x.textAlign = 'left'; } x.globalAlpha = 1; } }
    // page 2: the map and a heart pin that draws itself
    { const a = pageA(T, 6.0, 11.9); if (a > 0) { x.globalAlpha = a; const k = seg(T, 6.3, 11);
      tr([[200, 120], [1080, 120], [1080, 680], [200, 680], [200, 120]], seg(k, 0, 0.3), INK, 8);
      for (let i = 1; i < 6; i++) tr([[200 + i * 147, 120], [200 + i * 147, 680]], seg(k, 0.1, 0.35), '#cfd6e2', 3); for (let i = 1; i < 4; i++) tr([[200, 120 + i * 140], [1080, 120 + i * 140]], seg(k, 0.1, 0.35), '#cfd6e2', 3);
      tr([[200, 520], [420, 470], [560, 560], [760, 450], [1080, 520]], seg(k, 0.3, 0.55), '#6fa0d8', 10);
      const hk = seg(k, 0.55, 0.9); if (hk > 0) { const pts = []; for (let i = 0; i <= 40; i++) { const tt = i / 40 * Math.PI * 2; pts.push([640 + 16 * Math.pow(Math.sin(tt), 3) * 5.5, 340 - (13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt)) * 5.5]); } tr(pts, hk, RED, 10); }
      if (k > 0.9) { x.fillStyle = 'rgba(213,34,58,.35)'; heart(x, 640, 340, 80 + Math.sin(T * 5) * 4); x.fill(); } x.globalAlpha = 1; } }
    // page 3: a fork, private notebook or shared
    { const a = pageA(T, 11.5, 17.4); if (a > 0) { x.globalAlpha = a; const k = seg(T, 11.8, 16.5);
      x.fillStyle = 'rgba(213,34,58,.8)'; heart(x, 220, 400, 60); x.fill();
      tr([[300, 400], [520, 400], [720, 230]], seg(k, 0, 0.3), INK, 8); tr([[520, 400], [720, 570]], seg(k, 0, 0.3), INK, 8);
      if (k > 0.3) { x.strokeStyle = INK; x.lineWidth = 7; x.fillStyle = '#fff'; x.fillRect(780, 130, 220, 200); x.strokeRect(780, 130, 220, 200); [180, 220, 260].forEach((yy) => { x.beginPath(); x.moveTo(810, yy); x.lineTo(900, yy); x.stroke(); }); x.fillStyle = '#c9a23a'; x.fillRect(930, 240, 56, 48); x.beginPath(); x.arc(958, 240, 18, Math.PI, 0); x.stroke(); }
      if (k > 0.65) { const c = [[820, 570], [950, 520], [1080, 600]]; tr([c[0], c[1], c[2], c[0]], seg(k, 0.65, 0.8), INK, 6); c.forEach(([cx, cy]) => { x.fillStyle = '#e8c9a8'; x.beginPath(); x.arc(cx, cy, 36, 0, 7); x.fill(); x.stroke(); }); x.fillStyle = 'rgba(213,34,58,.8)'; heart(x, 950, 440, 28); x.fill(); }
      if (k > 0.85) { x.fillStyle = INK; x.font = '700 44px Georgia, serif'; x.textAlign = 'center'; x.fillText(t3[L][1], 890, 380); x.fillText(t3[L][2], 950, 700); x.textAlign = 'left'; } x.globalAlpha = 1; } }
    // page 4: basket of fruit, a message, a neighbour who waves
    { const a = pageA(T, 17.0, 23.4); if (a > 0) { x.globalAlpha = a; const k = seg(T, 17.3, 22.5);
      tr([[170, 440], [530, 440], [480, 640], [220, 640], [170, 440]], seg(k, 0, 0.25), BRN, 9); for (let i = 1; i < 5; i++) tr([[170 + i * 70, 440], [220 + i * 52, 640]], seg(k, 0.1, 0.3), BRN, 4);
      tr([[190, 440], [350, 340], [510, 440]], seg(k, 0.2, 0.3), BRN, 8);
      [[250, 400, RED], [330, 380, ORG], [410, 405, RED], [470, 420, GREEN], [300, 430, ORG]].forEach(([cx, cy, col], i) => { const f = seg(k, 0.3 + i * 0.05, 0.4 + i * 0.05); if (f > 0) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 36 * back(f), 0, 7); x.fill(); } });
      if (k > 0.5) { const f = seg(k, 0.5, 0.7); x.globalAlpha = a * f; x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.roundRect(580, 140, 360, 190, 40); x.fill(); x.stroke(); x.beginPath(); x.moveTo(700, 330); x.lineTo(690, 390); x.lineTo(760, 330); x.fill(); x.stroke(); x.strokeStyle = '#9aa3b5'; [200, 245].forEach((yy) => { x.beginPath(); x.moveTo(620, yy); x.lineTo(880, yy); x.stroke(); }); x.fillStyle = 'rgba(213,34,58,.85)'; heart(x, 750, 290, 20); x.fill(); x.globalAlpha = a; }
      if (k > 0.72) { const f = seg(k, 0.72, 0.95); const cx = 1050, base = 650; x.strokeStyle = INK; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(cx, base - 270, 46, 0, 7); x.stroke(); tr([[cx, base - 224], [cx, base - 110]], f, INK, 9); tr([[cx, base - 110], [cx - 50, base]], f, INK, 9); tr([[cx, base - 110], [cx + 50, base]], f, INK, 9); tr([[cx, base - 190], [cx - 60, base - 130]], f, INK, 9);
        if (f > 0.9) { const ang = -1.0 + Math.sin(T * 7) * 0.5; x.beginPath(); x.moveTo(cx, base - 190); x.lineTo(cx + Math.cos(ang) * 90, base - 190 + Math.sin(ang) * 90); x.stroke(); x.fillStyle = '#e8c9a8'; x.beginPath(); x.arc(cx, base - 270, 40, 0, 7); x.fill(); } } x.globalAlpha = 1; } }
    // page 5: more hearts join the map
    { const a = pageA(T, 23.0, 29.0); if (a > 0) { x.globalAlpha = a; x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(200, 120, 880, 560); x.strokeStyle = '#cfd6e2'; x.lineWidth = 3; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(200 + i * 147, 120); x.lineTo(200 + i * 147, 680); x.stroke(); } for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(200, 120 + i * 140); x.lineTo(1080, 120 + i * 140); x.stroke(); }
      x.strokeStyle = '#6fa0d8'; x.lineWidth = 10; x.beginPath(); x.moveTo(200, 520); x.bezierCurveTo(420, 430, 560, 600, 760, 450); x.lineTo(1080, 520); x.stroke();
      const H = [[640, 340], [330, 250], [880, 240], [420, 450], [760, 560], [980, 420], [300, 600], [560, 200], [700, 430], [1010, 600], [480, 600], [850, 380], [260, 400], [640, 600]]; H.forEach(([cx, cy], i) => { const f = back(seg(T, 23.3 + i * 0.32, 23.9 + i * 0.32)); if (f > 0.01) { x.fillStyle = i % 3 === 0 ? '#2f7a3f' : 'rgba(213,34,58,.9)'; heart(x, cx, cy, 34 * f); x.fill(); } }); x.globalAlpha = 1; } }
    // page 6: the name, with a sun for "dia"
    { const a = sm(seg(T, 28.5, 29.3)); if (a > 0) { x.globalAlpha = a; x.font = 'italic 700 230px Georgia, serif'; x.textBaseline = 'alphabetic'; const w1 = x.measureText('Abun').width, w2 = x.measureText('dia').width, x0 = 640 - (w1 + w2) / 2; const n = Math.floor(7 * seg(T, 29, 32)); const txt = 'Abundia'; x.textAlign = 'left';
      for (let i = 0; i < Math.min(n, 7); i++) { const pre = txt.slice(0, i), cw = x.measureText(pre).width; x.fillStyle = i < 4 ? INK : ORG; x.fillText(txt[i], x0 + cw, 450); }
      const sk = sm(seg(T, 31.6, 33.2)); if (sk > 0) { const sx = x0 + w1 + w2 / 2, sy = 190 - 20 * (1 - sk); x.fillStyle = '#f3b72a'; x.beginPath(); x.arc(sx, sy, 62 * sk, 0, 7); x.fill(); x.strokeStyle = '#f3b72a'; x.lineWidth = 8; for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6 + T * 0.4; x.beginPath(); x.moveTo(sx + Math.cos(an) * 84 * sk, sy + Math.sin(an) * 84 * sk); x.lineTo(sx + Math.cos(an) * 116 * sk, sy + Math.sin(an) * 116 * sk); x.stroke(); } }
      if (seg(T, 32, 33.2) > 0) { x.globalAlpha = a * sm(seg(T, 32, 33.2)); x.fillStyle = BRN; x.font = '600 56px Georgia, serif'; x.textAlign = 'center'; x.fillText(L === 'pt' ? 'abundância + dia' : 'abundance + dia', 640, 600); x.textAlign = 'left'; } x.globalAlpha = 1; } }
    B.t.needsUpdate = true;
  }
  function apply(T) { const on = T > 0 && T < DUR; root.visible = on; if (!on) return; draw(T); }
  const keys = [[0, [0, 1.5, 3.9], [0, 1.4, 0]], [12, [0.1, 1.5, 3.3], [0, 1.4, 0]], [23, [0, 1.5, 3.4], [0, 1.4, 0]], [35, [0, 1.55, 4.2], [0, 1.4, 0]]];
  return { dur: DUR, caps: ABU_CAPS, apply, path: (T) => keyPath(keys, T, root), setLang(l) { L = l; lastKey = ''; }, end() { root.visible = false; } };
}
