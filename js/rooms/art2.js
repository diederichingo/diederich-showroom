// v0.7 canvas painters for the data-driven rooms: wall placards, browser frames, labelled photo placeholders,
// timelines and question walls. Every painter takes (canvas, data, lang) and can be redrawn on a language switch.
const T = (v, L) => (v == null ? '' : typeof v === 'string' ? v : v[L] ?? v.en ?? '');
const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif', SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';
export const PAL = {
  paper: { bg: '#f3ece0', fg: '#2a2620', mute: '#7a6e5e', acc: '#c46835', line: '#d9cdb9' },
  stone: { bg: '#efe6d8', fg: '#1a1714', mute: '#6d6255', acc: '#c46835', line: '#d2c4ae' },
  night: { bg: '#071727', fg: '#f1e6c8', mute: '#a8b4c4', acc: '#d5b46a', line: '#21405f' },
  land: { bg: '#eee5cd', fg: '#283025', mute: '#5f6a55', acc: '#b3944f', line: '#cfc39f' },
  char: { bg: '#1f1d1a', fg: '#f3ece0', mute: '#b8ab98', acc: '#e08a4e', line: '#3b3630' },
};
function wrap(x, text, maxW) {
  const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const w of para.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } out.push(line); } return out;
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
const fitFont = (x, txt, maxW, size, min, face, weight = '600') => { let s = size; do { x.font = `${weight} ${s}px ${face}`; s -= 2; } while (x.measureText(txt).width > maxW && s > min); return s + 2; };

// A wall placard: kicker (small caps), title (serif), body lines, optional bullet list, optional step badge, PT-DRAFT mark.
export function placard(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL[d.pal || 'paper'], pad = Math.round(W * 0.07);
  x.fillStyle = P.bg; x.fillRect(0, 0, W, H); x.strokeStyle = P.line; x.lineWidth = Math.max(3, W * 0.006); x.strokeRect(pad * 0.4, pad * 0.4, W - pad * 0.8, H - pad * 0.8);
  let y = pad * 1.05;
  if (d.step) { const r = W * 0.055; x.fillStyle = P.acc; x.beginPath(); x.arc(W - pad - r, pad + r * 0.6, r, 0, Math.PI * 2); x.fill(); x.fillStyle = P.bg; x.font = `700 ${Math.round(r * 0.8)}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.step, W - pad - r, pad + r * 0.62); }
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  if (d.kicker) { x.fillStyle = P.acc; x.font = `700 ${Math.round(W * 0.032)}px ${SANS}`; x.fillText(T(d.kicker, L).toUpperCase(), pad, y); y += W * 0.075; }
  if (d.title) { const s = Math.round(W * (d.titleSize || 0.085)); x.fillStyle = P.fg; x.font = `600 ${s}px ${SERIF}`; for (const ln of wrap(x, T(d.title, L), W - pad * 2 - (d.step ? W * 0.13 : 0))) { x.fillText(ln, pad, y + s * 0.2); y += s * 1.05; } y += s * 0.35; }
  if (d.body) { const s = Math.round(W * (d.bodySize || 0.042)); x.fillStyle = P.fg; x.font = `400 ${s}px ${SANS}`; for (const ln of wrap(x, T(d.body, L), W - pad * 2)) { x.fillText(ln, pad, y); y += s * 1.38; } y += s * 0.4; }
  if (d.list) { const s = Math.round(W * (d.bodySize || 0.042)); x.font = `400 ${s}px ${SANS}`; for (const it of d.list) { x.fillStyle = P.acc; x.beginPath(); x.arc(pad + s * 0.3, y - s * 0.33, s * 0.17, 0, Math.PI * 2); x.fill(); x.fillStyle = P.fg; for (const [i, ln] of wrap(x, T(it, L), W - pad * 2 - s).entries()) { x.fillText(ln, pad + s, y); y += s * 1.32; } y += s * 0.18; } }
  if (d.quote) { const s = Math.round(W * 0.046); x.fillStyle = P.mute; x.font = `italic 500 ${s}px ${SERIF}`; y = Math.max(y, H - pad - s * 2.6); for (const ln of wrap(x, '“' + T(d.quote, L) + '”', W - pad * 2)) { x.fillText(ln, pad, y); y += s * 1.25; } }
  if (L === 'pt' && d.draftPT !== false) { x.fillStyle = P.mute; x.font = `500 ${Math.round(W * 0.022)}px ${SANS}`; x.textAlign = 'right'; x.fillText('PT-DRAFT', W - pad * 0.6, H - pad * 0.55); x.textAlign = 'left'; }
}

// A labelled placeholder for a photo that Tom will send. Never pretends to be a photo.
export function placeholder(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL[d.pal || 'stone'];
  x.fillStyle = P.bg; x.fillRect(0, 0, W, H);
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.strokeStyle = P.line; x.lineWidth = 2; for (let i = -H; i < W; i += 26) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); } x.restore();
  x.setLineDash([16, 12]); x.strokeStyle = P.mute; x.lineWidth = 4; x.strokeRect(14, 14, W - 28, H - 28); x.setLineDash([]);
  const cx = W / 2, cy = H * 0.4, s = Math.min(W, H) * 0.14;   // camera icon
  x.fillStyle = P.bg; rr(x, cx - s * 1.3, cy - s * 0.8, s * 2.6, s * 1.75, s * 0.25); x.fill(); x.strokeStyle = P.mute; x.lineWidth = 5; x.stroke();
  x.beginPath(); x.arc(cx, cy + s * 0.08, s * 0.5, 0, Math.PI * 2); x.stroke(); x.fillStyle = P.mute; x.fillRect(cx - s * 0.5, cy - s * 1.05, s * 0.8, s * 0.28);
  x.textAlign = 'center'; x.fillStyle = P.fg; fitFont(x, T(d.label, L), W * 0.86, Math.round(W * 0.07), 14, SANS, '600'); x.fillText(T(d.label, L), cx, H * 0.72);
  x.fillStyle = P.mute; x.font = `500 ${Math.round(W * 0.045)}px ${SANS}`; x.fillText(L === 'pt' ? 'Fotografia em breve · substituir' : 'Photo to come · replace', cx, H * 0.84);
}

// A browser window with a painted page (kinds: plaza, days, echo, text).
export function browser(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, bar = Math.round(H * 0.11);
  x.fillStyle = '#e9e5df'; x.fillRect(0, 0, W, H); x.fillStyle = '#d6d0c7'; x.fillRect(0, 0, W, bar);
  ['#e06a5a', '#e5b04c', '#6cbf6a'].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(bar * 0.55 + i * bar * 0.5, bar / 2, bar * 0.15, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = '#fbfaf7'; rr(x, bar * 2.1, bar * 0.2, W - bar * 2.5, bar * 0.6, bar * 0.3); x.fill(); x.fillStyle = '#5c564d'; x.font = `500 ${Math.round(bar * 0.34)}px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(d.url || '', bar * 2.4, bar * 0.5); x.textBaseline = 'alphabetic';
  const y0 = bar, h = H - bar; const k = d.kind;
  if (k === 'plaza') {
    const g = x.createLinearGradient(0, y0, 0, H); g.addColorStop(0, '#1b2a4a'); g.addColorStop(0.6, '#6b5a7a'); g.addColorStop(1, '#e0a36a'); x.fillStyle = g; x.fillRect(0, y0, W, h);
    x.fillStyle = 'rgba(255,255,255,0.92)'; x.beginPath(); x.ellipse(W / 2, y0 + h * 0.86, W * 0.36, h * 0.42, 0, Math.PI, 0); x.lineTo(W * 0.86, y0 + h * 0.86); x.lineTo(W * 0.14, y0 + h * 0.86); x.fill();
    x.fillStyle = '#f7c98a'; x.fillRect(W * 0.2, y0 + h * 0.62, W * 0.6, h * 0.24); x.fillStyle = '#1f2433'; x.fillRect(0, y0 + h * 0.86, W, h * 0.14);
    x.fillStyle = '#c46835'; x.textAlign = 'center'; x.font = `700 ${Math.round(h * 0.11)}px ${SERIF}`; x.fillText('Aperto Plaza', W / 2, y0 + h * 0.56);
  } else if (k === 'days') {
    x.fillStyle = '#eee5cd'; x.fillRect(0, y0, W, h); x.fillStyle = '#9db6cf'; x.fillRect(0, y0, W, h * 0.42); x.fillStyle = '#b9a36a'; x.beginPath(); x.moveTo(0, y0 + h * 0.42); for (let i = 0; i <= 10; i++) x.lineTo(W * i / 10, y0 + h * (0.32 + 0.06 * Math.sin(i * 1.3))); x.lineTo(W, y0 + h * 0.42); x.fill();
    x.fillStyle = '#283025'; x.textAlign = 'center'; x.font = `700 ${Math.round(h * 0.12)}px ${SERIF}`; x.fillText('365 Days', W / 2, y0 + h * 0.6);
    x.font = `500 ${Math.round(h * 0.055)}px ${SANS}`; x.fillText(L === 'pt' ? 'Dia a dia · a dependência desvanece' : 'Day by day · the dependence fades away', W / 2, y0 + h * 0.72);
    for (let i = 0; i < 5; i++) { x.fillStyle = i < 2 ? '#b3944f' : '#cfc39f'; x.fillRect(W * 0.2 + i * W * 0.125, y0 + h * 0.8, W * 0.1, h * 0.06); }
  } else if (k === 'echo') {
    x.fillStyle = '#071727'; x.fillRect(0, y0, W, h); x.strokeStyle = '#d5b46a'; x.lineWidth = Math.max(2, h * 0.012);
    const r = h * 0.18; [W / 2 - r * 0.5, W / 2 + r * 0.5].forEach((cx) => { x.beginPath(); x.arc(cx, y0 + h * 0.38, r, 0, Math.PI * 2); x.stroke(); });
    x.fillStyle = '#e6c77a'; x.textAlign = 'center'; x.font = `600 ${Math.round(h * 0.09)}px ${SERIF}`; x.fillText('Echo of Coherence', W / 2, y0 + h * 0.74);
    x.font = `500 ${Math.round(h * 0.045)}px ${SANS}`; x.fillStyle = '#a8b4c4'; x.fillText('I AM A MIRROR, NOT A MIND', W / 2, y0 + h * 0.84);
  } else {
    x.fillStyle = '#ffffff'; x.fillRect(0, y0, W, h); x.fillStyle = '#1a1714'; x.textAlign = 'left'; x.font = `700 ${Math.round(h * 0.085)}px ${SERIF}`; x.fillText(T(d.title, L), W * 0.08, y0 + h * 0.2);
    x.fillStyle = '#c46835'; x.fillRect(W * 0.08, y0 + h * 0.26, W * 0.18, h * 0.012);
    for (let i = 0; i < 7; i++) { x.fillStyle = i % 3 === 0 ? '#3d372f' : '#b9b0a3'; x.fillRect(W * 0.08, y0 + h * (0.36 + i * 0.08), W * (i % 3 === 0 ? 0.42 : 0.8 - (i % 2) * 0.12), h * 0.028); }
  }
  if (d.caption) { x.fillStyle = 'rgba(20,18,16,0.78)'; x.fillRect(0, H - h * 0.16, W, h * 0.16); x.fillStyle = '#fbfaf7'; x.textAlign = 'center'; fitFont(x, T(d.caption, L), W * 0.92, Math.round(h * 0.075), 12, SANS, '600'); x.fillText(T(d.caption, L), W / 2, H - h * 0.055); }
}

// A wide banner headline (one or two lines), used for the reveal and wing signs.
export function banner(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL[d.pal || 'char'];
  x.fillStyle = P.bg; x.fillRect(0, 0, W, H); x.fillStyle = P.acc; x.fillRect(0, H - H * 0.06, W, H * 0.06);
  x.textAlign = 'center'; x.fillStyle = P.fg; const t = T(d.title, L); const s = fitFont(x, t, W * 0.92, Math.round(H * 0.42), 12, SERIF, '600'); x.fillText(t, W / 2, d.sub ? H * 0.5 : H * 0.62);
  if (d.sub) { x.fillStyle = P.mute; fitFont(x, T(d.sub, L), W * 0.9, Math.round(H * 0.19), 10, SANS, '500'); x.fillText(T(d.sub, L), W / 2, H * 0.8); }
  if (L === 'pt' && d.draftPT) { x.fillStyle = P.mute; x.font = `500 ${Math.round(H * 0.07)}px ${SANS}`; x.textAlign = 'right'; x.fillText('PT-DRAFT', W - H * 0.08, H * 0.86); x.textAlign = 'left'; }
}

// A vertical timeline (story corner): items {when, what}.
export function timeline(c, d, L) {
  placard(c, { ...d, list: null, body: null }, L);
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL[d.pal || 'paper'], pad = Math.round(W * 0.07); const s = Math.round(W * 0.04);
  let y = H * (d.top || 0.3); x.strokeStyle = P.acc; x.lineWidth = 4; x.beginPath(); x.moveTo(pad + s * 0.3, y - s); x.lineTo(pad + s * 0.3, H - pad * 1.6); x.stroke();
  for (const it of d.items) { x.fillStyle = P.acc; x.beginPath(); x.arc(pad + s * 0.3, y - s * 0.35, s * 0.32, 0, Math.PI * 2); x.fill(); x.fillStyle = P.fg; x.font = `700 ${s}px ${SANS}`; x.textAlign = 'left'; x.fillText(T(it.what, L), pad + s * 1.3, y); y += s * 1.25; if (it.note) { x.fillStyle = P.mute; x.font = `400 ${Math.round(s * 0.85)}px ${SANS}`; for (const ln of wrap(x, T(it.note, L), W - pad * 2 - s * 1.3)) { x.fillText(ln, pad + s * 1.3, y); y += s * 1.1; } } y += s * 0.75; }
}
// Several painters on one board (one texture, one draw call): parts [{painter, data, x, y, w, h}] in 0..1 fractions.
export function composite(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = d.bg || '#3b2b1f'; x.fillRect(0, 0, W, H);
  for (const p of d.parts || []) {
    const sc = document.createElement('canvas'); sc.width = Math.round(W * p.w); sc.height = Math.round(H * p.h);
    (PAINTERS[p.painter] || placard)(sc, p.data || {}, L);
    const px = Math.round(W * p.x), py = Math.round(H * p.y); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(px + 6, py + 8, sc.width, sc.height); x.drawImage(sc, px, py);
  }
}
// v0.7.5 question wall: a headline and numbered questions in a grid (d.cols columns).
export function questions(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL[d.pal || 'land'], pad = Math.round(W * 0.05);
  x.fillStyle = P.bg; x.fillRect(0, 0, W, H); x.strokeStyle = P.line; x.lineWidth = Math.max(3, W * 0.004); x.strokeRect(pad * 0.4, pad * 0.4, W - pad * 0.8, H - pad * 0.8);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  if (d.kicker) { x.fillStyle = P.acc; x.font = `700 ${Math.round(H * 0.045)}px ${SANS}`; x.fillText(T(d.kicker, L).toUpperCase(), W / 2, pad + H * 0.05); }
  if (d.title) { x.fillStyle = P.fg; fitFont(x, T(d.title, L), W - pad * 2, Math.round(H * 0.1), 14, SERIF, '600'); x.fillText(T(d.title, L), W / 2, pad + H * 0.17); }
  const qs = d.items || [], cols = d.cols || 2, rows = Math.ceil(qs.length / cols), top = pad + H * 0.25, bot = H - pad - H * (d.foot ? 0.1 : 0.02);
  const cw = (W - pad * 2) / cols, rh = (bot - top) / rows;
  qs.forEach((q, i) => {
    const cx = pad + cw * (i % cols), cy = top + rh * Math.floor(i / cols), r = Math.min(rh * 0.26, cw * 0.08);
    x.fillStyle = P.acc; x.beginPath(); x.arc(cx + r * 1.6, cy + rh / 2, r, 0, Math.PI * 2); x.fill();
    x.fillStyle = P.bg; x.font = `700 ${Math.round(r * 1.1)}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), cx + r * 1.6, cy + rh / 2 + r * 0.05);
    x.fillStyle = P.fg; x.textAlign = 'left'; const tx = T(q, L); fitFont(x, tx, cw - r * 3.6, Math.round(rh * 0.36), 12, SERIF, '600'); x.fillText(tx, cx + r * 3.1, cy + rh / 2);
    x.textBaseline = 'alphabetic';
  });
  if (d.foot) { x.fillStyle = P.mute; x.textAlign = 'center'; fitFont(x, T(d.foot, L), W - pad * 2, Math.round(H * 0.045), 10, SERIF, 'italic 500'); x.fillText(T(d.foot, L), W / 2, H - pad * 0.95); }
  if (L === 'pt' && d.draftPT !== false) { x.fillStyle = P.mute; x.font = `500 ${Math.round(H * 0.025)}px ${SANS}`; x.textAlign = 'right'; x.fillText('PT-DRAFT', W - pad * 0.6, H - pad * 0.5); x.textAlign = 'left'; }
}

// v0.8.3 photo slot: cover-fit the real photo (no stretch) when assets/metalwork/solar/photo-N.jpg is present;
// otherwise "Foto em breve / Photo coming soon". Frames 1–2 are 4:3, 3–4 are 16:9, matching the photos.
// Cover-fit: scale so the image fills the frame, crop overflow, never stretch. Refresh via c.__tex.
const PHOTO_CACHE = new Map();   // src -> {state:'loading'|'ok'|'none', img}
export function photoSlot(c, d, L) {
  const ph = PHOTO_CACHE.get(d.src);
  if (ph && ph.state === 'ok') {
    const x = c.getContext('2d'), W = c.width, H = c.height, im = ph.img;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    if (!iw || !ih) { /* still decoding */ } else {
      const k = Math.max(W / iw, H / ih), w = iw * k, h = ih * k;   // cover-fit: fill the frame, crop overflow, never stretch
      x.fillStyle = '#111'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      if (d.caption) {   // v0.9.8: optional caption strip along the bottom edge (text only)
        const cap = T(d.caption, L), bh = Math.round(H * 0.105); x.fillStyle = 'rgba(34,31,27,0.82)'; x.fillRect(0, H - bh, W, bh);
        x.fillStyle = '#f3ece0'; x.textAlign = 'left'; x.textBaseline = 'middle'; fitFont(x, cap, W * 0.9, Math.round(bh * 0.52), 12, SANS, '600'); x.fillText(cap, Math.round(W * 0.035), H - bh / 2); x.textBaseline = 'alphabetic';
      }
      return;
    }
  }
  const x = c.getContext('2d'), W = c.width, H = c.height, P = PAL.char;
  x.fillStyle = '#2b2824'; x.fillRect(0, 0, W, H);
  x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.strokeStyle = 'rgba(255,255,255,0.045)'; x.lineWidth = 2; for (let i = -H; i < W; i += 26) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); } x.restore();
  x.setLineDash([16, 12]); x.strokeStyle = 'rgba(243,236,224,0.38)'; x.lineWidth = 4; x.strokeRect(16, 16, W - 32, H - 32); x.setLineDash([]);
  const cx = W / 2, cy = H * 0.4, s = Math.min(W, H) * 0.12;
  x.strokeStyle = 'rgba(243,236,224,0.55)'; x.lineWidth = 5; rr(x, cx - s * 1.3, cy - s * 0.8, s * 2.6, s * 1.75, s * 0.25); x.stroke(); x.beginPath(); x.arc(cx, cy + s * 0.08, s * 0.5, 0, Math.PI * 2); x.stroke();
  x.textAlign = 'center'; x.fillStyle = P.fg; const lab = T(d.label, L); fitFont(x, lab, W * 0.8, Math.round(W * 0.085), 14, SANS, '600'); x.fillText(lab, cx, H * 0.76);
  if (d.n) { x.fillStyle = P.mute; x.font = `500 ${Math.round(W * 0.05)}px ${SANS}`; x.fillText(String(d.n), cx, H * 0.88); }
  if (L === 'pt' && d.draftPT !== false) { x.fillStyle = P.mute; x.font = `500 ${Math.round(W * 0.034)}px ${SANS}`; x.textAlign = 'right'; x.fillText('PT-DRAFT', W - 26, H - 26); x.textAlign = 'left'; }
  if (d.src && !ph) {
    const rec = { state: 'loading', img: new Image() }; PHOTO_CACHE.set(d.src, rec);
    rec.img.onload = () => { rec.state = 'ok'; photoSlot(c, d, L); if (c.__tex) c.__tex.needsUpdate = true; };
    rec.img.onerror = () => { rec.state = 'none'; };
    rec.img.src = d.src;
  }
}

// v0.8.0 engraved copper plaque: lines [{t:{en,pt}, size, style:'serif'|'sans'|'italic'}], a rule between groups ('-').
export function copperPlaque(c, d, L) {
  const x = c.getContext('2d'), W = c.width, H = c.height, pad = Math.round(W * 0.055);
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#b87a4a'); g.addColorStop(0.45, '#c98a58'); g.addColorStop(1, '#a56a3e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(70,38,18,0.55)'; x.lineWidth = Math.max(3, W * 0.004); x.strokeRect(pad * 0.5, pad * 0.5, W - pad, H - pad);
  const ink = '#3a2312', rows = d.lines || []; let total = 0;
  const size = (r) => Math.round(W * (r.size || 0.045));
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const laid = rows.map((r) => { if (r === '-') return { rule: true, h: W * 0.03 }; const s = size(r); x.font = `${r.style === 'italic' ? 'italic ' : ''}600 ${s}px ${r.style === 'sans' ? SANS : SERIF}`; const ls = wrap(x, T(r.t, L), W - pad * 2); return { s, ls, style: r.style, h: ls.length * s * 1.22 + s * 0.2 }; });
  rows.forEach((r, i) => { total += laid[i].h; }); let y = (H - total) / 2 + (laid[0] && !laid[0].rule ? laid[0].s * 0.95 : 0);
  laid.forEach((r) => {
    if (r.rule) { x.strokeStyle = 'rgba(58,35,18,0.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(pad, y - W * 0.012); x.lineTo(W - pad, y - W * 0.012); x.stroke(); y += r.h; return; }
    x.font = `${r.style === 'italic' ? 'italic ' : ''}600 ${r.s}px ${r.style === 'sans' ? SANS : SERIF}`;
    r.ls.forEach((ln) => { x.fillStyle = 'rgba(255,225,190,0.35)'; x.fillText(ln, pad + 1.5, y + 1.5); x.fillStyle = ink; x.fillText(ln, pad, y); y += r.s * 1.22; }); y += r.s * 0.2;
  });
  if (L === 'pt' && d.draftPT !== false) { x.fillStyle = 'rgba(58,35,18,0.7)'; x.font = `500 ${Math.round(W * 0.022)}px ${SANS}`; x.textAlign = 'right'; x.fillText('PT-DRAFT', W - pad * 0.8, H - pad * 0.6); x.textAlign = 'left'; }
}
export const PAINTERS = { placard, placeholder, browser, banner, timeline, composite, questions, photoSlot, copperPlaque };
