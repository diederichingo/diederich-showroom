// Procedural pictures for the showroom (all invented: a fictional house, generic sheets, a generic mini-digger).
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const COPPER = '#b4693a', CHAR = '#2f3236', STONE = '#e7e2d8';

export function wrap(ctx, text, x, y, maxW, lh, maxLines = 99) {
  const words = text.split(' '); let line = ''; let n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return y; } else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

function house(ctx, ox, oy, s, lit) {
  // fictional single-storey house with a lean-to, gable roof, warm windows
  ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s);
  ctx.fillStyle = '#d9d2c2'; ctx.fillRect(0, 0, 300, 120);              // walls
  ctx.fillStyle = '#c9c0ad'; ctx.fillRect(300, 30, 120, 90);             // annex
  ctx.fillStyle = '#5a4636'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(150, -70); ctx.lineTo(320, 0); ctx.fill(); // roof
  ctx.fillStyle = '#4b3a2d'; ctx.beginPath(); ctx.moveTo(290, 30); ctx.lineTo(420, 30); ctx.lineTo(420, 10); ctx.lineTo(300, 14); ctx.fill();
  const win = lit ? '#ffd27a' : '#9fb4c4';
  ctx.fillStyle = win; [[24, 34, 54, 50], [110, 34, 54, 50], [220, 34, 54, 50]].forEach((r) => ctx.fillRect(...r));
  ctx.fillStyle = '#6b4a30'; ctx.fillRect(186 - 80, 52, 0, 0);
  ctx.fillRect(330, 52, 36, 68);                                         // door
  ctx.fillStyle = win; ctx.fillRect(376, 50, 28, 36);
  ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 3; [[24, 34, 54, 50], [110, 34, 54, 50], [220, 34, 54, 50], [376, 50, 28, 36]].forEach((r) => ctx.strokeRect(...r));
  ctx.restore();
}

export function houseExt() {
  const [c, x] = mk(1280, 900);
  const g = x.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#27345a'); g.addColorStop(0.55, '#d98a5e'); g.addColorStop(1, '#f0c48a');
  x.fillStyle = g; x.fillRect(0, 0, 1280, 900);
  x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.globalAlpha = Math.random() * 0.7; x.fillRect(Math.random() * 1280, Math.random() * 220, 2, 2); } x.globalAlpha = 1;
  x.fillStyle = '#6d6a5a'; x.beginPath(); x.moveTo(0, 520); x.bezierCurveTo(300, 440, 600, 520, 900, 450); x.lineTo(1280, 500); x.lineTo(1280, 900); x.lineTo(0, 900); x.fill();
  x.fillStyle = '#4c5640'; x.fillRect(0, 600, 1280, 300);
  house(x, 330, 440, 1.7, true);
  x.fillStyle = '#1f2a1d'; [[150, 560, 70], [1150, 580, 90], [1010, 600, 55]].forEach(([cx, cy, r]) => { x.fillRect(cx - 7, cy, 14, 90); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); });
  x.fillStyle = 'rgba(255,210,122,.25)'; x.fillRect(0, 760, 1280, 140);
  return c;
}

export function houseInt() {
  const [c, x] = mk(1280, 900);
  x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, 1280, 620); x.fillStyle = '#b79b78'; x.fillRect(0, 620, 1280, 280);
  x.fillStyle = '#d6cbb7'; x.fillRect(0, 0, 1280, 70);
  x.fillStyle = '#8fb0cc'; x.fillRect(120, 130, 380, 330); x.fillStyle = '#e9f3ff'; x.fillRect(130, 140, 360, 310);
  x.fillStyle = '#6b4a30'; [310].forEach((mx) => x.fillRect(mx - 4, 130, 8, 330)); x.fillRect(120, 290, 380, 8);
  x.fillStyle = '#8a8f7a'; x.fillRect(640, 410, 460, 150); x.fillRect(640, 340, 460, 70);      // sofa
  x.fillStyle = '#73786a'; x.fillRect(620, 400, 40, 170); x.fillRect(1080, 400, 40, 170);
  x.fillStyle = '#5a4636'; x.fillRect(720, 600, 300, 36); x.fillRect(730, 636, 12, 70); x.fillRect(996, 636, 12, 70);
  x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(900, 140, 36, 0, 7); x.fill(); x.fillStyle = '#4b3a2d'; x.fillRect(898, 0, 4, 104);
  x.fillStyle = 'rgba(255,210,122,.18)'; x.beginPath(); x.moveTo(860, 170); x.lineTo(940, 170); x.lineTo(1100, 620); x.lineTo(700, 620); x.fill();
  return c;
}

export function housePlan() {
  const [c, x] = mk(1280, 900);
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 1280, 900);
  x.translate(640, 470);
  const iso = (px, py, pz) => [(px - pz) * 0.866, (px + pz) * 0.5 - py];
  const box = (X, Z, W, D, Y0, H, top, side) => {
    const P = (px, py, pz) => iso(px, py, pz);
    const poly = (pts, col) => { x.fillStyle = col; x.strokeStyle = '#555'; x.lineWidth = 2; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke(); };
    poly([P(X, Y0 + H, Z), P(X + W, Y0 + H, Z), P(X + W, Y0 + H, Z + D), P(X, Y0 + H, Z + D)], top);
    poly([P(X, Y0, Z + D), P(X + W, Y0, Z + D), P(X + W, Y0 + H, Z + D), P(X, Y0 + H, Z + D)], side);
    poly([P(X + W, Y0, Z), P(X + W, Y0, Z + D), P(X + W, Y0 + H, Z + D), P(X + W, Y0 + H, Z)], side === '#d8d0c0' ? '#c4bba8' : '#bbb');
  };
  // 3D floor plan: floor, low walls with rooms
  const rooms = [[-260, -150, 300, 200, '#e9dfc9'], [40, -150, 220, 200, '#e0d4bb'], [-260, 50, 180, 170, '#dcd0b6'], [-80, 50, 340, 170, '#efe6d3']];
  rooms.forEach(([X, Z, W, D, col]) => box(X, Z, W, D, 0, 6, col, '#cfc6b3'));
  const wall = (X, Z, W, D) => box(X, Z, W, D, 6, 70, '#8b857a', '#d8d0c0');
  wall(-260, -150, 520, 8); wall(-260, -150, 8, 370); wall(-260, 212, 520, 8); wall(252, -150, 8, 370); wall(36, -150, 8, 120); wall(-84, 50, 8, 170); wall(-80, 46, 120, 8);
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = CHAR; x.font = '600 34px sans-serif'; x.fillText('3D · Planta / Plan', 40, 70);
  return c;
}

function sheetBase(title) {
  const [c, x] = mk(900, 1200);
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 900, 1200);
  x.strokeStyle = '#444'; x.lineWidth = 4; x.strokeRect(24, 24, 852, 1152);
  x.fillStyle = CHAR; x.font = '700 54px sans-serif'; x.fillText(title, 56, 104);
  x.fillStyle = COPPER; x.fillRect(56, 124, 220, 6);
  x.fillStyle = '#777'; x.font = '24px sans-serif'; x.fillText('Projeto casa redonda · Roundhouse project', 56, 1148);
  return [c, x];
}
// Same members as assets/roundhouse/data/geometry.json (mm, +x east, +y north). Anonymous project.
const RH = {
  R: 5000, plinth: 400, head: 2655,
  posts: [[-5000, -6000], [5000, -6000], [-5000, 6000], [5000, 6000], [0, -5000], [5000, 0], [0, 5000], [-5000, 0], [0, 0]],
  ext: [[9000, -6000], [9000, 0], [9000, 6000]],
  beamXs: [-5000, 0, 5000, 9000],
  roof: { x0: -6000, x1: 10500, y0: -6200, y1: 6200 }, tan: 0.1227845609029046,
};
const soffit = (y) => 2127.215 + (y + 6000) * RH.tan;
export function sheetPlan() {
  const [c, x] = sheetBase('PLANTA · PLAN');
  const cx = 450, cy = 620, s = 620 / 16500;
  const P = (hx, hy) => [cx + hx * s, cy - hy * s];
  x.setLineDash([10, 7]); x.strokeStyle = '#7a8494'; x.lineWidth = 2;
  const [ax, ay] = P(RH.roof.x0, RH.roof.y1), [bx, by] = P(RH.roof.x1, RH.roof.y0);
  x.strokeRect(ax, ay, bx - ax, by - ay);
  RH.beamXs.forEach((bxm) => { const [p, q] = P(bxm, RH.roof.y1), [, r] = P(bxm, RH.roof.y0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke(); });
  x.setLineDash([]);
  x.strokeStyle = '#8a8373'; x.lineWidth = Math.max(8, RH.plinth * s); x.beginPath(); x.arc(cx, cy, RH.R * s, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = CHAR; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, RH.R * s, 0, Math.PI * 2); x.stroke();
  x.fillStyle = CHAR; const pw = 10;
  [...RH.posts, ...RH.ext].forEach(([hx, hy]) => { const [p, q] = P(hx, hy); x.fillRect(p - pw / 2, q - pw / 2, pw, pw); });
  x.strokeStyle = COPPER; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + RH.R * s, cy); x.stroke();
  x.fillStyle = COPPER; x.beginPath(); x.arc(cx, cy, 4, 0, Math.PI * 2); x.fill();
  x.fillStyle = CHAR; x.font = '600 26px sans-serif'; x.fillText('Parede redonda · Round wall', cx - 80, cy + RH.R * s + 48);
  x.strokeStyle = CHAR; x.lineWidth = 2;
  x.beginPath(); x.moveTo(120, 220); x.lineTo(120, 170); x.stroke();
  x.beginPath(); x.moveTo(112, 182); x.lineTo(120, 170); x.lineTo(128, 182); x.stroke();
  x.font = '700 26px sans-serif'; x.textAlign = 'center'; x.fillText('N', 120, 162); x.textAlign = 'left';
  return c;
}
export function sheetCut() {
  const [c, x] = sheetBase('ALÇADO · ELEVATION');
  const e0 = 80, gy = 980, es = 740 / 12400;
  const E = (hy, z) => [e0 + (hy + 6200) * es, gy - z * es];
  x.fillStyle = CHAR; x.font = '600 28px sans-serif'; x.fillText('Alçado nascente · East elevation', 56, 200);
  x.strokeStyle = CHAR; x.lineWidth = 2; x.beginPath(); x.moveTo(e0 - 10, gy); x.lineTo(e0 + 12400 * es + 10, gy); x.stroke();
  x.fillStyle = '#c9c0ad';
  { const [p, q] = E(-RH.R, RH.plinth), [r] = E(RH.R, 0); x.fillRect(p, q, r - p, RH.plinth * es); x.strokeStyle = CHAR; x.lineWidth = 1.5; x.strokeRect(p, q, r - p, RH.plinth * es); }
  x.fillStyle = 'rgba(210, 186, 150, 0.9)';
  { const [p, q] = E(-RH.R, RH.head), [r, t] = E(RH.R, RH.plinth); x.fillRect(p, q, r - p, t - q); x.strokeStyle = CHAR; x.strokeRect(p, q, r - p, t - q); }
  x.strokeStyle = CHAR; x.lineWidth = 4;
  [[-6000, 2127], [-5000, 2250], [0, 3044], [5000, 3478], [6000, 3601]].forEach(([hy, z]) => {
    const [p, q] = E(hy, z), [, r] = E(hy, 0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke();
  });
  x.lineWidth = 5; x.beginPath();
  { const [p, q] = E(-6200, 2127 - 60), [r, t] = E(6200, 3601 + 80); x.moveTo(p, q); x.lineTo(r, t); }
  x.stroke();
  x.fillStyle = 'rgba(70, 130, 80, 0.4)';
  x.beginPath();
  { const [p, q] = E(-6200, 2127 - 60), [r, t] = E(6200, 3601 + 80); x.moveTo(p, q); x.lineTo(r, t); x.lineTo(r, t - 16); x.lineTo(p, q - 16); }
  x.closePath(); x.fill();
  x.fillStyle = CHAR; x.font = '600 26px sans-serif';
  x.fillText('7°', E(200, 3300)[0], E(200, 3300)[1] - 12);
  return c;
}
export function sheetMat() {
  const [c, x] = sheetBase('ESTRUTURA · FRAME');
  x.fillStyle = CHAR; x.font = '600 26px sans-serif';
  x.fillText('Postes, vigas e madres · Posts, beams and purlins', 56, 200);
  const cx = 450, cy = 640, s = 560 / 16500;
  const P = (hx, hy) => [cx + hx * s, cy - hy * s];
  x.strokeStyle = '#c9c0ad'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, RH.R * s, 0, Math.PI * 2); x.stroke();
  x.setLineDash([8, 6]); x.strokeStyle = '#7a8494'; x.lineWidth = 2;
  const [ax, ay] = P(RH.roof.x0, RH.roof.y1), [bx, by] = P(RH.roof.x1, RH.roof.y0);
  x.strokeRect(ax, ay, bx - ax, by - ay); x.setLineDash([]);
  x.strokeStyle = COPPER; x.lineWidth = 5;
  RH.beamXs.forEach((bxm) => { const [p, q] = P(bxm, RH.roof.y1), [, r] = P(bxm, RH.roof.y0); x.beginPath(); x.moveTo(p, q); x.lineTo(p, r); x.stroke(); });
  x.fillStyle = CHAR;
  [...RH.posts, ...RH.ext].forEach(([hx, hy]) => { const [p, q] = P(hx, hy); x.fillRect(p - 7, q - 7, 14, 14); });
  const legend = [['#2f3236', 'Postes · Posts'], [COPPER, 'Vigas · Beams'], ['#7a8494', 'Cobertura · Roof outline']];
  legend.forEach((row, i) => {
    const y = 1020 + i * 36;
    x.fillStyle = row[0]; x.fillRect(56, y - 16, 28, 16);
    x.fillStyle = CHAR; x.font = '500 24px sans-serif'; x.fillText(row[1], 100, y);
  });
  return c;
}
function table(x, rows, y0, cols, rowH) {
  x.font = '30px sans-serif';
  rows.forEach((r, i) => {
    const y = y0 + i * rowH; x.fillStyle = i === 0 ? '#eee' : (i % 2 ? '#fff' : '#f6f3ec'); x.fillRect(56, y - 34, 788, rowH);
    x.fillStyle = i === 0 ? CHAR : '#333'; r.forEach((cell, j) => { x.font = (i === 0 ? '700 ' : '') + '28px sans-serif'; x.fillText(cell, cols[j], y); });
  });
}
export function diggerPic() {
  const [c, x] = mk(1280, 900);
  const g = x.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#9ec2de'); g.addColorStop(1, '#eaf0e0'); x.fillStyle = g; x.fillRect(0, 0, 1280, 900);
  x.fillStyle = '#9aa58a'; x.beginPath(); x.moveTo(0, 420); x.bezierCurveTo(300, 330, 700, 450, 1280, 360); x.lineTo(1280, 900); x.lineTo(0, 900); x.fill();
  x.fillStyle = '#8c7a5a'; x.fillRect(0, 640, 1280, 260);
  x.fillStyle = '#6e5e43'; x.beginPath(); x.ellipse(930, 700, 230, 40, 0, 0, 7); x.fill();
  // mini excavator
  x.save(); x.translate(380, 520);
  x.fillStyle = '#222'; x.fillRect(0, 130, 300, 60); x.fillStyle = '#444'; for (let i = 0; i < 9; i++) x.fillRect(12 + i * 32, 190, 18, 8);
  x.fillStyle = '#d9731f'; x.fillRect(30, 50, 220, 80); x.fillRect(150, -20, 100, 70);
  x.fillStyle = '#9fc1d8'; x.fillRect(160, -10, 80, 50);
  x.strokeStyle = '#222'; x.lineWidth = 6; x.strokeRect(150, -20, 100, 70);
  x.strokeStyle = '#d9731f'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(240, 80); x.lineTo(380, 10); x.lineTo(500, 140); x.stroke();
  x.strokeStyle = '#333'; x.lineWidth = 8; x.beginPath(); x.moveTo(300, 90); x.lineTo(350, 50); x.stroke();
  x.fillStyle = '#222'; x.beginPath(); x.moveTo(490, 130); x.lineTo(560, 140); x.lineTo(540, 190); x.lineTo(480, 175); x.fill();
  x.fillStyle = '#d9731f'; x.fillRect(-40, 150, 50, 40);
  x.restore();
  return c;
}

// v0.9.3 (AP-30): the rental card is about days, not hours. Words only, no figures of money.
export function rentDays() {
  const [c, x] = mk(900, 440);
  x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 900, 440); x.fillStyle = COPPER; x.fillRect(0, 0, 900, 80);
  x.fillStyle = '#fff'; x.font = '700 46px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Per day · Ao dia', 450, 42);
  const nm = ['1', '2', '3', '4', '5', '6', '7'];
  nm.forEach((n, i) => { const px = 60 + i * 114; x.fillStyle = i === 0 ? '#1f74d9' : '#fffdf8'; x.strokeStyle = '#8c8372'; x.lineWidth = 3; x.fillRect(px, 104, 100, 110); x.strokeRect(px, 104, 100, 110); x.fillStyle = i === 0 ? '#fff' : CHAR; x.font = '700 58px Georgia, serif'; x.fillText(n, px + 50, 150);
    x.strokeStyle = COPPER; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(px + 28, 188); x.lineTo(px + 44, 204); x.lineTo(px + 74, 172); x.stroke(); });
  x.fillStyle = CHAR; x.font = '600 30px sans-serif'; x.fillText('A week or more: a better daily rate', 450, 260); x.fillText('Uma semana ou mais: tarifa diária melhor', 450, 300);
  x.fillStyle = '#777'; x.font = '26px sans-serif'; x.fillText('Hourly hire is possible too', 450, 360); x.fillText('O aluguer à hora também é possível', 450, 396);
  return c;
}

// v0.9.3: the sign over the rental desk (no prices)
export function rentalSign() {
  const [c, x] = mk(1400, 460); x.fillStyle = '#2b2e31'; x.fillRect(0, 0, 1400, 460); x.strokeStyle = '#e7c9a8'; x.lineWidth = 6; x.strokeRect(24, 24, 1352, 412);
  x.fillStyle = COPPER; x.fillRect(24, 24, 1352, 18); x.textAlign = 'center'; x.fillStyle = '#e7c9a8'; x.font = '700 150px Georgia, serif'; x.fillText('Aluguer', 560, 205); x.font = 'italic 100px Georgia, serif'; x.fillText('Hire', 1085, 205);
  x.fillStyle = COPPER; x.fillRect(900, 80, 6, 160);
  x.fillStyle = '#e7c9a8'; x.font = '600 50px sans-serif'; x.fillText('Balcão de aluguer · Rental desk', 700, 300); x.font = '600 42px sans-serif'; x.fillStyle = '#b9a58d'; x.fillText('Ao dia · Per day', 700, 372);
  return c;
}

export function siteMock() {
  const [c, x] = mk(1280, 800);
  x.fillStyle = '#d8d3c8'; x.fillRect(0, 0, 1280, 800);
  // laptop
  x.fillStyle = '#222'; x.fillRect(80, 90, 760, 480); x.fillStyle = '#f7f5f0'; x.fillRect(96, 106, 728, 448);
  x.fillStyle = CHAR; x.fillRect(96, 106, 728, 54); x.fillStyle = COPPER; x.fillRect(116, 124, 26, 18);
  x.fillStyle = '#eee'; x.font = '22px sans-serif'; ['Serviços', 'Projetos', 'Contacto'].forEach((t, i) => x.fillText(t, 560 + i * 90, 141));
  x.fillStyle = CHAR; x.font = '700 40px sans-serif'; x.fillText('Gabinete Exemplo', 130, 260); x.font = '24px sans-serif'; x.fillStyle = '#555'; x.fillText('Serviços claros, orçamento simples.', 130, 300);
  x.fillStyle = COPPER; x.fillRect(130, 330, 190, 48); x.fillStyle = '#fff'; x.fillText('Contactar', 160, 363);
  [0, 1, 2].forEach((i) => { x.fillStyle = '#e4dfd2'; x.fillRect(130 + i * 230, 420, 200, 100); });
  x.fillStyle = '#bbb'; x.fillRect(40, 570, 840, 22);
  // phone
  x.fillStyle = '#222'; x.fillRect(920, 150, 250, 520); x.fillStyle = '#f7f5f0'; x.fillRect(934, 174, 222, 472);
  x.fillStyle = CHAR; x.fillRect(934, 174, 222, 44); x.fillStyle = CHAR; x.font = '700 28px sans-serif'; x.fillText('Gabinete', 954, 262);
  x.fillStyle = COPPER; x.fillRect(954, 290, 130, 40); [0, 1, 2].forEach((i) => { x.fillStyle = '#e4dfd2'; x.fillRect(954, 360 + i * 90, 182, 70); });
  return c;
}
export function aperto() {
  const [c, x] = mk(900, 600);
  x.fillStyle = '#34373b'; x.fillRect(0, 0, 900, 600);
  x.strokeStyle = COPPER; x.lineWidth = 16; x.beginPath(); x.arc(360, 250, 110, 0, 7); x.stroke(); x.beginPath(); x.arc(540, 250, 110, 0, 7); x.stroke();
  x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(330, 260); x.lineTo(420, 290); x.lineTo(450, 230); x.lineTo(510, 270); x.stroke();
  x.fillStyle = '#e7e2d8'; x.font = '700 90px sans-serif'; x.textAlign = 'center'; x.fillText('Aperto', 450, 480);
  x.fillStyle = COPPER; x.font = '600 36px sans-serif'; x.fillText('em breve · coming soon', 450, 540);
  return c;
}
export function workshopPic() {
  const [c, x] = mk(1000, 700);
  x.fillStyle = '#3a3d40'; x.fillRect(0, 0, 1000, 700);
  const g = x.createRadialGradient(500, 330, 10, 500, 330, 380); g.addColorStop(0, '#ffd9a0'); g.addColorStop(0.15, '#c76a2a'); g.addColorStop(0.5, 'rgba(60,40,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 700);
  x.fillStyle = '#1b1d1f'; x.fillRect(120, 470, 760, 160); x.fillStyle = '#8b8f94'; x.fillRect(120, 440, 760, 30);
  x.fillStyle = '#b4693a'; x.beginPath(); x.ellipse(500, 400, 110, 40, 0, 0, 7); x.fill(); x.fillRect(390, 300, 220, 100);
  x.fillStyle = '#d98d5a'; x.beginPath(); x.ellipse(500, 300, 110, 38, 0, 0, 7); x.fill();
  return c;
}
export function phoneIcon() {
  const [c, x] = mk(900, 300);
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 900, 300);
  x.fillStyle = CHAR; x.fillRect(120, 40, 100, 200); x.fillStyle = '#9fc1d8'; x.fillRect(128, 56, 84, 160);
  x.fillStyle = COPPER; x.font = '700 70px sans-serif'; x.fillText('→', 260, 165);
  x.strokeStyle = CHAR; x.lineWidth = 8; x.strokeRect(360, 60, 240, 160); x.fillStyle = '#9fc1d8'; x.fillRect(368, 68, 224, 144); x.fillStyle = '#bbb'; x.fillRect(330, 222, 300, 14);
  x.fillStyle = CHAR; x.font = '26px sans-serif'; x.fillText('browser · no app, no login', 640, 120); x.fillText('browser · sem app, sem login', 640, 160);
  return c;
}

// ---- language-dependent canvases ----
export function drawWelcome(c, text, title) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = '#f3efe6'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = COPPER; x.fillRect(40, 40, 8, c.height - 80);
  x.fillStyle = CHAR; x.font = '700 50px Georgia, serif'; x.fillText(title, 80, 90);
  x.font = '31px Georgia, serif'; x.fillStyle = '#33363a'; wrap(x, text, 80, 150, c.width - 150, 44);
}
export function drawSteps(c, steps) {
  const x = c.getContext('2d'); x.fillStyle = '#34373b'; x.fillRect(0, 0, c.width, c.height);
  const n = steps.length, w = (c.width - 60) / n;
  steps.forEach((s, i) => {
    const X = 30 + i * w; x.fillStyle = i === 3 ? COPPER : '#4a4e53'; x.beginPath(); x.moveTo(X, 40); x.lineTo(X + w - 26, 40); x.lineTo(X + w - 6, c.height / 2); x.lineTo(X + w - 26, c.height - 40); x.lineTo(X, c.height - 40); x.lineTo(X + 20, c.height / 2); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.font = '600 30px sans-serif'; x.textAlign = 'center'; wrap(x, s, X + w / 2 - 4, c.height / 2 - 4, w - 70, 34, 2); x.textAlign = 'left';
  });
}
export function drawSheetCover(c, title, lines) {
  const x = c.getContext('2d'); x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = COPPER; x.fillRect(40, 60, 120, 8); x.fillStyle = CHAR; x.font = '700 54px sans-serif'; x.fillText(title, 40, 140);
  x.font = '30px sans-serif'; x.fillStyle = '#555'; lines.forEach((l, i) => x.fillText(l, 40, 200 + i * 44));
  x.fillStyle = '#ddd'; for (let i = 0; i < 6; i++) x.fillRect(40, 420 + i * 40, c.width - 80 - (i % 3) * 120, 14);
}
export function signCanvas(sub) {
  const [c, x] = mk(1400, 720);
  x.fillStyle = '#2b2e31'; x.fillRect(0, 0, 1400, 720);
  x.fillStyle = '#c9794a'; x.font = '700 150px Georgia, serif'; x.textAlign = 'center'; x.fillText('Ingo Diederich', 700, 330);
  x.fillStyle = '#c9794a'; x.fillRect(430, 380, 540, 6);
  x.fillStyle = '#e7e2d8'; x.font = '600 62px sans-serif'; x.fillText(sub, 700, 500);
  return c;
}
export function plaqueCanvas() {
  const [c, x] = mk(1000, 420);
  const g = x.createLinearGradient(0, 0, 1000, 420); g.addColorStop(0, '#c9794a'); g.addColorStop(0.5, '#d89162'); g.addColorStop(1, '#a95f33'); x.fillStyle = g; x.fillRect(0, 0, 1000, 420);
  x.strokeStyle = '#7d4524'; x.lineWidth = 6; x.strokeRect(24, 24, 952, 372);
  x.fillStyle = '#3d2314'; x.textAlign = 'center'; x.font = '700 110px Georgia, serif'; x.fillText('Ingo Diederich', 500, 210); x.font = '600 48px sans-serif'; x.fillText('NIF 304071374', 500, 320);
  return c;
}
export function numberCanvas() {
  const [c, x] = mk(256, 256); x.fillStyle = '#2b2e31'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#c9794a'; x.font = '700 150px Georgia, serif'; x.textAlign = 'center'; x.fillText('ID', 128, 170); return c;
}
export function markerCanvas() {
  const [c, x] = mk(128, 128);
  x.fillStyle = 'rgba(180,105,58,.95)'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke();
  x.fillStyle = '#fff'; x.font = '700 78px Georgia, serif'; x.textAlign = 'center'; x.fillText('i', 64, 90); return c;
}
export function skyCanvas() {
  const [c, x] = mk(8, 512); const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#7fa6cf'); g.addColorStop(0.55, '#bcd3e6'); g.addColorStop(0.78, '#e9eef0'); g.addColorStop(1, '#eef0ea'); x.fillStyle = g; x.fillRect(0, 0, 8, 512); return c;
}
export function noiseTex(base, var_, size = 256, blocks = 0) {
  const [c, x] = mk(size, size); x.fillStyle = base; x.fillRect(0, 0, size, size);
  const id = x.getImageData(0, 0, size, size);
  for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * var_; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  x.putImageData(id, 0, 0);
  if (blocks) { x.strokeStyle = 'rgba(70,64,54,.35)'; x.lineWidth = 3; const bh = size / blocks;
    for (let r = 0; r < blocks; r++) { const y = r * bh; x.beginPath(); x.moveTo(0, y); x.lineTo(size, y); x.stroke(); const off = r % 2 ? size / 4 : 0; for (let k = 0; k < 2; k++) { const px = off + k * size / 2; x.beginPath(); x.moveTo(px, y); x.lineTo(px, y + bh); x.stroke(); } } }
  return c;
}
export function timberTex(base, size = 256, vertical = true, boards = 8) {
  const [c, x] = mk(size, size); x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < boards; i++) { x.fillStyle = `rgba(60,36,16,${0.05 + Math.random() * 0.12})`; if (vertical) x.fillRect(i * size / boards, 0, size / boards, size); else x.fillRect(0, i * size / boards, size, size / boards);
    x.fillStyle = 'rgba(40,24,10,.5)'; if (vertical) x.fillRect(i * size / boards, 0, 2, size); else x.fillRect(0, i * size / boards, size, 2); }
  for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(60,36,16,.08)'; if (vertical) x.fillRect(Math.random() * size, Math.random() * size, 1, 20 + Math.random() * 40); else x.fillRect(Math.random() * size, Math.random() * size, 20 + Math.random() * 40, 1); }
  return c;
}

// ================= revised-brief additions =================
export function attach() {
  const [c, x] = mk(1200, 500); x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 1200, 500);
  x.strokeStyle = CHAR; x.fillStyle = '#d9731f'; x.lineWidth = 6; x.font = '600 28px sans-serif';
  // bucket
  x.beginPath(); x.moveTo(60, 150); x.lineTo(230, 150); x.lineTo(260, 270); x.lineTo(90, 300); x.closePath(); x.fill(); x.stroke(); x.fillStyle = CHAR; x.fillText('Digging bucket', 50, 360);
  // grapple
  x.fillStyle = '#8a9096'; x.beginPath(); x.moveTo(380, 140); x.lineTo(400, 140); x.lineTo(420, 280); x.lineTo(470, 300); x.lineTo(460, 320); x.lineTo(390, 300); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(520, 140); x.lineTo(500, 140); x.lineTo(480, 280); x.lineTo(500, 300); x.lineTo(540, 300); x.closePath(); x.fill(); x.stroke(); x.fillStyle = CHAR; x.fillText('Hydraulic grapple', 360, 360);
  // cleaning bucket
  x.fillStyle = '#d9731f'; x.beginPath(); x.moveTo(660, 200); x.lineTo(900, 190); x.lineTo(920, 270); x.lineTo(680, 290); x.closePath(); x.fill(); x.stroke(); x.fillStyle = CHAR; x.fillText('Cleaning bucket', 660, 360);
  // rake
  x.strokeStyle = '#555'; x.lineWidth = 10; x.beginPath(); x.moveTo(980, 160); x.lineTo(1140, 160); x.stroke(); x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(990 + i * 28, 160); x.lineTo(990 + i * 28, 270); x.stroke(); } x.fillStyle = CHAR; x.fillText('Rake', 1030, 360);
  x.font = '24px sans-serif'; x.fillStyle = '#777'; x.fillText('Rippa R10 type · illustration', 50, 460);
  return c;
}
export function mapPic() {
  const [c, x] = mk(1200, 800);
  x.fillStyle = '#e9e1c8'; x.fillRect(0, 0, 1200, 800);
  x.fillStyle = '#c9d9b0'; [[80, 100, 420, 260], [600, 380, 480, 320], [700, 60, 380, 200]].forEach((r) => x.fillRect(...r));
  x.strokeStyle = '#9db7c9'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 500); x.bezierCurveTo(300, 380, 520, 640, 1200, 460); x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(200, 0); x.lineTo(380, 800); x.moveTo(0, 300); x.lineTo(1200, 260); x.stroke();
  const heart = (px, py, col, s = 1) => { x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = col; x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-60, -20, -30, -70, 0, -34); x.bezierCurveTo(30, -70, 60, -20, 0, 20); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); x.restore(); };
  heart(300, 220, '#1f6b3a'); heart(760, 470, '#c9794a'); heart(930, 170, '#1f6b3a'); heart(480, 620, '#c9794a'); heart(180, 520, '#1f6b3a');
  x.fillStyle = CHAR; x.font = '600 28px sans-serif'; x.fillText('wild asparagus', 220, 270); x.fillText('extra tomatoes', 700, 520); x.fillText('fig tree', 880, 220);
  x.font = '700 40px Georgia, serif'; x.fillText('Abundia', 40, 60);
  return c;
}
export function drawLadder(c, rungs, motto, mottoPt, title = 'Ladder of Freedom') {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = '#f3efe0'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#1f4a33'; x.fillRect(0, 0, c.width, 14);
  x.font = '700 40px Georgia, serif'; x.fillStyle = '#1f4a33'; x.fillText(title, 36, 76);
  x.font = '34px Georgia, serif'; rungs.forEach((r, i) => { x.fillStyle = i % 2 ? '#7a5d2a' : '#1f4a33'; x.fillText((rungs.length - i) + '  ' + r, 36, 150 + i * 70); });
  x.font = 'italic 28px Georgia, serif'; x.fillStyle = '#3d3d3d'; x.fillText('“' + motto + '”', 36, c.height - 70); x.font = 'italic 24px Georgia, serif'; x.fillStyle = '#6d6d6d'; x.fillText(mottoPt, 36, c.height - 30);
}
export function drawFacade(c, name, sub) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.textAlign = 'center'; x.fillStyle = '#2c3036'; x.font = '300 150px "Helvetica Neue", Arial, sans-serif'; x.fillText(name, c.width / 2, 190);
  x.fillStyle = '#b4693a'; x.fillRect(c.width / 2 - 260, 235, 520, 4); x.fillStyle = '#8f4f26'; x.font = '300 52px "Helvetica Neue", Arial, sans-serif'; x.fillText(sub, c.width / 2, 320);
}
export function drawContactPlate(c, line) {
  const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#b9703f'); g.addColorStop(0.5, '#d49662'); g.addColorStop(1, '#a35d32'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#7d4524'; x.lineWidth = 4; x.strokeRect(10, 10, c.width - 20, c.height - 20); x.fillStyle = '#3a2112'; x.font = '600 26px sans-serif'; x.textAlign = 'center';
  const parts = line.split(' · '); const half = Math.ceil(parts.length / 2); x.fillText(parts.slice(0, half).join(' · '), c.width / 2, 50); x.fillText(parts.slice(half).join(' · '), c.width / 2, 92);
}
export function plainSign(text, sub, bg = '#2b2e31', fg = '#e7c9a8') {
  const [c, x] = mk(1200, 400); x.fillStyle = bg; x.fillRect(0, 0, 1200, 400); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(24, 24, 1152, 352);
  x.fillStyle = fg; x.textAlign = 'center'; x.font = '700 120px Georgia, serif'; x.fillText(text, 600, 210); if (sub) { x.font = '600 62px sans-serif'; x.fillText(sub, 600, 310); } return c;
}
export function storyboard(i) {
  const [c, x] = mk(640, 400); const g = x.createLinearGradient(0, 0, 0, 400); const pal = [['#7fb2e0', '#e8f1f8'], ['#e8a265', '#f6dcae'], ['#27345a', '#d98a5e'], ['#0e1428', '#2c3558']][i % 4]; g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); x.fillStyle = g; x.fillRect(0, 0, 640, 400);
  x.fillStyle = '#3d4b3a'; x.fillRect(0, 300, 640, 100);
  x.save(); x.translate(200, 210); x.scale(1.15, 1.15);
  drawRhIcon(x, i);
  x.restore();
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(6, 6, 628, 388); x.fillStyle = '#fff'; x.font = '600 28px sans-serif'; x.fillText('Shot ' + (i + 1), 24, 44); return c;
}
function drawRhIcon(x, stage) {
  // 7° mono-pitch roof over a round wall; stage 0 pad, 1 posts, 2 walls open, 3 roof on
  x.strokeStyle = '#6b5340'; x.lineWidth = 10; x.beginPath(); x.ellipse(0, 40, 120, 36, 0, 0, Math.PI * 2); x.stroke();
  if (stage >= 1) {
    x.fillStyle = '#8b5a32';
    [[-90, 20], [90, 20], [-70, -10], [110, -10], [0, 40], [40, 8], [-40, 8]].forEach(([px, pz]) => { x.fillRect(px - 5, pz - 70, 10, 70); });
  }
  if (stage >= 2) {
    x.fillStyle = 'rgba(226, 207, 172, 0.92)'; x.beginPath(); x.ellipse(0, 10, 100, 30, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(0, -55, 100, 28, 0, 0, Math.PI * 2); x.fill();
    x.fillRect(-100, -55, 200, 65);
    x.fillStyle = '#1d2a38'; [-60, -10, 50].forEach((wx) => x.fillRect(wx, -30, 22, 28));
  }
  if (stage >= 3) {
    x.fillStyle = '#4a8a52'; x.beginPath(); x.moveTo(-140, 8); x.lineTo(160, -70); x.lineTo(160, -54); x.lineTo(-140, 24); x.closePath(); x.fill();
  }
}
export function sketchTex(kind) {
  const [c, x] = mk(256, 256); x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#46536a'; x.lineWidth = 3; x.lineCap = 'round';
  const L = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
  if (kind === 0) { L(40, 190, 40, 100, 128, 50, 216, 100, 216, 190, 40, 190); L(100, 190, 100, 130, 150, 130, 150, 190); }
  else if (kind === 1) { x.strokeRect(40, 60, 176, 130); L(40, 125, 216, 125); L(128, 60, 128, 125); x.setLineDash([8, 6]); L(30, 215, 226, 215); x.setLineDash([]); }
  else if (kind === 2) { L(30, 200, 80, 90, 130, 150, 190, 60, 230, 200); L(30, 200, 230, 200); }
  else if (kind === 3) { x.beginPath(); x.arc(128, 128, 70, 0, 7); x.stroke(); L(128, 58, 128, 198); L(58, 128, 198, 128); }
  else { L(50, 70, 200, 70); L(50, 110, 170, 110); L(50, 150, 190, 150); L(50, 190, 130, 190); }
  return c;
}
export function tradeSign(label) {
  const [c, x] = mk(512, 192); x.fillStyle = '#2f3236'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#c9794a'; x.lineWidth = 8; x.strokeRect(8, 8, 496, 176);
  x.fillStyle = '#f0e6d8'; x.font = '700 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 256, 100); return c;
}
export function glowTex() {
  const [c, x] = mk(128, 128); const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,0.9)'); g.addColorStop(0.5, 'rgba(255,170,80,0.28)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
}
export function glassTex() {
  const [c, x] = mk(128, 128); x.fillStyle = 'rgba(170,205,225,0.20)'; x.fillRect(0, 0, 128, 128);
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,200,130,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(30,35,40,0.75)'; x.fillRect(0, 0, 3, 128); x.fillRect(0, 0, 128, 2); return c;
}
export function duskSky() {
  const [c, x] = mk(8, 512); const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#16213f'); g.addColorStop(0.35, '#34507f'); g.addColorStop(0.62, '#7c8fb4'); g.addColorStop(0.8, '#d6a58a'); g.addColorStop(1, '#6d6a78'); x.fillStyle = g; x.fillRect(0, 0, 8, 512); return c;
}
export function pavingTex() {
  const [c, x] = mk(256, 256); x.fillStyle = '#3a4659'; x.fillRect(0, 0, 256, 256);
  const id = x.getImageData(0, 0, 256, 256); for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - 0.5) * 14; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } x.putImageData(id, 0, 0);
  x.strokeStyle = 'rgba(8,12,20,.55)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.stroke(); } return c;
}
// looping animation on the hall wall: the Roundhouse project, light slides day -> night
export function drawAnimFrame(c, t) {
  const x = c.getContext('2d'), W = c.width, H = c.height, ph = (t % 14) / 14; // 0..1
  const d = Math.max(0, Math.min(1, ph < 0.5 ? ph * 2 : 2 - ph * 2)); // 0 day -> 1 night -> 0
  const mix = (a, b, k) => Math.round(a + (b - a) * k);
  const top = `rgb(${mix(120, 14, d)},${mix(175, 20, d)},${mix(225, 45, d)})`, bot = `rgb(${mix(235, 70, d)},${mix(225, 60, d)},${mix(200, 80, d)})`;
  const g = x.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = `rgb(${mix(90, 24, d)},${mix(120, 34, d)},${mix(80, 30, d)})`; x.fillRect(0, H * 0.68, W, H * 0.32);
  const sx = W * (0.1 + ph * 0.8), sy = H * (0.55 - Math.sin(ph * Math.PI) * 0.45); x.fillStyle = d < 0.7 ? '#ffe9a8' : '#dfe6ff'; x.beginPath(); x.arc(sx, sy, 26, 0, 7); x.fill();
  const orbit = Math.sin(t * 0.5) * 0.18; x.save(); x.translate(W * (0.5 + orbit * 0.4), H * 0.58); const sc = 1 + orbit * 0.45; x.scale(sc, sc);
  // round wall + 7° roof (not the old rectangular gable house)
  x.fillStyle = `rgb(${mix(180, 80, d)},${mix(160, 70, d)},${mix(130, 60, d)})`;
  x.beginPath(); x.ellipse(0, 20, 130, 40, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = `rgb(${mix(226, 140, d)},${mix(207, 125, d)},${mix(172, 110, d)})`;
  x.beginPath(); x.ellipse(0, -70, 120, 36, 0, 0, Math.PI * 2); x.fill();
  x.fillRect(-120, -70, 240, 90);
  x.fillStyle = d > 0.35 ? '#ffd27a' : '#1d2a38';
  [-70, -10, 60].forEach((wx) => x.fillRect(wx, -40, 28, 36));
  x.fillStyle = `rgb(${mix(74, 30, d)},${mix(138, 70, d)},${mix(82, 40, d)})`;
  x.beginPath(); x.moveTo(-170, 10); x.lineTo(190, -95); x.lineTo(190, -78); x.lineTo(-170, 26); x.closePath(); x.fill();
  x.restore();
}
// v0.3 facade sign: name (never translated) and slogan, light lettering for the dusk glass
export function drawFacadeSign(c, name, slogan) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const cx = W / 2;
  // soft dark plate behind both lines, so the letters pop against the lit glass
  x.font = '300 210px "Helvetica Neue", "Segoe UI", Arial, sans-serif'; try { x.letterSpacing = '16px'; } catch (e) { /* older canvas */ }
  const nameW = Math.min(x.measureText(name).width, W - 80);
  x.font = 'italic 600 150px Georgia, "Times New Roman", serif'; try { x.letterSpacing = '2px'; } catch (e) { /* */ }
  const slogW = Math.min(x.measureText(slogan).width, W - 80);
  const pw = Math.max(nameW, slogW) + 160, ph = 430, px0 = cx - pw / 2, py0 = 40;
  const plate = x.createLinearGradient(cx, py0, cx, py0 + ph);
  plate.addColorStop(0, 'rgba(0,0,0,0)'); plate.addColorStop(0.12, 'rgba(0,0,0,0.42)'); plate.addColorStop(0.5, 'rgba(0,0,0,0.55)'); plate.addColorStop(0.88, 'rgba(0,0,0,0.40)'); plate.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = plate; x.beginPath();
  const r = 70; x.moveTo(px0 + r, py0); x.lineTo(px0 + pw - r, py0); x.quadraticCurveTo(px0 + pw, py0, px0 + pw, py0 + r); x.lineTo(px0 + pw, py0 + ph - r); x.quadraticCurveTo(px0 + pw, py0 + ph, px0 + pw - r, py0 + ph); x.lineTo(px0 + r, py0 + ph); x.quadraticCurveTo(px0, py0 + ph, px0, py0 + ph - r); x.lineTo(px0, py0 + r); x.quadraticCurveTo(px0, py0, px0 + r, py0); x.closePath(); x.fill();

  const letter = (text, y, font, tracking, fill, outline, halo, maxW) => {
    x.font = font; try { x.letterSpacing = tracking; } catch (e) { /* */ }
    // dark halo / shade (no warm bloom)
    x.shadowColor = 'rgba(0,0,0,0.9)'; x.shadowBlur = halo; x.shadowOffsetY = 3; x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillText(text, cx, y, maxW);
    x.shadowBlur = 0; x.shadowOffsetY = 0;
    // thin dark outline so the shape stays crisp against the facade
    x.lineJoin = 'round'; x.miterLimit = 2; x.strokeStyle = 'rgba(6,6,8,0.95)'; x.lineWidth = outline; x.strokeText(text, cx, y, maxW);
    // a very tight, quiet warm edge, then a crisp fill (not white-hot)
    x.shadowColor = 'rgba(255,200,130,0.35)'; x.shadowBlur = 8; x.fillStyle = fill; x.fillText(text, cx, y, maxW);
    x.shadowBlur = 0; x.fillText(text, cx, y, maxW);
  };
  letter(name, 205, '300 210px "Helvetica Neue", "Segoe UI", Arial, sans-serif', '16px', '#f4ebdc', 16, 28, W - 80);
  // copper rule, quietly lit, with a thin dark edge
  x.strokeStyle = 'rgba(20,12,8,0.85)'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 330, 250); x.lineTo(cx + 330, 250); x.stroke();
  x.strokeStyle = '#e0a56a'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 330, 250); x.lineTo(cx + 330, 250); x.stroke();
  letter(slogan, 430, 'italic 600 150px Georgia, "Times New Roman", serif', '2px', '#ead3b0', 10, 18, W - 60);
}
// soft dark shade plate behind the facade sign (drawn once, not language-dependent)
export function signShade() {
  const [c, x] = mk(1024, 256);
  const g = x.createRadialGradient(512, 128, 30, 512, 128, 520);
  g.addColorStop(0, 'rgba(0,0,0,0.58)'); g.addColorStop(0.5, 'rgba(0,0,0,0.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 256); return c;
}
// kept for anything that still calls the old name
export function signBackglow() { return signShade(); }
// vertical wash used by the in-ground facade uplights (bright at the base, fades up, soft sides)
export function uplightWash() {
  const [c, x] = mk(128, 512);
  const img = x.getImageData(0, 0, 128, 512), d = img.data;
  for (let y = 0; y < 512; y++) {
    const t = (511 - y) / 511, up = Math.pow(1 - t, 1.35), a0 = (t < 0.06 ? t / 0.06 : 1) * up;
    for (let px = 0; px < 128; px++) {
      const k = a0 * Math.exp(-Math.pow((px - 64) / 36, 2)) * 0.7, i = (y * 128 + px) * 4;
      d[i] = 255; d[i + 1] = 200 - t * 40; d[i + 2] = 120 + t * 10; d[i + 3] = k * 255;
    }
  }
  x.putImageData(img, 0, 0); return c;
}
// v0.3 totem at the car park: dark stone, name + slogan + small trades line
export function drawTotem(c, name, slogan, sub) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#1c1f24'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b4693a'; x.lineWidth = 6; x.strokeRect(14, 14, W - 28, H - 28);
  x.textAlign = 'center'; x.fillStyle = '#f4efe6'; x.font = '300 120px "Helvetica Neue", Arial, sans-serif'; x.fillText(name.split(' ')[0], W / 2, 230); x.fillText(name.split(' ').slice(1).join(' '), W / 2, 360);
  x.fillStyle = '#ffb36b'; x.fillRect(W / 2 - 120, 410, 240, 5);
  x.fillStyle = '#ffd9b0'; x.font = 'italic 54px Georgia, serif'; wrap(x, slogan, W / 2, 500, W - 90, 64, 3);
  x.fillStyle = '#9aa0a8'; x.font = '36px "Helvetica Neue", Arial, sans-serif'; wrap(x, sub, W / 2, H - 110, W - 90, 44, 2);
}

export function lilyPadTex() {
  const [c, x] = mk(256, 256);
  x.clearRect(0, 0, 256, 256);
  const g = x.createRadialGradient(128, 120, 8, 128, 128, 124);
  g.addColorStop(0, '#5e9a52'); g.addColorStop(0.45, '#3d7a3c'); g.addColorStop(0.82, '#2a5a32'); g.addColorStop(1, 'rgba(20,50,28,0)');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 122, 0.22, Math.PI * 2 - 0.22); x.lineTo(128, 128); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(20,40,22,0.35)'; x.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.64; x.beginPath(); x.moveTo(128, 128); x.quadraticCurveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70, 128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); x.stroke(); }
  x.fillStyle = 'rgba(180,220,120,0.18)'; x.beginPath(); x.arc(110, 108, 36, 0, Math.PI * 2); x.fill();
  return c;
}
export function lilyPetalTex(kind) {
  const [c, x] = mk(128, 256);
  const inner = kind === 'pink' ? 'rgba(255,160,190,0.2)' : 'rgba(255,248,220,0.15)';
  const mid = kind === 'pink' ? '#ff9bb8' : '#fff8f0';
  const tip = kind === 'pink' ? '#ffe6ee' : '#ffffff';
  const blush = kind === 'pink' ? '#e85a8c' : '#ffe8c8';
  x.clearRect(0, 0, 128, 256);
  const g = x.createLinearGradient(64, 250, 64, 8);
  g.addColorStop(0, blush); g.addColorStop(0.28, mid); g.addColorStop(0.78, tip); g.addColorStop(1, tip);
  x.fillStyle = g; x.beginPath(); x.moveTo(64, 248); x.bezierCurveTo(14, 200, 10, 80, 64, 10); x.bezierCurveTo(118, 80, 114, 200, 64, 248); x.closePath(); x.fill();
  x.strokeStyle = inner; x.lineWidth = 2; x.beginPath(); x.moveTo(64, 236); x.quadraticCurveTo(64, 120, 64, 22); x.stroke();
  return c;
}


// v0.5.1: picture inside the roundhouse portal (a round cob wall under a green mono-pitch roof, dusk light)
export function drawRoundhousePortal(c, title, sub) {
  const x = c.getContext('2d'), W = c.width, H = c.height;
  const g = x.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, '#2c3b66'); g.addColorStop(0.6, '#d98a5e'); g.addColorStop(1, '#f2c78e');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { x.globalAlpha = 0.25 + ((i * 37) % 10) / 14; x.fillRect((i * 97) % W, (i * 53) % 190, 2, 2); } x.globalAlpha = 1;
  x.fillStyle = '#6d6a5a'; x.beginPath(); x.moveTo(0, 470); x.bezierCurveTo(140, 400, 300, 470, 430, 410); x.lineTo(W, 450); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = '#566342'; x.fillRect(0, 520, W, H - 520);
  // round wall
  x.fillStyle = '#d8c8aa'; x.fillRect(150, 400, 270, 150); x.beginPath(); x.ellipse(285, 550, 135, 26, 0, 0, Math.PI); x.fill();
  x.fillStyle = 'rgba(80,60,40,.18)'; x.fillRect(335, 400, 85, 150); x.beginPath(); x.ellipse(385, 550, 35, 24, 0, 0, Math.PI); x.fill();
  x.fillStyle = '#ffd27a'; [[180, 448, 52, 62], [248, 448, 52, 62]].forEach((r) => x.fillRect(...r)); x.fillStyle = '#7a4e2c'; x.fillRect(340, 456, 44, 94);
  x.strokeStyle = '#4a3624'; x.lineWidth = 3; [[180, 448, 52, 62], [248, 448, 52, 62]].forEach((r) => x.strokeRect(...r));
  // posts + mono-pitch green roof
  x.fillStyle = '#9a6a3c'; [112, 190, 380, 458].forEach((px) => x.fillRect(px - 6, 392, 12, 190));
  x.fillStyle = '#3f8f4a'; x.beginPath(); x.moveTo(70, 400); x.lineTo(418, 352); x.lineTo(500, 396); x.lineTo(112, 440); x.closePath(); x.fill();
  x.fillStyle = '#2d6a37'; x.beginPath(); x.moveTo(70, 400); x.lineTo(112, 440); x.lineTo(112, 452); x.lineTo(70, 412); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,210,122,.22)'; x.fillRect(0, 700, W, 160);
  // title band
  x.fillStyle = 'rgba(47,50,54,.88)'; x.fillRect(0, H - 150, W, 150);
  x.fillStyle = '#f0d3b0'; x.textAlign = 'center'; x.font = '700 50px Georgia, serif'; x.fillText(title, W / 2, H - 82);
  x.fillStyle = '#d9c3a6'; x.font = '600 28px sans-serif'; x.fillText(sub, W / 2, H - 36);
}
