// v0.8.8: Aperto Platform guided presentation (its own room, office wing z -27..-38). Two chapters, narrated:
//  1) what the Platform is and does: post a job, talk and agree, money into a protected account, trust on both sides, release.
//  2) 'Cheap help vs. a real craftsman': a redo pile beside a finished job. Everyone on the Platform is a real craftsman.
// Simple figures only (client, craftsman, a protected-account vault, a coin flow, a redo pile vs a finished job). No build or
// making-of animation, and no figures of money anywhere: words only. Steps follow the voice (setTiming), like the forge story.
import * as THREE from 'three';
import { clamp, sm, seg, V, lerp, mat, bxm, cvs, plane, figure } from '../storykit.js?v=0.9.15';

export const PLATFORM_SILENT_LEN = [6.5, 9.0, 9.0, 10.0, 8.0, 9.0, 10.0, 6.5];
const VOICE_BEAT = 1.0;
const INK = '#2b2e31', COPPER = '#b4693a', CREAM = '#f6f1e6', GREEN = '#3f7a3a', RED = '#c0392b', NAVY = '#2b3a55', GOLD = '#e8c36a', SAND = '#e7c9a8';
const TX = {
  brand: { en: 'APERTO PLATFORM', pt: 'PLATAFORMA APERTO' },
  newJob: { en: 'New job', pt: 'Novo trabalho' },
  job: { en: ['Built-in kitchen shelves', 'Solid oak, fitted to the wall', 'Finished properly'], pt: ['Prateleiras de cozinha embutidas', 'Carvalho maciço, à medida da parede', 'Bem acabado'] },
  post: { en: 'Post', pt: 'Publicar' }, posted: { en: 'Posted', pt: 'Publicado' },
  jobs: { en: 'Jobs', pt: 'Trabalhos' },
  others: { en: ['Garden wall in stone', 'New roof, timber frame', 'Built-in kitchen shelves'], pt: ['Muro de jardim em pedra', 'Telhado novo, estrutura em madeira', 'Prateleiras de cozinha embutidas'] },
  client: { en: 'Client', pt: 'Cliente' }, craft: { en: 'Craftsman', pt: 'Artesão' },
  common: { en: 'Common ground', pt: 'Entendimento' },
  agreed: { en: 'Agreed', pt: 'Acordo' },
  vault: { en: 'Protected account', pt: 'Conta protegida' }, held: { en: 'Held until the job is done', pt: 'Guardado até o trabalho estar feito' },
  t1: { en: 'The craftsman', pt: 'O artesão' }, t1b: { en: 'works knowing the money is there', pt: 'trabalha sabendo que o dinheiro está lá' },
  t2: { en: 'The client', pt: 'O cliente' }, t2b: { en: 'knows the job will be finished properly', pt: 'sabe que o trabalho vai ser bem acabado' },
  trust: { en: 'Trust on both sides', pt: 'Confiança dos dois lados' },
  done: { en: 'Job done', pt: 'Trabalho feito' }, released: { en: 'Money released', pt: 'Dinheiro libertado' },
  hand: { en: 'The handshake is worth something.', pt: 'O aperto de mão vale alguma coisa.' },
  ch2: { en: 'Cheap help vs. a real craftsman', pt: 'Ajuda barata vs. um verdadeiro artesão' },
  cheap: { en: 'Cheap help', pt: 'Ajuda barata' }, real: { en: 'Real craftsman', pt: 'Verdadeiro artesão' },
  poor: { en: 'A poor job, done again', pt: 'Um trabalho fraco, feito outra vez' },
  lost: { en: ['Money', 'Time', 'Energy', 'Material'], pt: ['Dinheiro', 'Tempo', 'Energia', 'Material'] },
  good: { en: ['Knows the work', 'Faster', 'Better', 'No redoing'], pt: ['Conhece o ofício', 'Mais rápido', 'Melhor', 'Sem refazer'] },
  idle: { en: 'Clients and real craftsmen, with the money protected.', pt: 'Clientes e verdadeiros artesãos, com o dinheiro protegido.' },
  hand: { en: 'The handshake is worth something.', pt: 'O aperto de mão vale alguma coisa.' },
  end: { en: 'Quality that lasts. Value you can trust.', pt: 'Qualidade que dura. Valor em que se pode confiar.' },   // v0.9.0 PT-DRAFT
  all: { en: 'Everyone on the Platform is a real craftsman.', pt: 'Na Plataforma, todos são verdadeiros artesãos.' },
};
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const wrap = (x, text, maxW) => { const words = text.split(' '), lines = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > maxW && l) { lines.push(l); l = w; } else l = t; } if (l) lines.push(l); return lines; };
function person(x, cx, cy, s, col) { x.fillStyle = '#d9b48f'; x.beginPath(); x.arc(cx, cy - 34 * s, 22 * s, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy + 22 * s, 38 * s, 34 * s, 0, Math.PI, 0); x.fill(); }
function shield(x, cx, cy, s, fill, lock) {
  x.fillStyle = fill; x.beginPath(); x.moveTo(cx, cy - 60 * s); x.lineTo(cx + 50 * s, cy - 40 * s); x.lineTo(cx + 50 * s, cy + 4 * s); x.quadraticCurveTo(cx + 50 * s, cy + 44 * s, cx, cy + 64 * s); x.quadraticCurveTo(cx - 50 * s, cy + 44 * s, cx - 50 * s, cy + 4 * s); x.lineTo(cx - 50 * s, cy - 40 * s); x.closePath(); x.fill();
  if (lock) { x.strokeStyle = GOLD; x.lineWidth = 7 * s; x.beginPath(); x.arc(cx, cy - 8 * s, 14 * s, Math.PI, 0); x.stroke(); x.fillStyle = GOLD; rr(x, cx - 22 * s, cy - 8 * s, 44 * s, 34 * s, 6 * s); x.fill(); }
}
function coin(x, cx, cy, r) { x.fillStyle = GOLD; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = '#b8902f'; x.lineWidth = Math.max(2, r * 0.22); x.beginPath(); x.arc(cx, cy, r * 0.6, 0, 7); x.stroke(); }
function tick(x, cx, cy, s, col = GREEN) { x.strokeStyle = col; x.lineWidth = 9 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 16 * s, cy); x.lineTo(cx - 4 * s, cy + 13 * s); x.lineTo(cx + 18 * s, cy - 14 * s); x.stroke(); }
function cross(x, cx, cy, s) { x.strokeStyle = RED; x.lineWidth = 9 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 14 * s, cy - 14 * s); x.lineTo(cx + 14 * s, cy + 14 * s); x.moveTo(cx + 14 * s, cy - 14 * s); x.lineTo(cx - 14 * s, cy + 14 * s); x.stroke(); }
function hands(x, cx, cy, s) { x.fillStyle = '#d9b48f'; rr(x, cx - 70 * s, cy - 10 * s, 66 * s, 30 * s, 14 * s); x.fill(); x.fillStyle = '#c99a72'; rr(x, cx + 4 * s, cy - 10 * s, 66 * s, 30 * s, 14 * s); x.fill(); x.strokeStyle = INK; x.lineWidth = 4 * s; x.stroke(); }

export function createPlatformStory(W, o = {}) {
  const C = o.center || [-15.0, -33.0], ROT = o.rot ?? 0.67;
  const root = new THREE.Group(); root.position.set(C[0], 0, C[1]); root.rotation.y = ROT; W.scene.add(root); root.visible = false;
  let L = 'en', lastKey = '';
  // ---- board on a slim stand (all the words and icons) ----
  const BW = 1600, BH = 900, B = cvs(BW, BH), board = plane(B, 3.4, 1.9125, { depthWrite: true, transparent: false, color: 0xdedede, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); board.position.set(0, 2.02, -0.87); root.add(board);   // v0.9.0: 3.5 cm in front of the frame face (was 0.5 cm)
  const frm = bxm(3.5, 2.01, 0.05, W.M.char); frm.position.set(0, 2.02, -0.93); root.add(frm);
  [-1.45, 1.45].forEach((x) => { const l = bxm(0.05, 1.02, 0.05, W.M.char); l.position.set(x, 0.51, -0.93); root.add(l); });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.05, 40), mat(0x3a3f48, { roughness: 0.95, emissiveIntensity: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); rug.position.set(0, 0.04, 0.35); root.add(rug);   // v0.9.0: 5 cm stage, bottom 1.5 cm off the floor (was 2 mm)
  // ---- the two people (simple figures) with name tags ----
  const client = figure(W, 0x4a6fa5, 1.0), craft = figure(W, 0xc0703a, 1.0); root.add(client, craft);
  const handM = W.M.skin; const cHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), handM), kHand = cHand.clone(); client.add(cHand); craft.add(kHand);
  cHand.position.set(0.2, 0.95, 0.08); kHand.position.set(-0.2, 0.95, 0.08);
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.012), mat(0x1c1f24, { emissive: 0x9fd0ff, emissiveIntensity: 0.6 })); tablet.position.set(0.05, 1.02, 0.22); tablet.rotation.x = -0.6; client.add(tablet);
  const hammer = new THREE.Group(); craft.add(hammer); hammer.position.set(0.24, 0.95, 0.1);
  { const h = bxm(0.025, 0.32, 0.025, mat(0x6b4a2b)); h.position.y = 0.16; hammer.add(h); const hd = bxm(0.12, 0.05, 0.05, mat(0x2a2d31, { metalness: 0.6 })); hd.position.y = 0.33; hammer.add(hd); }
  // ---- the protected account: a small vault with a shield on its door ----
  const vault = new THREE.Group(); vault.position.set(0, 0, 1.05); root.add(vault);
  const vBody = bxm(0.62, 0.62, 0.62, mat(0x4a5058, { metalness: 0.55, roughness: 0.4, emissiveIntensity: 0.02 })); vBody.position.y = 0.31; vault.add(vBody);
  const door = new THREE.Group(); door.position.set(-0.29, 0.31, 0.315); vault.add(door);
  const sc = cvs(256, 256); { const x = sc.x; x.fillStyle = '#3a4048'; x.fillRect(0, 0, 256, 256); x.strokeStyle = SAND; x.lineWidth = 8; x.strokeRect(10, 10, 236, 236); shield(x, 128, 124, 1.45, NAVY, true); sc.t.needsUpdate = true; }
  const dPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshStandardMaterial({ map: sc.t, roughness: 0.5, metalness: 0.3, emissive: 0xffd27a, emissiveMap: sc.t, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); dPlate.position.set(0.29, 0, 0.03); door.add(dPlate);   // v0.9.0: 3 cm in front of the vault face (was 4 mm)
  // ---- coins: one instanced mesh ----
  const NC = 9, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.022, 18), mat(0xe8c36a, { metalness: 0.7, roughness: 0.3, emissive: 0xffc04a, emissiveIntensity: 0.25 }), NC); coins.frustumCulled = false; root.add(coins); const cd = new THREE.Object3D();
  // ---- chapter two: a redo pile beside a finished job ----
  const oak = W.M.oakTop || mat(0xc9a377), oakDull = mat(0x9c8566, { roughness: 0.9, emissiveIntensity: 0.0 });
  const pile = new THREE.Group(); pile.position.set(-1.35, 0, 0.55); root.add(pile);
  [[0, 0.03, 0, 1.1, 0.04, 0.16, 0.2, 0.0], [0.05, 0.08, 0.12, 1.0, 0.04, 0.16, -0.5, 0.06], [-0.1, 0.12, -0.1, 0.9, 0.04, 0.16, 1.1, -0.1], [0.12, 0.17, 0.02, 0.8, 0.04, 0.16, 2.2, 0.12], [-0.05, 0.22, 0.05, 0.7, 0.04, 0.16, -1.3, 0.2]].forEach(([x, y, z, w, h, d, ry, rz]) => { const m = bxm(w, h, d, oakDull); m.position.set(x, y, z); m.rotation.set(0, ry, rz); pile.add(m); });
  { const s = new THREE.Group(); s.position.set(0.25, 0, -0.35); s.rotation.set(0, -0.3, 0.16); pile.add(s); [[0, 0.45, 0, 0.04, 0.9, 0.3], [0.62, 0.38, 0, 0.04, 0.76, 0.3], [0.31, 0.32, 0, 0.66, 0.035, 0.3], [0.31, 0.62, 0, 0.66, 0.035, 0.3]].forEach(([x, y, z, w, h, d], i) => { const m = bxm(w, h, d, oakDull); m.position.set(x, y, z); if (i === 3) m.rotation.z = 0.22; s.add(m); }); }
  const job = new THREE.Group(); job.position.set(1.35, 0, 0.5); root.add(job);
  [[-0.42, 0.55, 0, 0.04, 1.1, 0.32], [0.42, 0.55, 0, 0.04, 1.1, 0.32], [0, 0.04, 0, 0.88, 0.04, 0.32], [0, 0.4, 0, 0.84, 0.035, 0.3], [0, 0.75, 0, 0.84, 0.035, 0.3], [0, 1.09, 0, 0.88, 0.04, 0.32], [0, 0.55, -0.19, 0.84, 1.08, 0.02]].forEach(([x, y, z, w, h, d]) => { const m = bxm(w, h, d, oak); m.position.set(x, y, z); job.add(m); });   // v0.9.0: back panel 3 cm behind the posts (was almost coplanar)
  [[0.25, 0.48, 0.1, 0x6f8f4e], [-0.22, 0.82, 0.08, 0xd5a85a], [0.18, 0.82, 0.08, 0x8a5a34]].forEach(([x, y, r, c]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.7, r * 1.4, 12), mat(c)); m.position.set(x, y + r * 0.7, 0.02); job.add(m); });
  const markSprite = (good) => { const c = cvs(128, 128); const x = c.x; x.fillStyle = good ? GREEN : RED; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); if (good) tick(x, 64, 66, 2.2, '#fff'); else { x.strokeStyle = '#fff'; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 40); x.lineTo(88, 88); x.moveTo(88, 40); x.lineTo(40, 88); x.stroke(); } c.t.needsUpdate = true; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.t, transparent: true, depthWrite: false })); s.scale.set(0.3, 0.3, 1); s.renderOrder = 5; return s; };
  const okS = markSprite(true), noS = markSprite(false); okS.position.set(0.3, 1.3, 0.12); okS.scale.multiplyScalar(0.72); job.add(okS); noS.position.set(0.1, 1.0, 0.12); noS.scale.multiplyScalar(0.72); pile.add(noS);   // v0.9.0: sprites 12 cm in front of the furniture (transparent, depthWrite already off)

  // ---- timing: steps follow the voice ----
  const timing = { t: [], len: [], dur: 0 };
  const retime = (lens) => { let t = 0.6; timing.t = []; timing.len = lens; lens.forEach((l) => { timing.t.push(t); t += l; }); timing.dur = t + 1.6; };
  retime(PLATFORM_SILENT_LEN);
  const st = (i) => timing.t[i] ?? 0, ln = (i) => timing.len[i] ?? 6, kOf = (T, i) => clamp((T - st(i)) / ln(i));
  const stepAt = (T) => { let i = 0; while (i < timing.t.length - 1 && T >= timing.t[i + 1]) i++; return i; };

  // ---- board pages ----
  function page(T) {
    const x = B.x, i = stepAt(T), k = kOf(T, i);
    const key = L + i + Math.round(T * 15); if (key === lastKey) return; lastKey = key;
    x.globalAlpha = 1; x.fillStyle = '#28303d'; x.fillRect(0, 0, BW, BH); x.strokeStyle = SAND; x.lineWidth = 6; x.strokeRect(14, 14, BW - 28, BH - 28);
    x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    const fadeIn = sm(k / 0.12);
    const head = (t, sub) => { x.fillStyle = SAND; x.font = '700 64px Georgia, serif'; x.fillText(t, BW / 2, 104); if (sub) { x.fillStyle = '#c9c2b4'; x.font = '500 34px Inter, system-ui, sans-serif'; x.fillText(sub, BW / 2, 152); } };
    if (i <= 4) head(TX.brand[L]); else head(TX.ch2[L]);
    x.globalAlpha = fadeIn;
    if (i === 0) {   // a job card is written and posted
      x.fillStyle = '#e9eef5'; rr(x, 420, 200, 760, 560, 34); x.fill(); x.fillStyle = '#1c1f24'; rr(x, 450, 230, 700, 500, 18); x.fill();
      x.fillStyle = CREAM; rr(x, 500, 270, 600, 360, 18); x.fill();
      x.textAlign = 'left'; x.fillStyle = COPPER; x.font = '700 46px Inter, system-ui, sans-serif'; x.fillText(TX.newJob[L], 540, 335);
      const typed = sm(seg(k, 0.12, 0.7)); TX.job[L].forEach((s, j) => { const f = clamp(typed * 3 - j); if (f <= 0) return; x.fillStyle = INK; x.font = '500 36px Inter, system-ui, sans-serif'; const cut = s.slice(0, Math.ceil(s.length * f)); x.fillText(cut, 560, 405 + j * 62); x.fillStyle = COPPER; x.beginPath(); x.arc(536, 393 + j * 62, 7, 0, 7); x.fill(); });
      const pressed = k > 0.78; x.fillStyle = pressed ? GREEN : COPPER; rr(x, 690, 650, 220, 64, 32); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 34px Inter, system-ui, sans-serif'; x.fillText(pressed ? TX.posted[L] + ' ✓' : TX.post[L], 800, 694);
      person(x, 290, 560, 1.6, NAVY); x.fillStyle = '#cfe0ff'; x.font = '700 34px Inter, system-ui, sans-serif'; x.fillText(TX.client[L], 290, 700);
    } else if (i === 1) {   // craftsmen browse the jobs, talk with the client, find common ground
      x.textAlign = 'left'; x.fillStyle = SAND; x.font = '700 38px Inter, system-ui, sans-serif'; x.fillText(TX.jobs[L], 90, 230);
      TX.others[L].forEach((s, j) => { const hl = j === 2 && k > 0.25; x.fillStyle = hl ? CREAM : '#3a404a'; rr(x, 80, 255 + j * 120, 560, 96, 18); x.fill(); x.fillStyle = hl ? INK : '#d6d1c6'; x.font = '600 32px Inter, system-ui, sans-serif'; x.fillText(s, 110, 314 + j * 120); });
      [0, 1, 2].forEach((j) => { const px = 700 + j * 70, py = 290 + ((j * 97 + Math.floor(k * 8)) % 3) * 120; person(x, px, py + 30, 0.7, '#8a6a4a'); });
      const vk = sm(seg(k, 0.35, 0.8)), cx1 = lerp(1010, 1090, vk), cx2 = lerp(1430, 1350, vk);
      x.globalAlpha = fadeIn * 0.85; x.fillStyle = 'rgba(80,120,190,.55)'; x.beginPath(); x.arc(cx1, 470, 170, 0, 7); x.fill(); x.fillStyle = 'rgba(200,120,60,.55)'; x.beginPath(); x.arc(cx2, 470, 170, 0, 7); x.fill(); x.globalAlpha = fadeIn;
      x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 34px Inter, system-ui, sans-serif'; x.fillText(TX.client[L], cx1 - 60, 360); x.fillText(TX.craft[L], cx2 + 60, 360);
      if (vk > 0.6) { x.globalAlpha = fadeIn * sm(seg(vk, 0.6, 1)); x.fillStyle = '#fff6e0'; x.font = '700 36px Inter, system-ui, sans-serif'; x.fillText(TX.common[L], 1220, 480); tick(x, 1220, 530, 1.4, '#9be28a'); x.globalAlpha = fadeIn; }
      const bub = (bx, by, flip) => { x.fillStyle = '#fff'; rr(x, bx, by, 120, 70, 30); x.fill(); x.beginPath(); x.moveTo(bx + (flip ? 90 : 30), by + 68); x.lineTo(bx + (flip ? 100 : 20), by + 96); x.lineTo(bx + (flip ? 70 : 50), by + 68); x.fill(); x.fillStyle = INK; [0, 1, 2].forEach((d) => { x.beginPath(); x.arc(bx + 36 + d * 24, by + 36, 7, 0, 7); x.fill(); }); };
      const ph = Math.floor(k * 6); if (ph % 2 === 0) bub(960, 660, false); else bub(1360, 660, true);
    } else if (i === 2) {   // agreed: the money goes into the protected account and is held
      hands(x, 420, 470, 2.2); x.fillStyle = '#fff'; x.font = '700 40px Inter, system-ui, sans-serif'; x.fillText(TX.agreed[L] + ' ✓', 420, 600);
      const ck = sm(seg(k, 0.28, 0.68)); for (let j = 0; j < 5; j++) { const u = clamp(ck * 1.6 - j * 0.15); if (u <= 0 || u >= 1) continue; const px = lerp(560, 1080, u), py = 470 - Math.sin(u * Math.PI) * 170; coin(x, px, py, 26); }
      const lk = k > 0.68; shield(x, 1150, 470, 2.2, lk ? NAVY : '#46506a', lk); 
      x.fillStyle = SAND; x.font = '700 42px Inter, system-ui, sans-serif'; x.fillText(TX.vault[L], 1150, 680); x.fillStyle = '#c9c2b4'; x.font = '500 32px Inter, system-ui, sans-serif'; x.fillText(TX.held[L], 1150, 728);
    } else if (i === 3) {   // trust on both sides
      shield(x, 800, 440, 1.5, NAVY, true);
      const half = (cx, t, b, col, a) => { x.globalAlpha = fadeIn * a; person(x, cx, 380, 1.5, col); x.fillStyle = '#fff'; x.font = '700 40px Inter, system-ui, sans-serif'; x.fillText(t, cx, 520); x.fillStyle = '#d6d1c6'; x.font = '500 32px Inter, system-ui, sans-serif'; wrap(x, b, 440).forEach((s, j) => x.fillText(s, cx, 568 + j * 42)); if (a > 0.95) tick(x, cx, 680, 1.5, '#9be28a'); };
      half(330, TX.t1[L], TX.t1b[L], COPPER, sm(seg(k, 0.05, 0.3))); half(1270, TX.t2[L], TX.t2b[L], NAVY, sm(seg(k, 0.4, 0.65)));
      x.globalAlpha = fadeIn * sm(seg(k, 0.7, 0.9)); x.strokeStyle = SAND; x.lineWidth = 8; x.beginPath(); x.moveTo(470, 300); x.quadraticCurveTo(800, 170, 1130, 300); x.stroke(); x.fillStyle = SAND; x.font = 'italic 700 48px Georgia, serif'; x.fillText(TX.trust[L], 800, 790);
    } else if (i === 4) {   // done: the money is released
      x.textAlign = 'left'; x.fillStyle = CREAM; rr(x, 140, 260, 520, 120, 24); x.fill(); tick(x, 210, 322, 1.6); x.fillStyle = INK; x.font = '700 44px Inter, system-ui, sans-serif'; x.fillText(TX.done[L], 260, 336);
      x.textAlign = 'center'; const op = sm(seg(k, 0.15, 0.4)); shield(x, 800, 470, 2.0, NAVY, op < 0.5);
      const ck = sm(seg(k, 0.35, 0.8)); for (let j = 0; j < 5; j++) { const u = clamp(ck * 1.6 - j * 0.15); if (u <= 0 || u >= 1) continue; coin(x, lerp(880, 1300, u), 470 - Math.sin(u * Math.PI) * 150, 26); }
      person(x, 1330, 520, 1.5, COPPER); x.fillStyle = '#ffd2a8'; x.font = '700 34px Inter, system-ui, sans-serif'; x.fillText(TX.craft[L], 1330, 640); if (ck >= 1) { x.fillStyle = '#fff'; x.fillText(TX.released[L] + ' ✓', 1330, 690); }
      x.globalAlpha = fadeIn * sm(seg(k, 0.6, 0.85)); hands(x, 420, 560, 1.6); x.fillStyle = SAND; x.font = 'italic 700 50px Georgia, serif'; x.fillText(TX.hand[L], BW / 2, 800);
    } else {   // chapter two: cheap help vs a real craftsman, then everyone is a real craftsman
      const colL = 420, colR = 1180, a6 = i >= 5 ? 1 : 0, a7 = i >= 6 ? (i === 6 ? sm(seg(k, 0, 0.15)) : 1) : 0;
      if (i === 7) { x.globalAlpha = 1; x.fillStyle = '#28303d'; x.fillRect(30, 180, BW - 60, BH - 210); x.globalAlpha = fadeIn; hands(x, 800, 420, 2.6); x.fillStyle = '#fff'; x.font = '700 56px Georgia, serif'; wrap(x, TX.all[L], 1300).forEach((s, j) => x.fillText(s, 800, 600 + j * 70)); x.fillStyle = SAND; x.font = 'italic 600 40px Georgia, serif'; x.fillText(TX.hand[L], 800, 790); return void (B.t.needsUpdate = true); }
      x.globalAlpha = a6 * fadeIn; x.fillStyle = 'rgba(192,57,43,.16)'; rr(x, 70, 190, 700, 650, 26); x.fill(); x.fillStyle = '#ff9a8a'; x.font = '700 46px Inter, system-ui, sans-serif'; x.fillText(TX.cheap[L], colL, 255);
      x.fillStyle = '#e6dfd2'; x.font = '600 34px Inter, system-ui, sans-serif'; x.fillText(TX.poor[L], colL, 315); cross(x, colL, 370, 1.4);
      const kk = i === 5 ? k : 1; TX.lost[L].forEach((s, j) => { const f = sm(seg(kk, 0.3 + j * 0.12, 0.42 + j * 0.12)); if (f <= 0) return; x.globalAlpha = a6 * fadeIn * f; const yy = 450 + j * 92; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '600 38px Inter, system-ui, sans-serif'; x.fillText(s, colL - 150, yy + 12); x.fillStyle = RED; x.beginPath(); x.moveTo(colL + 150, yy + 22); x.lineTo(colL + 130, yy - 4); x.lineTo(colL + 170, yy - 4); x.closePath(); x.fill(); x.fillRect(colL + 144, yy - 34, 12, 32); x.textAlign = 'center'; });
      x.globalAlpha = (i >= 6 ? a7 : 0.35) * (i === 5 ? fadeIn : 1); x.fillStyle = 'rgba(63,122,58,.2)'; rr(x, 830, 190, 700, 650, 26); x.fill(); x.fillStyle = '#9be28a'; x.font = '700 46px Inter, system-ui, sans-serif'; x.fillText(TX.real[L], colR, 255);
      if (i >= 6) { const kg = i === 6 ? k : 1; TX.good[L].forEach((s, j) => { const f = sm(seg(kg, 0.12 + j * 0.12, 0.24 + j * 0.12)); if (f <= 0) return; x.globalAlpha = f; const yy = 340 + j * 92; tick(x, colR - 150, yy, 1.3, '#9be28a'); x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '600 38px Inter, system-ui, sans-serif'; x.fillText(s, colR - 110, yy + 13); x.textAlign = 'center'; });
        const fe = sm(seg(kg, 0.68, 0.86)); if (fe > 0) { x.globalAlpha = fe; x.fillStyle = SAND; x.font = 'italic 700 40px Georgia, serif'; wrap(x, TX.end[L], 640).forEach((s, j) => x.fillText(s, colR, 740 + j * 48)); } }
    }
    x.globalAlpha = 1; B.t.needsUpdate = true;
  }

  // ---- 3D: people, vault, coins, the redo pile and the finished job ----
  const P0 = { c: [-1.55, 0.45], k: [2.6, 0.2] };
  const coinArc = (u, a, b, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * h, lerp(a[2], b[2], u)];
  function place3D(T) {
    const i = stepAt(T), k = kOf(T, i), ch1 = i <= 4;
    const fig = ch1 ? 1 : 1 - sm(seg(T, st(5), st(5) + 0.9)), parts = ch1 ? 0 : sm(seg(T, st(5) + 0.4, st(5) + 1.4));
    // client: posts on the tablet, then comes to the middle to agree; craftsman walks in, agrees, goes to work, comes back
    let cx = P0.c[0], kx = P0.k[0], kz = P0.k[1];
    if (i >= 1) kx = lerp(P0.k[0], 1.55, sm(seg(T, st(1) + 0.3, st(1) + ln(1) * 0.55)));
    if (i === 2) { const m = sm(seg(T, st(2), st(2) + ln(2) * 0.25)); cx = lerp(P0.c[0], -0.42, m); kx = lerp(1.55, 0.42, m); }
    if (i === 3) { cx = lerp(-0.42, -1.55, sm(seg(T, st(3), st(3) + 1.2))); kx = lerp(0.42, 1.0, sm(seg(T, st(3), st(3) + 1.2))); kz = lerp(0.2, -0.25, sm(seg(T, st(3), st(3) + 1.2))); }
    if (i >= 4) { const m = sm(seg(T, st(4) + ln(4) * 0.55, st(4) + ln(4) * 0.8)); cx = lerp(-1.55, -0.42, m); kx = lerp(1.0, 0.42, m); kz = lerp(-0.25, 0.2, m); }
    // phones (portrait): the stage is narrower, so the people stand closer to the middle; off-stage positions keep their offset
    const PX = typeof innerWidth !== 'undefined' && innerWidth < 700 ? 0.6 : 1, sx = (x) => Math.abs(x) <= 1.6 ? x * PX : Math.sign(x) * (1.6 * PX + Math.abs(x) - 1.6);
    cx = sx(cx); kx = sx(kx);
    client.position.set(cx, 0, 0.45); craft.position.set(kx, 0, kz);
    client.rotation.y = i === 0 ? 0.2 : (i === 2 || i === 4) ? Math.PI / 2 : 0.35; craft.rotation.y = i === 3 ? -2.4 : (i === 1 && kx > 1.6) ? -1.3 : -Math.PI / 2;
    const bob = (s) => Math.abs(Math.sin(T * 6 + s)) * 0.025; client.position.y = i === 2 && k < 0.25 ? bob(0) : 0; craft.position.y = (i === 1 && k < 0.55) || (i === 2 && k < 0.25) ? bob(1) : 0;
    [client, craft].forEach((f) => { f.visible = fig > 0.02; f.scale.setScalar(Math.max(0.001, fig)); });
    const shake = (i === 2 && k > 0.22 && k < 0.5) || (i === 4 && k > 0.8); const hy = 0.95 + (shake ? Math.sin(T * 14) * 0.03 : 0);
    cHand.position.set(shake ? 0.32 : 0.2, hy, shake ? 0.0 : 0.08); kHand.position.set(shake ? 0.32 : 0.2, hy, shake ? 0.0 : 0.08);   // both rotate to face each other, so +x local reaches the other person
    tablet.visible = i <= 1; hammer.visible = i === 3; hammer.rotation.z = i === 3 ? -0.4 - Math.max(0, Math.sin(T * 5)) * 0.9 : 0;
    // vault: closed and glowing while it holds the money, opens at the release
    vault.visible = fig > 0.02; vault.scale.setScalar(Math.max(0.001, fig));
    const open = i === 4 ? sm(seg(k, 0.15, 0.4)) : 0; door.rotation.y = -open * 1.6;
    const holding = (i === 2 && k > 0.68) || i === 3 || (i === 4 && k < 0.4); dPlate.material.emissiveIntensity = holding ? 0.45 + 0.2 * Math.sin(T * 3) : 0.12;
    // coins: client -> vault (step 3), vault -> craftsman (step 5); while held they sit in the vault, unseen
    const cHandW = [cx + 0.3, 1.0, 0.45], vIn = [0, 0.45, 1.05], kHandW = [kx - 0.3, 1.0, kz];
    for (let j = 0; j < NC; j++) {
      let p = null;
      if (i === 2) { const u = clamp(sm(seg(k, 0.4, 0.75)) * 1.7 - j * 0.08); if (u > 0 && u < 1) p = coinArc(u, cHandW, vIn, 0.55); }
      if (i === 4) { const u = clamp(sm(seg(k, 0.4, 0.75)) * 1.7 - j * 0.08); if (u > 0 && u < 1) p = coinArc(u, vIn, kHandW, 0.55); }
      if (p && fig > 0.02) { cd.position.set(p[0], p[1], p[2]); cd.rotation.set(Math.PI / 2 * 0.6, T * 4 + j, 0); cd.scale.setScalar(1); } else { cd.position.set(0, -5, 0); cd.scale.setScalar(0.001); }
      cd.updateMatrix(); coins.setMatrixAt(j, cd.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
    // chapter two
    pile.visible = parts > 0.02; pile.scale.setScalar(Math.max(0.001, parts)); noS.visible = i >= 5 && i < 7;
    const jv = i === 4 ? sm(seg(k, 0.0, 0.2)) * (1 - 0) : parts * (i >= 6 ? 1 : 0.55);   // the finished job appears (no making-of) when the work is done
    job.visible = jv > 0.02; job.scale.setScalar(Math.max(0.001, i === 4 ? jv * 0.8 : jv)); job.position.set((i === 4 ? 1.65 : 1.35) * PX, 0, i === 4 ? -0.45 : 0.5); okS.visible = (i === 4 && k > 0.2) || i >= 6;
    pile.position.x = -1.35 * PX; pile.visible = pile.visible && i <= 6; if (i === 7) { job.position.set(0, 0, 0.6); }
  }
  let lastOn = false;
  function apply(T) {
    const on = T > 0 && T < timing.dur - 0.05; root.visible = on;
    if (on && !lastOn) lastKey = '';
    lastOn = on; if (!on) return;
    page(T); place3D(T);
  }
  // camera keys (local): [x, y, z, lookX, lookY, lookZ, fov]
  const KEYS = [
    [-0.5, 1.75, 4.1, -0.4, 1.57, -0.4, 48],  // 0 the client posts a job
    [0.2, 1.8, 4.6, 0.1, 1.52, -0.3, 50],      // 1 browse, talk, common ground
    [0.1, 1.7, 4.2, 0, 1.37, -0.1, 48],     // 2 agree; the money goes into the protected account
    [0, 1.85, 4.8, 0, 1.52, -0.3, 50],     // 3 trust on both sides
    [0.3, 1.75, 4.3, 0.2, 1.42, -0.2, 48],     // 4 the work is done, the money is released
    [-0.4, 1.8, 4.5, -0.5, 1.37, -0.2, 49],   // 5 cheap help: the redo pile
    [0.4, 1.8, 4.5, 0.5, 1.37, -0.2, 49],     // 6 the real craftsman: the finished job
    [0, 1.85, 4.9, 0, 1.57, -0.3, 50],    // 7 everyone on the Platform is a real craftsman
  ];
  const hermite = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1; };
  function path(T) {
    const D = timing.dur, kn = [0, ...timing.t.map((t, i) => t + timing.len[i] * 0.35), D], kv = [KEYS[0], ...KEYS, KEYS[KEYS.length - 1]];
    let i = 0; while (i < kn.length - 2 && T > kn[i + 1]) i++;
    const u = sm(clamp((T - kn[i]) / (kn[i + 1] - kn[i] || 1))), out = [];
    for (let q = 0; q < 7; q++) out.push(hermite(kv[i][q], kv[i + 1][q], 0, 0, u));
    const portrait = typeof innerWidth !== 'undefined' && innerWidth < 700, back = portrait ? 1.22 : 1;   // phones: step back a little so the board fits
    const px = portrait ? 0.4 : 1;   // phones: the narrower stage sits in the middle, so the camera does not slide sideways as far
    const pos = root.localToWorld(V(out[0] * px, out[1] + (portrait ? 0.15 : 0), out[2] * back)), look = root.localToWorld(V(out[3] * px, out[4], out[5]));
    return { pos, look, fov: portrait ? 34 : out[6] };
  }
  function setTiming({ voice, lang, caps } = {}) {
    const list = caps || api.caps || [];
    const lens = PLATFORM_SILENT_LEN.map((base, i) => { const c = list[i]; const spoken = voice && c && c.audioSec && c.audioSec[lang || 'en']; return spoken ? Math.max(base * 0.85, spoken + VOICE_BEAT) : base; });
    retime(lens); list.forEach((c, i) => { if (timing.t[i] != null) c.t = timing.t[i]; }); return timing.dur;
  }
  function endPose() { return { pos: root.localToWorld(V(0.2, 1.7, 4.4)).setY(1.7), look: root.localToWorld(V(0, 1.4, -0.4)) }; }
  // v0.8.8: while nobody runs the story, the stage stands ready in the room: the handshake beside the finished job, a title page on the board
  let idleOn = false, idleL = '';
  function idle(on) {
    if (lastOn) return;
    if (on === idleOn && (!on || idleL === L)) return; idleOn = on; root.visible = on; if (!on) return; idleL = L;
    place3D(timing.t[4] + timing.len[4] * 0.95);
    const x = B.x; x.globalAlpha = 1; x.fillStyle = '#28303d'; x.fillRect(0, 0, BW, BH); x.strokeStyle = SAND; x.lineWidth = 6; x.strokeRect(14, 14, BW - 28, BH - 28);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = SAND; x.font = '700 92px Georgia, serif'; x.fillText(TX.brand[L], BW / 2, 330);
    x.fillStyle = '#fff'; x.font = '500 50px Inter, system-ui, sans-serif'; wrap(x, TX.idle[L], 1250).forEach((t, j) => x.fillText(t, BW / 2, 470 + j * 64));
    x.fillStyle = SAND; x.font = 'italic 700 46px Georgia, serif'; x.fillText(TX.hand[L], BW / 2, 690); B.t.needsUpdate = true; lastKey = '';
  }
  const api = { root, apply, path, setTiming, endPose, timing, caps: null, setLang(l) { L = l === 'pt' ? 'pt' : 'en'; lastKey = ''; }, end() { root.visible = false; lastOn = false; idleOn = false; }, idle, state: () => ({ step: null, L }) };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: () => {} });
  api.stepAt = stepAt;
  return api;
}
