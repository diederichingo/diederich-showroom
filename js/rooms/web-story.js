// v0.9.3 (draft, AP-27): "How a website is built" — the Websites room story now plays on the BIG SCREEN on the wall (not on the table).
// Six steps, as Tom tells them: 1 get to know the customer · 2 what is offered (service or product) · 3 the market · 4 design (on the computer)
// · 5 build in close contact with the customer · 6 deliver a perfect fit, into the new century. Aperto Plaza itself is the example:
// ideas and a sketch, the real floor plan from the data files, real pictures of the real rooms building up, and at the end the flat 2D page
// opens like a door into the 3D Plaza. Everything is a 2D canvas shown on ONE plane (no extra draw calls); steps follow the voice (setTiming).
import * as THREE from 'three';
import { DATA_ROOMS } from '../engine/adapter-legacy.js?v=0.9.13';
import { clamp, sm, seg, V, lerp, back } from '../storykit.js?v=0.9.13';

export const WEB_LEN = [9, 8, 9, 10, 10, 9, 13, 9];     // silent length of each caption beat (seconds); with voice: clip + 1 s
const VOICE_BEAT = 1.0;
const SW = 1280, SH = 720, CH = 960, OY = 46;   // canvas 1280x960 (4:3: a tall screen fills a phone held upright); the 720-high scenes sit between a header and a footer
const STEP_OF = [0, 1, 2, 3, 4, 5, 5, 5];               // caption beat -> step 1..6 (step 6 has three beats: deliver, fifteen years, proof)
const INK = '#161b21', PANEL = '#232a32', CREAM = '#f6f1e6', COPPER = '#c9814b', SAND = '#e7c9a8', BLUE = '#5f8fbf', GREEN = '#78b872', GLASS = '#9fd0ff', GOLD = '#f0c46a';
const FONT = 'Inter, system-ui, sans-serif', SERIF = 'Georgia, serif';
const TX = {
  brand: { en: 'APERTO PLAZA', pt: 'APERTO PLAZA' },
  titles: {
    en: ['Get to know the customer', 'What is offered', 'The market', 'Design', 'Build it together', 'A perfect fit'],
    pt: ['Conhecer o cliente', 'O que se oferece', 'O mercado', 'O desenho', 'Construir em conjunto', 'À medida'],
  },
  century: { en: 'The new century', pt: 'O novo século' }, deliv: { en: 'Delivered', pt: 'Entregue' },
  idleTitle: { en: 'How Aperto Plaza was built', pt: 'Como o Aperto Plaza foi construído' },
  idleSub: { en: 'Press “Start the process”', pt: 'Carregue em «Começar o processo»' },
  q1: { en: 'What do you want?', pt: 'O que quer?' }, a1: { en: 'A place that shows our work.', pt: 'Um lugar que mostra o nosso trabalho.' },
  q2: { en: 'What should the company stand for?', pt: 'O que deve a empresa representar?' }, a2: { en: 'Trust. Quality that lasts.', pt: 'Confiança. Qualidade que dura.' },
  n1: { en: ['What they', 'want'], pt: ['O que', 'querem'] }, n2: { en: ['What it', 'stands for'], pt: ['O que', 'representa'] },
  sk: { en: 'first sketch', pt: 'primeiro esboço' },
  lane: { en: ['A service', 'A product'], pt: ['Um serviço', 'Um produto'] },
  cards: { en: [['House design and 3D', 'Digger work, with an operator', 'Websites and apps'], ['Welded frames', 'Copper work', 'Forged pieces']],
           pt: [['Desenho de casas e 3D', 'Escavadora, com operador', 'Sítios web e aplicações'], ['Estruturas soldadas', 'Trabalho em cobre', 'Peças forjadas']] },
  who: { en: 'Who is it for?', pt: 'Para quem é?' },
  tags: { en: ['Families building a home', 'Landowners', 'Small businesses'], pt: ['Famílias que constroem casa', 'Donos de terrenos', 'Pequenos negócios'] },
  onpc: { en: 'On the computer…', pt: 'No computador…' },
  palette: { en: ['White and silver', 'Glass', 'Warm light', 'Living green'], pt: ['Branco e prata', 'Vidro', 'Luz quente', 'Verde vivo'] },
  layout: { en: 'Layout', pt: 'Estrutura' }, look: { en: 'The look', pt: 'O aspeto' },
  chat: { en: ['Can it feel warmer?', 'Done. Have a look.', 'Can people see it on a phone?', 'Yes. Any phone.'], pt: ['Pode ficar mais quente?', 'Feito. Veja.', 'Dá para ver no telemóvel?', 'Dá. Em qualquer um.'] },
  built: { en: 'Rooms built', pt: 'Divisões feitas' },
  fit: { en: 'A perfect fit', pt: 'À medida' },
  check: { en: ['What you want', 'What you offer', 'Who it is for', 'Looks like you'], pt: ['O que quer', 'O que oferece', 'Para quem é', 'Com a sua cara'] },
  years: { en: '15 years ago', pt: 'Há 15 anos' }, yearsB: { en: 'just an idea', pt: 'só uma ideia' }, today: { en: 'Today', pt: 'Hoje' }, todayB: { en: 'it works', pt: 'funciona' },
  flat: { en: ['Home', 'About', 'Contact'], pt: ['Início', 'Sobre', 'Contacto'] },
  final: { en: 'A website you walk into.', pt: 'Um sítio web em que se entra.' },
  tile: { en: ['Reception', 'House process', 'Workshop', 'Aperto Platform'], pt: ['Receção', 'Processo da casa', 'Oficina', 'Plataforma Aperto'] },
};
const IMG_NAMES = ['exterior', 'reception', 'hall', 'workshop', 'platform', 'nursery'];
const rnd = (i) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const e3 = (x) => 1 - Math.pow(1 - clamp(x), 3);
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
function wrap(x, text, maxW) { const words = text.split(' '), lines = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > maxW && l) { lines.push(l); l = w; } else l = t; } if (l) lines.push(l); return lines; }
function text(x, s, px, py, size, col, o = {}) { x.font = `${o.w || 600} ${o.i ? 'italic ' : ''}${size}px ${o.f || FONT}`; x.fillStyle = col; x.textAlign = o.a || 'left'; x.textBaseline = o.b || 'alphabetic'; x.fillText(s, px, py); }
function person(x, cx, cy, s, col) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, 40 * s, 36 * s, 0, Math.PI, 0); x.fill(); x.fillRect(cx - 40 * s, cy - 2, 80 * s, 26 * s); x.fillStyle = '#d9b48f'; x.beginPath(); x.arc(cx, cy - 56 * s, 22 * s, 0, 7); x.fill(); }
function bubble(x, cx, cy, w, h, lines, a, tail, col = '#fbf8f0', ink = INK, size = 40) {
  if (a <= 0.01) return; x.save(); x.globalAlpha = clamp(a); const s = 0.85 + 0.15 * clamp(a); x.translate(cx, cy + (1 - s) * 40); x.scale(s, s);
  x.fillStyle = col; rr(x, -w / 2, -h / 2, w, h, 26); x.fill();
  if (tail) { x.beginPath(); x.moveTo(tail[0] * 40 - 22, h / 2 - 2); x.lineTo(tail[0] * 40, h / 2 + 34); x.lineTo(tail[0] * 40 + 24, h / 2 - 2); x.closePath(); x.fill(); }
  x.font = `700 ${size}px ${FONT}`; x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ls = Array.isArray(lines) ? lines : wrap(x, lines, w - 40); ls.forEach((t, j) => x.fillText(t, 0, (j - (ls.length - 1) / 2) * (size + 6))); x.restore();
}
function trace(x, pts, k, col, w, dx = 0, dy = 0, wob = 0) {
  if (k <= 0) return; let tot = 0; const ls = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); tot += l; }
  let rem = tot * clamp(k); x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
  const P = (p, j) => [p[0] + dx + (wob ? Math.sin(j * 1.7 + p[1] * 0.05) * wob : 0), p[1] + dy + (wob ? Math.cos(j * 2.3 + p[0] * 0.05) * wob : 0)];
  let q = P(pts[0], 0); x.moveTo(q[0], q[1]);
  for (let i = 1; i < pts.length; i++) { if (rem >= ls[i - 1]) { q = P(pts[i], i); x.lineTo(q[0], q[1]); rem -= ls[i - 1]; } else { const f = rem / ls[i - 1], a = P(pts[i - 1], i - 1), b = P(pts[i], i); x.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); break; } }
  x.stroke();
}
const arc = (cx, cy, r, a0, a1, n = 20) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + (a1 - a0) * i / n) * r, cy + Math.sin(a0 + (a1 - a0) * i / n) * r]);

// ---------- the real rooms, from the data files (floor plan) ----------
const PLAN_IDS = ['platform', 'hall', 'reception', 'nursery', 'abundia', 'websites', 'workshop', 'days', 'work'];
function planRooms() {
  return PLAN_IDS.map((id) => DATA_ROOMS.find((r) => r.id === id)).filter(Boolean).map((r) => ({ id: r.id, box: r.box, col: r.color, tag: r.tag }));
}

// ---------- pictures: real Plaza screens, loaded once (with a line-art "wireframe" of each made in the page) ----------
function makeWire(im) {
  const w = 480, h = 270, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), s = d.data, L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = s[i * 4] * 0.3 + s[i * 4 + 1] * 0.59 + s[i * 4 + 2] * 0.11;
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
    const i = y * w + xx, gx = -L[i - w - 1] - 2 * L[i - 1] - L[i + w - 1] + L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1], gy = -L[i - w - 1] - 2 * L[i - w] - L[i - w + 1] + L[i + w - 1] + 2 * L[i + w] + L[i + w + 1];
    const m = Math.min(1, Math.hypot(gx, gy) / 160), o = i * 4; s[o] = 24 + 120 * m; s[o + 1] = 40 + 190 * m; s[o + 2] = 60 + 195 * m; s[o + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
function cover(x, src, dx, dy, dw, dh, zoom = 1, fx = 0.5, fy = 0.5) {
  const sw0 = src.width || src.naturalWidth, sh0 = src.height || src.naturalHeight; let sw = sw0, sh = sh0;
  if (sw / sh > dw / dh) sw = sh * dw / dh; else sh = sw * dh / dw; sw /= zoom; sh /= zoom;
  const sx = (sw0 - sw) * fx, sy = (sh0 - sh) * fy; x.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
}

export function createWebScreen({ phone } = {}) {
  const canvas = document.createElement('canvas'); const scale = phone ? 0.8 : 1; canvas.width = Math.round(SW * scale); canvas.height = Math.round(CH * scale);
  const x = canvas.getContext('2d'); const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const imgs = {}; let primed = false, L = 'pt', running = false, lastKey = '', plan = null, pageCache = null, pageL = '';
  const api = { canvas, tex, running: () => running };
  api.prime = () => { if (primed) return; primed = true; IMG_NAMES.forEach((n) => { const im = new Image(); im.onload = () => { imgs[n] = { im, wire: makeWire(im) }; lastKey = ''; if (!running) api.paintIdle(); }; im.src = new URL('../../assets/story-web/' + n + '.jpg', import.meta.url).href; }); };
  const I = (n) => imgs[n];
  const begin = () => { x.setTransform(scale, 0, 0, scale, 0, 0); x.globalAlpha = 1; x.textBaseline = 'alphabetic'; };
  const bg = () => { const g = x.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#222a33'); g.addColorStop(1, '#131820'); x.fillStyle = g; x.fillRect(0, 0, SW, CH); };
  const SHORT = { en: ['Customer', 'Offer', 'Market', 'Design', 'Build', 'Fit'], pt: ['Cliente', 'Oferta', 'Mercado', 'Desenho', 'Obra', 'À medida'] };
  function chrome(step, tl, beat, alpha = 1, prog = 0) {
    x.save(); x.globalAlpha = alpha;
    x.fillStyle = 'rgba(0,0,0,0.32)'; x.fillRect(0, 0, SW, 130); x.fillStyle = COPPER; x.fillRect(0, 128, SW, 3);
    x.fillStyle = COPPER; x.beginPath(); x.arc(70, 66, 40, 0, 7); x.fill(); text(x, String(step + 1), 70, 68, 52, '#fff', { a: 'center', b: 'middle', w: 800 });
    text(x, beat >= 6 ? TX.century[L] : TX.titles[L][step], 132, 66, 66, CREAM, { b: 'middle', w: 700, f: SERIF });
    x.fillStyle = 'rgba(0,0,0,0.32)'; x.fillRect(0, 800, SW, CH - 800);
    for (let i = 0; i < 6; i++) { const sx = 30 + i * 206, f = i < step ? 1 : i === step ? prog : 0;
      x.fillStyle = 'rgba(255,255,255,0.18)'; rr(x, sx, 836, 190, 14, 7); x.fill(); if (f > 0) { x.fillStyle = COPPER; rr(x, sx, 836, Math.max(14, 190 * f), 14, 7); x.fill(); }
      text(x, `${i + 1}  ${SHORT[L][i]}`, sx + 95, 896, 36, i === step ? CREAM : 'rgba(255,255,255,0.45)', { a: 'center', w: i === step ? 800 : 600 }); }
    text(x, TX.brand[L], 640, 944, 24, SAND, { a: 'center', w: 700 });
    x.restore();
    if (tl < 0.45) { x.fillStyle = `rgba(19,24,32,${1 - sm(tl / 0.45)})`; x.fillRect(0, 131, SW, 669); }
  }
  // ----- step 1: customer + ideas + sketch -----
  function s1(k) {
    x.fillStyle = '#1b2128'; x.fillRect(0, 600, SW, 120);
    x.fillStyle = '#7a5a3c'; rr(x, 238, 520, 150, 16, 6); x.fill(); x.fillRect(262, 536, 10, 70); x.fillRect(354, 536, 10, 70);
    person(x, 150, 500, 1.6, '#4a6fa5'); person(x, 480, 500, 1.6, COPPER);
    const win = (a, b) => sm(seg(k, a, a + 0.05)) * (1 - sm(seg(k, b, b + 0.05)));
    bubble(x, 330, 300, 470, 120, TX.q1[L], win(0.04, 0.28), [3.3], '#f6e3cf');
    bubble(x, 250, 290, 440, 150, TX.a1[L], win(0.27, 0.50), [-1.8], '#dce8f8');
    bubble(x, 330, 280, 520, 150, TX.q2[L], win(0.49, 0.70), [3.3], '#f6e3cf');
    bubble(x, 250, 280, 440, 150, TX.a2[L], sm(seg(k, 0.69, 0.74)), [-1.8], '#dce8f8');
    // cork board with notes
    x.fillStyle = '#8a6a48'; rr(x, 690, 100, 530, 220, 16); x.fill(); x.strokeStyle = '#5d4630'; x.lineWidth = 6; rr(x, 690, 100, 530, 220, 16); x.stroke();
    const note = (cx, cy, rot, a, lines, col) => { if (a <= 0.01) return; x.save(); x.translate(cx, cy - (1 - e3(a)) * 80); x.rotate(rot); x.globalAlpha = clamp(a * 2); x.fillStyle = col; x.fillRect(-110, -78, 220, 156); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(-110, 62, 220, 16);
      x.fillStyle = '#c8302a'; x.beginPath(); x.arc(0, -66, 9, 0, 7); x.fill(); lines.forEach((t, j) => text(x, t, 0, -10 + j * 46, 40, '#3b2f12', { a: 'center', w: 800 })); x.restore(); };
    note(840, 215, -0.06, seg(k, 0.30, 0.42), TX.n1[L], '#f6d968'); note(1070, 215, 0.05, seg(k, 0.72, 0.84), TX.n2[L], '#f3b9a3');
    // paper with a hand sketch of the Plaza idea
    const pa = sm(seg(k, 0.40, 0.52)); if (pa > 0.01) {
      x.save(); x.translate(0, (1 - pa) * 60); x.globalAlpha = pa; x.fillStyle = '#f7f3ea'; rr(x, 700, 345, 510, 330, 8); x.fill(); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(700, 665, 510, 10);
      const sk = (a, b) => clamp((seg(k, 0.46, 0.98) - a) / (b - a)); const ink = '#2c3036', ox = 700, oy = 345;
      trace(x, [[40, 270], [470, 270]], sk(0, 0.1), ink, 4, ox, oy, 1.5);
      trace(x, [[90, 270], [90, 150], ...arc(255, 150, 165, Math.PI, Math.PI * 2, 16).map((p) => [p[0], p[1]]), [420, 150], [420, 270]], sk(0.08, 0.5), ink, 5, ox, oy, 2);
      trace(x, [[205, 270], [205, 200], [305, 200], [305, 270]], sk(0.5, 0.62), ink, 4, ox, oy, 1.5);
      trace(x, [[135, 175], [135, 235], [185, 235], [185, 175], [135, 175]], sk(0.62, 0.7), ink, 3, ox, oy, 1.5); trace(x, [[325, 175], [325, 235], [375, 235], [375, 175], [325, 175]], sk(0.66, 0.74), ink, 3, ox, oy, 1.5);
      trace(x, arc(50, 215, 24, 0, Math.PI * 2, 16), sk(0.72, 0.84), '#3f7a3a', 4, ox, oy, 1.5); trace(x, arc(455, 215, 24, 0, Math.PI * 2, 16), sk(0.8, 0.9), '#3f7a3a', 4, ox, oy, 1.5);
      trace(x, arc(420, 60, 24, 0, Math.PI * 2, 16), sk(0.88, 1), '#c9814b', 4, ox, oy, 1.5);
      text(x, TX.sk[L], 720, 372, 30, '#8a6a48', { i: true, w: 500, f: SERIF }); x.restore();
    }
  }
  // ----- step 2: a service or a product -----
  function s2(k) {
    const hd = sm(seg(k, 0, 0.1));
    [[70, 0], [670, 1]].forEach(([lx, li]) => { x.globalAlpha = hd; x.fillStyle = PANEL; rr(x, lx, 110, 540, 560, 22); x.fill(); x.strokeStyle = li ? COPPER : BLUE; x.lineWidth = 5; rr(x, lx, 110, 540, 560, 22); x.stroke();
      text(x, TX.lane[L][li], lx + 270, 184, 56, li ? SAND : GLASS, { a: 'center', w: 700, f: SERIF }); x.globalAlpha = 1; });
    for (let j = 0; j < 6; j++) {
      const lane = j % 2, row = Math.floor(j / 2), u = seg(k, 0.12 + j * 0.12, 0.3 + j * 0.12); if (u <= 0) continue;
      const tx = lane ? 700 : 100, ty = 230 + row * 142, fx = 640 - 240, fy = 720, e = e3(u);
      const cx = lerp(fx, tx, e), cy = lerp(fy, ty, e) - Math.sin(Math.PI * e) * 90;
      x.save(); x.translate(cx + 240, cy + 56); x.rotate((1 - e) * (lane ? 0.3 : -0.3)); x.fillStyle = '#f3efe6'; rr(x, -240, -56, 480, 112, 16); x.fill();
      x.fillStyle = lane ? COPPER : BLUE; rr(x, -240, -56, 14, 112, 6); x.fill();
      x.font = `700 40px ${FONT}`; x.fillStyle = INK; x.textAlign = 'left'; x.textBaseline = 'middle'; const ls = wrap(x, TX.cards[L][lane][row], 410); ls.forEach((t, q) => x.fillText(t, -208, (q - (ls.length - 1) / 2) * 46)); x.restore();
    }
  }
  // ----- step 3: the market -----
  function s3(k) {
    const cx = 330, cy = 410, R = [255, 185, 110];
    [0, 1, 2].forEach((i) => { const a = sm(seg(k, 0.03 + i * 0.08, 0.2 + i * 0.08)); if (a <= 0) return; x.strokeStyle = i === 2 ? COPPER : 'rgba(255,255,255,0.28)'; x.lineWidth = i === 2 ? 6 : 3; x.beginPath(); x.arc(cx, cy, R[i] * a, 0, 7); x.stroke(); });
    const hi = sm(seg(k, 0.34, 0.6));
    for (let i = 0; i < 150; i++) {
      const a = rnd(i) * Math.PI * 2, r = Math.sqrt(rnd(i + 300)) * 240, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, on = r < 128, appear = clamp((k * 1.6 - rnd(i + 90) * 0.45) * 3);
      if (appear <= 0) continue; x.globalAlpha = appear * (on ? 1 : 1 - hi * 0.7); x.fillStyle = on ? lerpCol('#8a9199', COPPER, hi) : '#8a9199'; const rad = on ? 8 + hi * 4 + Math.sin(k * 20 + i) * hi * 1.2 : 7; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
    text(x, TX.who[L], 640, 190, 60, CREAM, { w: 700, f: SERIF });
    TX.tags[L].forEach((t, i) => { const a = sm(seg(k, 0.5 + i * 0.12, 0.62 + i * 0.12)); if (a <= 0) return; const y = 270 + i * 120;
      x.globalAlpha = a; x.strokeStyle = COPPER; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 100, cy - 30 + i * 30); x.lineTo(660, y + 42); x.stroke();
      x.fillStyle = PANEL; rr(x, 660 + (1 - a) * 80, y, 560, 84, 42); x.fill(); x.strokeStyle = COPPER; x.lineWidth = 3; rr(x, 660 + (1 - a) * 80, y, 560, 84, 42); x.stroke();
      text(x, t, 700 + (1 - a) * 80, y + 43, 38, CREAM, { b: 'middle', w: 700 }); x.globalAlpha = 1; });
  }
  function lerpCol(a, b, k) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = (s) => Math.round(lerp((A >> s) & 255, (B >> s) & 255, k)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
  // ----- step 4: design on the computer -----
  function s4(k, tl) {
    const open = sm(seg(tl, 0, 0.7)), sc0 = 0.9 + 0.1 * open; x.save(); x.translate(SW / 2, 395); x.scale(sc0, sc0); x.translate(-SW / 2, -395); x.globalAlpha = open;
    x.fillStyle = '#0d1116'; rr(x, 60, 92, 1160, 590, 18); x.fill(); x.strokeStyle = '#46505b'; x.lineWidth = 3; rr(x, 60, 92, 1160, 590, 18); x.stroke();
    x.fillStyle = '#1b222a'; rr(x, 60, 92, 1160, 44, 18); x.fill(); x.fillRect(60, 118, 1160, 18);
    ['#e0645a', '#e6b34a', '#6cbf6a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(92 + i * 30, 114, 8, 0, 7); x.fill(); }); text(x, 'aperto-plaza · design', 640, 115, 24, '#8f99a4', { a: 'center', b: 'middle', w: 500 });
    x.save(); x.beginPath(); x.rect(62, 138, 1156, 542); x.clip();
    const rooms = planRooms(), X0 = -21, Z0 = -42, S = 10.4, ox = 96, oy = 170;
    const P = (r) => ({ x: ox + (r.box[0] - X0) * S, y: oy + (r.box[2] - Z0) * S, w: (r.box[1] - r.box[0]) * S, h: (r.box[3] - r.box[2]) * S });
    const imgA = sm(seg(k, 0.72, 0.9)), planA = 1 - imgA;
    x.globalAlpha = open * planA;
    // blueprint grid
    x.strokeStyle = 'rgba(120,170,220,0.10)'; x.lineWidth = 1; for (let g = 0; g <= 760; g += 52) { x.beginPath(); x.moveTo(ox + g, 150); x.lineTo(ox + g, 670); x.stroke(); } for (let g = 150; g <= 670; g += 52) { x.beginPath(); x.moveTo(ox, g); x.lineTo(ox + 760, g); x.stroke(); }
    const fillA = sm(seg(k, 0.34, 0.6));
    rooms.forEach((r, i) => { const p = P(r), kk = clamp((seg(k, 0.02, 0.4) - i * 0.06) / 0.4);
      if (fillA > 0) { x.globalAlpha = open * planA * fillA * 0.55; x.fillStyle = r.col; x.fillRect(p.x, p.y, p.w, p.h); x.globalAlpha = open * planA; }
      trace(x, [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.h], [p.x, p.y + p.h], [p.x, p.y]], kk * 1.1, '#8cc4ff', 3);
      if (fillA > 0.5 && p.w > 70) { x.globalAlpha = open * planA * (fillA - 0.5) * 2; text(x, r.tag[L], p.x + p.w / 2, p.y + p.h / 2, 22, '#fff', { a: 'center', b: 'middle', w: 700 }); x.globalAlpha = open * planA; } });
    // side panel: layout wireframe, then palette and type
    const sa = sm(seg(k, 0.28, 0.4)); x.globalAlpha = open * planA * sa; x.fillStyle = '#161d25'; rr(x, 880, 160, 316, 500, 14); x.fill();
    text(x, TX.look[L], 900, 204, 34, SAND, { w: 700, f: SERIF });
    TX.palette[L].forEach((t, i) => { const a = sm(seg(k, 0.42 + i * 0.06, 0.52 + i * 0.06)); x.globalAlpha = open * planA * a; const y = 236 + i * 64; x.fillStyle = ['#e9ecee', GLASS, '#ffb36b', GREEN][i]; rr(x, 900, y, 56, 48, 10); x.fill(); text(x, t, 974, y + 25, 28, CREAM, { b: 'middle', w: 600 }); });
    x.globalAlpha = open * planA * sm(seg(k, 0.62, 0.7)); text(x, 'Aa', 900, 560, 84, CREAM, { w: 700, f: SERIF }); text(x, 'Aa', 1040, 560, 84, SAND, { w: 700 });
    // the cursor works across the plan
    const cu = seg(k, 0.04, 0.68), cr = rooms[Math.min(rooms.length - 1, Math.floor(cu * rooms.length))]; if (cr && cu < 1) { const p = P(cr); const cx = p.x + p.w * 0.6, cy = p.y + p.h * 0.6; x.globalAlpha = open * planA; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 26, cy + 18); x.lineTo(cx + 14, cy + 20); x.lineTo(cx + 22, cy + 38); x.lineTo(cx + 14, cy + 42); x.lineTo(cx + 6, cy + 24); x.lineTo(cx - 6, cy + 34); x.closePath(); x.fill(); x.stroke(); }
    x.globalAlpha = open * imgA; const ex = I('exterior'); if (ex && imgA > 0) cover(x, ex.im, 62, 138, 1156, 542, 1 + (1 - imgA) * 0.0);
    x.restore(); x.restore();
    // "on the computer" banner
    const b = sm(seg(tl, 0.1, 0.5)) * (1 - sm(seg(tl, 1.8, 2.5))); if (b > 0.01) { x.globalAlpha = b; x.fillStyle = 'rgba(10,14,18,0.78)'; x.fillRect(0, 290, SW, 140); text(x, TX.onpc[L], 640 + (1 - b) * 60, 362, 78, CREAM, { a: 'center', b: 'middle', w: 700, f: SERIF }); x.globalAlpha = 1; }
  }
  // ----- step 5: build in close contact: real rooms rise from wireframe -----
  const TILES = ['reception', 'hall', 'workshop', 'platform'];
  function s5(k) {
    x.fillStyle = PANEL; rr(x, 56, 106, 392, 580, 22); x.fill();
    const ch = TX.chat[L], msgs = [[0, 0.1], [1, 0.22], [0, 0.56], [1, 0.7]];
    msgs.forEach(([who, t0], i) => { const a = sm(seg(k, t0, t0 + 0.06)); if (a <= 0.01) return; const y = 190 + i * 128;
      x.globalAlpha = a; x.fillStyle = who ? COPPER : '#dce8f8'; const w = 340; rr(x, who ? 98 : 70, y - 48 + (1 - a) * 20, w, 100, 22); x.fill();
      x.font = `700 33px ${FONT}`; x.fillStyle = who ? '#fff' : INK; x.textAlign = 'center'; x.textBaseline = 'middle'; const ls = wrap(x, ch[i], w - 36); ls.forEach((t, q) => x.fillText(t, (who ? 98 : 70) + w / 2, y + 2 + (1 - a) * 20 + (q - (ls.length - 1) / 2) * 38)); x.globalAlpha = 1; });
    let built = 0;
    TILES.forEach((n, j) => {
      const col = j % 2, row = Math.floor(j / 2), tx = 476 + col * 380, ty = 106 + row * 252, tw = 360, th = 202, p = clamp((k - 0.08 - j * 0.17) / 0.34); if (p >= 1) built++;
      x.fillStyle = '#0d1116'; rr(x, tx, ty, tw, th, 12); x.fill(); const im = I(n); if (!im) return;
      x.save(); rr(x, tx, ty, tw, th, 12); x.clip(); cover(x, im.wire, tx, ty, tw, th);
      if (p > 0) { const hh = th * e3(p); x.save(); x.beginPath(); x.rect(tx, ty + th - hh, tw, hh); x.clip(); cover(x, im.im, tx, ty, tw, th); x.restore(); if (p < 1) { x.fillStyle = GLASS; x.fillRect(tx, ty + th - hh - 2, tw, 4); } }
      x.restore(); x.strokeStyle = p >= 1 ? COPPER : '#46505b'; x.lineWidth = 3; rr(x, tx, ty, tw, th, 12); x.stroke();
      if (p >= 1) { x.fillStyle = 'rgba(0,0,0,0.55)'; rr(x, tx + 10, ty + th - 52, tw - 20, 42, 10); x.fill(); text(x, TX.tile[L][j], tx + 24, ty + th - 30, 28, CREAM, { b: 'middle', w: 700 }); }
    });
    x.fillStyle = '#0d1116'; rr(x, 476, 622, 740, 52, 26); x.fill(); x.fillStyle = COPPER; rr(x, 480, 626, Math.max(8, 732 * (built + clamp((k - 0.08) / 0.8) * 0) / 4), 44, 22); x.fill();
    text(x, `${TX.built[L]}  ${built} / 4`, 846, 648, 30, '#fff', { a: 'center', b: 'middle', w: 700 });
  }
  // ----- step 6a: delivered: a perfect fit -----
  function s6(k) {
    text(x, TX.deliv[L], 70, 190, 70, CREAM, { w: 700, f: SERIF });
    TX.check[L].forEach((t, i) => { const a = sm(seg(k, 0.15 + i * 0.14, 0.27 + i * 0.14)); const y = 262 + i * 100; x.globalAlpha = 0.35 + 0.65 * a; text(x, t, 150, y + 4, 42, CREAM, { b: 'middle', w: 600 });
      x.fillStyle = a > 0.5 ? GREEN : 'rgba(255,255,255,0.15)'; x.beginPath(); x.arc(92, y, 28 * (0.8 + 0.2 * a), 0, 7); x.fill(); if (a > 0) { x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(78, y + 1); x.lineTo(88, y + 12); x.lineTo(108, y - 12); x.stroke(); } x.globalAlpha = 1; });
    const a = e3(seg(k, 0.05, 0.3)), ex = I('exterior'); x.save(); x.translate(0, (1 - a) * 50); x.globalAlpha = a; x.shadowColor = 'rgba(255,170,90,0.55)'; x.shadowBlur = 36; x.fillStyle = '#000'; rr(x, 560, 110, 650, 460, 20); x.fill(); x.shadowBlur = 0;
    x.save(); rr(x, 560, 110, 650, 460, 20); x.clip(); if (ex) cover(x, ex.im, 560, 110, 650, 460); x.restore(); x.strokeStyle = COPPER; x.lineWidth = 5; rr(x, 560, 110, 650, 460, 20); x.stroke();
    text(x, TX.brand[L], 885, 618, 38, SAND, { a: 'center', w: 700, f: SERIF }); x.restore();
  }
  // ----- the flat 2D page (drawn once per language, then reused) -----
  function flatPage() {
    if (pageCache && pageL === L) return pageCache; pageL = L; const c = pageCache || document.createElement('canvas'); c.width = 880; c.height = 460; const g = c.getContext('2d');
    g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, 880, 460); g.fillStyle = '#d7d8d6'; g.fillRect(0, 0, 880, 54); TX.flat[L].forEach((t, i) => { g.fillStyle = '#6b6f75'; g.font = `600 24px ${FONT}`; g.fillText(t, 500 + i * 130, 35); }); g.fillStyle = '#9aa0a6'; g.fillRect(24, 14, 120, 26);
    const gr = g.createLinearGradient(0, 54, 0, 250); gr.addColorStop(0, '#c9ccd0'); gr.addColorStop(1, '#b6bac0'); g.fillStyle = gr; g.fillRect(0, 54, 880, 200);
    g.fillStyle = '#8a8f96'; g.fillRect(60, 110, 420, 26); g.fillRect(60, 154, 300, 18); g.fillStyle = '#7d848c'; g.fillRect(60, 196, 150, 34);
    [0, 1, 2].forEach((i) => { g.fillStyle = '#e4e5e3'; g.fillRect(40 + i * 280, 278, 250, 130); g.fillStyle = '#c3c6ca'; g.fillRect(56 + i * 280, 294, 218, 52); g.fillStyle = '#b0b4ba'; g.fillRect(56 + i * 280, 360, 160, 14); g.fillRect(56 + i * 280, 384, 110, 14); });
    g.fillStyle = '#c9cbce'; g.fillRect(0, 428, 880, 32); return (pageCache = c);
  }
  function door(img, hx, w, h, y, dir, u) {   // one door of the page swings open toward the viewer (drawn in vertical strips, free edge grows)
    const wd = w * (1 - u * 0.96), N = 24;
    for (let i = 0; i < N; i++) { const f0 = i / N, f1 = (i + 1) / N, sx = dir > 0 ? f0 * w : w - f1 * w; const gScale = 1 + u * 0.3 * f0, gScale1 = 1 + u * 0.3 * f1; const hx0 = dir > 0 ? hx + f0 * wd : hx - f1 * wd; const sh = (gScale + gScale1) / 2;
      x.drawImage(img, sx, 0, w / N + 0.6, h, hx0, y + h * (1 - sh) / 2, wd / N + 1, h * sh); }
    x.fillStyle = `rgba(0,0,0,${0.5 * u})`; const x0 = dir > 0 ? hx : hx - wd; x.fillRect(x0, y, wd, h);
  }
  // ----- step 6b: fifteen years of waiting -----
  function s7(k) {
    const wnd = { x: 200, y: 100, w: 880, h: 460 };
    x.fillStyle = '#0d1116'; rr(x, wnd.x - 6, wnd.y - 6, wnd.w + 12, wnd.h + 12, 18); x.fill(); x.drawImage(flatPage(), wnd.x, wnd.y);
    x.fillStyle = 'rgba(0,0,0,0.5)'; rr(x, wnd.x + wnd.w - 150, wnd.y + 70, 110, 70, 14); x.fill(); text(x, '2D', wnd.x + wnd.w - 95, wnd.y + 106, 52, '#e9ecee', { a: 'center', b: 'middle', w: 800 });
    // timeline: then and now
    x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 6; x.beginPath(); x.moveTo(250, 640); x.lineTo(1030, 640); x.stroke();
    const m = e3(seg(k, 0.25, 0.8)); x.strokeStyle = COPPER; x.beginPath(); x.moveTo(250, 640); x.lineTo(250 + 780 * m, 640); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.arc(250, 640, 16, 0, 7); x.fill(); x.fillStyle = m > 0.98 ? GOLD : COPPER; x.beginPath(); x.arc(1030, 640, 16 + (m > 0.98 ? Math.sin(k * 40) * 2 : 0), 0, 7); x.fill();
    text(x, TX.years[L], 250, 596, 34, '#c9c2b4', { a: 'center', w: 700 }); text(x, TX.yearsB[L], 250, 688, 30, '#9a948a', { a: 'center', w: 500, i: true });
    const ta = sm(seg(k, 0.75, 0.9)); x.globalAlpha = 0.3 + 0.7 * ta; text(x, TX.today[L], 1030, 596, 34, GOLD, { a: 'center', w: 800 }); text(x, TX.todayB[L], 1030, 688, 30, SAND, { a: 'center', w: 600, i: true }); x.globalAlpha = 1;
  }
  // ----- step 6c: the page opens into the 3D Plaza -----
  function s8(k, tl) {
    const wnd = { x: 200, y: 100 + OY, w: 880, h: 460 }, u = sm(seg(k, 0.08, 0.42)), go = sm(seg(k, 0.38, 0.72)), inn = sm(seg(k, 0.62, 0.92));
    const ex = I('exterior'), rc = I('reception');
    const rx = lerp(wnd.x, 0, go), ry = lerp(wnd.y, 0, go), rw = lerp(wnd.w, SW, go), rh = lerp(wnd.h, CH, go);
    x.fillStyle = '#0d1116'; rr(x, rx - 6 * (1 - go), ry - 6 * (1 - go), rw + 12 * (1 - go), rh + 12 * (1 - go), 18 * (1 - go)); x.fill();
    x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    if (ex) { const z = 1 + go * 0.55 + inn * 0.3; cover(x, ex.im, rx, ry, rw, rh, z, 0.5, 0.65); }
    if (rc && inn > 0) { x.globalAlpha = inn; cover(x, rc.im, rx, ry, rw, rh, 1.35 - inn * 0.35, 0.5, 0.6); x.globalAlpha = 1; }
    x.restore();
    { const bl = Math.sin(Math.PI * clamp((k - 0.06) / 0.5)) * 0.55; if (bl > 0.01) { const g = x.createRadialGradient(640, 376, 10, 640, 376, 640); g.addColorStop(0, `rgba(255,214,150,${bl})`); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(0, 0, SW, CH); } }
    if (u < 0.995) { // doors (drawn over the clip region in canvas coordinates)
      const pg = flatPage(); x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip(); const hw = rw / 2, sy = rh / wnd.h; void sy;
      door(pg, rx, wnd.w / 2, wnd.h, ry, 1, u); door(pg, rx + rw, wnd.w / 2, wnd.h, ry, -1, u); x.restore(); }
    const lg = Math.max(0, 1 - go * 1.2); if (lg > 0) { x.globalAlpha = lg; x.strokeStyle = COPPER; x.lineWidth = 4; rr(x, wnd.x - 6, wnd.y - 6, wnd.w + 12, wnd.h + 12, 18); x.stroke(); x.globalAlpha = 1; }
    // 2D becomes 3D
    const flip = seg(k, 0.15, 0.4); if (flip < 1) { x.save(); x.translate(wnd.x + wnd.w - 95, wnd.y + 106 - 20 * go); x.scale(Math.abs(Math.cos(flip * Math.PI)) + 0.02, 1); x.globalAlpha = 1 - go; text(x, flip < 0.5 ? '2D' : '3D', 0, 0, 56, flip < 0.5 ? '#e9ecee' : GOLD, { a: 'center', b: 'middle', w: 800 }); x.restore(); }
    // vignette + title
    const t = sm(seg(k, 0.74, 0.92)); if (t > 0) { const g = x.createLinearGradient(0, 430, 0, CH); g.addColorStop(0, 'rgba(10,12,16,0)'); g.addColorStop(1, `rgba(10,12,16,${0.9 * t})`); x.fillStyle = g; x.fillRect(0, 430, SW, CH - 430);
      x.globalAlpha = t; text(x, TX.brand[L], 640, 760, 104, CREAM, { a: 'center', w: 700, f: SERIF }); text(x, TX.final[L], 640, 850, 58, SAND, { a: 'center', w: 500, i: true, f: SERIF });
      x.strokeStyle = '#ffb36b'; x.lineWidth = 5; x.beginPath(); x.moveTo(640 - 360 * t, 886); x.lineTo(640 + 360 * t, 886); x.stroke(); x.globalAlpha = 1; }
  }
  const SCENES = [s1, s2, s3, s4, s5, s6, s7, s8];
  api.paintBeat = (i, tl, len) => {
    begin(); bg(); const k = clamp(tl / len);
    if (i < 7) { x.save(); x.beginPath(); x.rect(0, 131, SW, 669); x.clip(); x.translate(0, OY); SCENES[i](k, tl); x.restore(); } else SCENES[i](k, tl);   // the ending uses the whole screen
    chrome(STEP_OF[i], tl, i, i === 7 ? 1 - sm(seg(k, 0.36, 0.6)) : 1, i >= 5 ? ((i - 5) + k) / 3 : k);
    tex.needsUpdate = true;
  };
  api.paintIdle = () => {
    begin(); bg(); const ex = I('exterior'); if (ex) { x.globalAlpha = 0.9; cover(x, ex.im, 0, 0, SW, CH); x.globalAlpha = 1; }
    const g = x.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, 'rgba(10,12,16,0.35)'); g.addColorStop(0.55, 'rgba(10,12,16,0.2)'); g.addColorStop(1, 'rgba(10,12,16,0.82)'); x.fillStyle = g; x.fillRect(0, 0, SW, CH);
    text(x, TX.idleTitle[L], 640, 720, 84, CREAM, { a: 'center', w: 700, f: SERIF }); x.fillStyle = COPPER; rr(x, 340, 770, 600, 90, 45); x.fill(); text(x, '▶  ' + TX.idleSub[L], 640, 816, 40, '#fff', { a: 'center', b: 'middle', w: 700 });
    tex.needsUpdate = true;
  };
  api.setRunning = (r) => { running = r; };
  api.setLang = (l) => { L = l === 'pt' ? 'pt' : 'en'; lastKey = ''; if (!running) api.paintIdle(); };
  api.lang = () => L;
  api.keyChanged = (key) => { if (key === lastKey) return false; lastKey = key; return true; };
  api.paintIdle();
  return api;
}

export function createWebStory(W) {
  const scr = W.webScreen; const timing = { t: [], len: [], dur: 0 }; let L = 'pt';
  const retime = (lens) => { let t = 0.6; timing.t = []; timing.len = lens; lens.forEach((l) => { timing.t.push(t); t += l; }); timing.dur = t + 1.6; };
  retime(WEB_LEN);
  const stepAt = (T) => { let i = 0; while (i < timing.t.length - 1 && T >= timing.t[i + 1]) i++; return i; };
  const fps = W.phoneish ? 12 : 20;
  function apply(T) {
    scr.prime(); scr.setRunning(true); const i = stepAt(T), tl = Math.max(0, T - timing.t[i]);
    const key = L + i + Math.round(tl * fps); if (!scr.keyChanged(key)) return; scr.paintBeat(i, tl, timing.len[i]);
  }
  // camera: in front of the big screen, far enough that the whole screen fits the view (any phone, any way round), pushing in slowly
  const _c = V(0, 0, 0), _n = V(0, 0, 1);
  function path(T) {
    const g = W.webFrame; g.updateMatrixWorld(true); const c = g.localToWorld(_c.set(0, 0, 0.065)), n = g.localToWorld(_n.set(0, 0, 1)).sub(c).normalize();
    const side = V(0, 1, 0).cross(n).normalize(), asp = typeof innerWidth !== 'undefined' && innerHeight ? innerWidth / innerHeight : 1.78;
    const fovBase = 50, fovV = asp < 1 ? Math.min(100, fovBase * 1.8) : fovBase, tv = Math.tan(fovV * Math.PI / 360);
    const landPhone = asp >= 1 && Math.min(innerWidth || 1280, innerHeight || 720) < 600;
    const d = Math.max(2.8 / (tv * asp), (asp < 1 ? 2.75 : landPhone ? 3.15 : 3.0) / tv);   // fit the 5 m x 3.75 m screen plus margin (caption on top, buttons below) (room for the caption on top and the buttons below)
    const start = timing.t[7] + timing.len[7] * 0.45, push = sm(seg(T, start, timing.dur - 0.4));
    // phone held sideways (short side < 600): the caption is a full-width band over the top, up to three lines for beats 7 and 8 (EN and PT).
    // Tilt the camera up more (look point higher) so the whole screen sits below that band, and ease the end push-in (it would lift and enlarge the
    // screen back under the caption). Portrait and desktop keep their framing.
    const intro = sm(seg(T, 0, 3.5)), dist = d * lerp(1.45, 1.0, intro) * lerp(1, landPhone ? 1.0 : 0.78, push);
    const sway = Math.sin(T * 0.23) * (asp < 1 ? 0.03 : 0.22) * (1 - push);
    const pos = c.clone().addScaledVector(n, dist).addScaledVector(side, sway).setY(c.y + lerp(0.25, 0.0, intro) - push * 0.1);
    const kLook = asp < 1 ? 0.12 : (landPhone ? -0.105 : -0.03), lookKeep = landPhone ? 1 : (1 - push);
    return { pos, look: c.clone().addScaledVector(side, sway * 0.4).setY(c.y - kLook * 2 * d * tv * lookKeep), fov: fovBase };
  }
  function setTiming({ voice, lang, caps } = {}) {
    const list = caps || api.caps || [];
    const lens = WEB_LEN.map((base, i) => { const c = list[i]; const spoken = voice && c && c.audioSec && c.audioSec[lang || 'en']; return spoken ? Math.max(base * 0.85, spoken + VOICE_BEAT) : base; });
    retime(lens); list.forEach((c, i) => { if (timing.t[i] != null) c.t = timing.t[i]; }); return timing.dur;
  }
  let idleOn = false, idleL = '';
  function idle(on) { if (on) scr.prime(); if (on === idleOn && idleL === L) return; idleOn = on; idleL = L; if (on && !scr.running()) scr.paintIdle(); }
  const api = { apply, path, setTiming, timing, caps: null, setLang(l) { L = l === 'pt' ? 'pt' : 'en'; scr.setLang(L); }, end() { scr.setRunning(false); scr.paintIdle(); }, idle, stepAt };
  Object.defineProperty(api, 'dur', { get: () => timing.dur, set: () => {} });
  return api;
}
