// v0.8.5 (AP-18): the APERTO PLATFORM wall. v0.8.8: moved from the Websites corner to the west wall of its own room in the office wing.
// One animated flow diagram (client posts -> craftsman responds -> they talk and agree -> client pays into a protected account ->
// craftsman works, the money is there -> money released when the agreed work is done) and two benefit panels.
// All three are clickable frames for the 'platform' item (info card + voice). No numbers, no prices.
import * as THREE from 'three';

const INK = '#2b2e31', COPPER = '#b4693a', CREAM = '#f6f1e6', GREEN = '#4b7a4f', NAVY = '#27345a';
const T = {
  title: { en: 'APERTO PLATFORM', pt: 'PLATAFORMA APERTO' },
  sub: { en: 'Clients and real craftsmen, with the money protected', pt: 'Clientes e verdadeiros artesãos, com o dinheiro protegido' },
  steps: {
    en: ['The client posts a project', 'A craftsman responds', 'They talk and agree', 'The client pays into a protected account', 'The craftsman works, knowing the money is there', 'Money released when the agreed work is done'],
    pt: ['O cliente publica um projeto', 'Um artesão responde', 'Falam e chegam a acordo', 'O cliente paga para uma conta protegida', 'O artesão trabalha, sabendo que o dinheiro está lá', 'Dinheiro libertado quando o trabalho combinado está feito'],
  },
  foot: { en: 'The handshake is worth something.', pt: 'O aperto de mão vale alguma coisa.' },
  client: { h: { en: 'For the client', pt: 'Para o cliente' }, b: {
    en: ['Quality that lasts. Value you can trust.', 'Cheap work disappoints, gets redone or falls apart.', 'Real craftsmen who know and love the job work faster and better.', 'Work that lasts, done properly.'],   // v0.9.0
    pt: ['Qualidade que dura. Valor em que se pode confiar.', 'O trabalho barato desilude, é refeito ou desfaz-se.', 'Artesãos a sério, que conhecem e amam o ofício, trabalham mais depressa e melhor.', 'Um trabalho que dura, bem feito.'] } },   // v0.9.0 PT-DRAFT
  craft: { h: { en: 'For the craftsman', pt: 'Para o artesão' }, b: {
    en: ['Pay protected: the money is already set aside.', 'Fair terms for skilled work.', 'Pick the jobs as they appear.', 'More chances to earn than working alone.', 'No chasing payments.'],
    pt: ['Pagamento protegido: o dinheiro já está reservado.', 'Condições justas para trabalho de qualidade.', 'Escolha os trabalhos à medida que surgem.', 'Mais oportunidades de ganho do que a trabalhar sozinho.', 'Sem andar a perseguir pagamentos.'] } },
};
const wrap = (x, text, maxW) => { const words = text.split(' '), lines = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > maxW && l) { lines.push(l); l = w; } else l = t; } if (l) lines.push(l); return lines; };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

// icons, drawn around (0,0) in a ~120 px box
const ICON = [
  (x) => { x.fillStyle = '#fff'; rr(x, -34, -46, 68, 92, 8); x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke(); x.fillStyle = COPPER; [-22, -4, 14].forEach((y, i) => { x.fillRect(-20, y, 40 - i * 8, 6); }); x.fillStyle = GREEN; x.beginPath(); x.arc(24, 30, 14, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(18, 30); x.lineTo(23, 35); x.lineTo(31, 24); x.stroke(); },
  (x) => { x.fillStyle = '#d9b48f'; x.beginPath(); x.arc(-8, -18, 20, 0, 7); x.fill(); x.fillStyle = NAVY; x.beginPath(); x.ellipse(-8, 30, 34, 30, 0, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; rr(x, 8, -52, 50, 34, 10); x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.fillStyle = COPPER; [0, 1, 2].forEach((i) => { x.beginPath(); x.arc(22 + i * 12, -35, 3.5, 0, 7); x.fill(); }); },
  (x) => { x.fillStyle = '#d9b48f'; rr(x, -58, -8, 54, 26, 12); x.fill(); x.fillStyle = '#c99a72'; rr(x, 4, -8, 54, 26, 12); x.fill(); x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 4; [[-6, -2, 6, 12], [-14, 6, -2, 16], [6, -2, 16, 10]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }); x.fillStyle = COPPER; x.beginPath(); x.arc(0, -34, 10, 0, 7); x.fill(); },
  (x) => { x.fillStyle = NAVY; x.beginPath(); x.moveTo(0, -52); x.lineTo(42, -34); x.lineTo(42, 4); x.quadraticCurveTo(42, 38, 0, 54); x.quadraticCurveTo(-42, 38, -42, 4); x.lineTo(-42, -34); x.closePath(); x.fill(); x.fillStyle = '#e8c36a'; x.beginPath(); x.arc(0, -4, 20, 0, 7); x.fill(); x.strokeStyle = NAVY; x.lineWidth = 5; x.beginPath(); x.arc(0, -4, 12, 0, 7); x.stroke(); },
  (x) => { x.save(); x.rotate(-0.7); x.fillStyle = '#7a5a3a'; x.fillRect(-6, -8, 12, 64); x.fillStyle = '#8a9096'; rr(x, -30, -34, 60, 30, 6); x.fill(); x.restore(); x.fillStyle = '#e8c36a'; x.beginPath(); x.arc(30, 30, 18, 0, 7); x.fill(); x.strokeStyle = NAVY; x.lineWidth = 4; x.beginPath(); x.arc(30, 30, 9, 0, 7); x.stroke(); },
  (x) => { x.fillStyle = '#d9b48f'; rr(x, -58, -4, 54, 26, 12); x.fill(); x.fillStyle = '#c99a72'; rr(x, 4, -4, 54, 26, 12); x.fill(); x.fillStyle = '#e8c36a'; [[-30, -40], [0, -52], [30, -40]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 13, 0, 7); x.fill(); }); x.strokeStyle = NAVY; x.lineWidth = 3; [[-30, -40], [0, -52], [30, -40]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 6, 0, 7); x.stroke(); }); },
];

export function createPlatformWall(o) {
  const { scene, M, frame, langDraw, tickers, view, marker, phone } = o;
  const X = (o.x ?? 0) + 0.03, ROT = Math.PI / 2;   // v0.9.0: 3 cm off the west-wall plaster so the frame back is not coplanar with it
  let L = 'en';

  // ---- animated flow (3 x 2 snake) ----
  const FW = 1280, FH = 1200, fc = document.createElement('canvas'); fc.width = FW; fc.height = FH; const fx = fc.getContext('2d');
  const NODE = [[230, 360], [640, 360], [1050, 360], [230, 800], [640, 800], [1050, 800]];
  const R0 = 106;
  const PATH = (i) => { const a = NODE[i], b = NODE[i + 1]; return i === 2 ? [[1050, 585], [1050, 640], [230, 640], [230, 800 - R0 - 12]] : [[a[0] + R0 + 12, a[1]], [b[0] - R0 - 12, b[1]]]; };
  const pointAt = (poly, u) => { let tot = 0; const L = []; for (let k = 0; k < poly.length - 1; k++) { const l = Math.hypot(poly[k + 1][0] - poly[k][0], poly[k + 1][1] - poly[k][1]); L.push(l); tot += l; } let d = u * tot; for (let k = 0; k < L.length; k++) { if (d <= L[k] || k === L.length - 1) { const f = Math.min(1, d / L[k]); return [poly[k][0] + (poly[k + 1][0] - poly[k][0]) * f, poly[k][1] + (poly[k + 1][1] - poly[k][1]) * f]; } d -= L[k]; } return poly[poly.length - 1]; };
  function drawFlow(t) {
    const x = fx; x.clearRect(0, 0, FW, FH);
    const g = x.createLinearGradient(0, 0, 0, FH); g.addColorStop(0, '#1f2638'); g.addColorStop(1, '#2d2f36'); x.fillStyle = g; x.fillRect(0, 0, FW, FH);
    x.fillStyle = '#e7c9a8'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '700 92px Georgia, serif'; x.fillText(T.title[L], FW / 2, 118);
    x.fillStyle = '#c9c2b4'; x.font = '500 38px Inter, system-ui, sans-serif'; x.fillText(T.sub[L], FW / 2, 182);
    const CYC = 18, ph = ((t % CYC) / CYC) * 7.2, stage = Math.min(6, ph);    // 0..6 along the flow, then a short rest
    // connectors
    for (let i = 0; i < 5; i++) {
      const poly = PATH(i), done = stage >= i + 1;
      x.strokeStyle = done ? '#e7c9a8' : 'rgba(231,201,168,0.28)'; x.lineWidth = 8; x.setLineDash(done ? [] : [14, 14]); x.lineJoin = 'round';
      x.beginPath(); poly.forEach((q, k) => (k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke(); x.setLineDash([]);
      if (done) { const e = poly[poly.length - 1], pr = poly[poly.length - 2], ang = Math.atan2(e[1] - pr[1], e[0] - pr[0]); x.fillStyle = '#e7c9a8'; x.save(); x.translate(e[0], e[1]); x.rotate(ang); x.beginPath(); x.moveTo(6, 0); x.lineTo(-16, -13); x.lineTo(-16, 13); x.closePath(); x.fill(); x.restore(); }
    }
    // travelling token (a glowing dot; the coin from step four onwards)
    if (stage < 5.98) {
      const i = Math.min(4, Math.floor(stage)), [px, py] = pointAt(PATH(i), stage - i);
      const coin = i >= 3; x.fillStyle = coin ? 'rgba(232,195,106,0.35)' : 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(px, py, 26, 0, 7); x.fill();
      x.fillStyle = coin ? '#e8c36a' : '#fff'; x.beginPath(); x.arc(px, py, 14, 0, 7); x.fill();
    }
    // nodes
    NODE.forEach(([cx, cy], i) => {
      const on = stage >= i - 0.05, cur = Math.floor(stage) === i && stage < 6;
      x.save(); x.translate(cx, cy);
      if (cur) { const pr = 1 + 0.05 * Math.sin(t * 5); x.scale(pr, pr); x.fillStyle = 'rgba(231,201,168,0.22)'; x.beginPath(); x.arc(0, 0, 124, 0, 7); x.fill(); }
      x.globalAlpha = on ? 1 : 0.5; x.fillStyle = on ? CREAM : '#cfc8ba'; x.beginPath(); x.arc(0, 0, 106, 0, 7); x.fill(); x.strokeStyle = on ? COPPER : '#8a8f96'; x.lineWidth = 8; x.stroke();
      x.save(); x.scale(1.08, 1.08); ICON[i](x); x.restore(); x.restore();
      x.globalAlpha = on ? 1 : 0.5;
      x.fillStyle = on ? '#fff' : '#9aa0a8'; x.font = '600 36px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      const lines = wrap(x, T.steps[L][i], 330); lines.forEach((ln, k) => x.fillText(ln, cx, cy + 156 + k * 42 - (i >= 3 ? 0 : 0)));
      x.globalAlpha = 1;
    });
    // protected account badge under step four, lit when money is in
    x.fillStyle = '#e7c9a8'; x.font = 'italic 600 42px Georgia, serif'; x.fillText(T.foot[L], FW / 2, FH - 30);
    tx.needsUpdate = true;
  }
  const tx = new THREE.CanvasTexture(fc); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;

  // ---- benefit panels ----
  const mkPanel = (key, accent) => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 560; const x = c.getContext('2d');
    return { c, t: (() => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })(), draw() {
      x.fillStyle = CREAM; x.fillRect(0, 0, 1280, 560); x.fillStyle = accent; x.fillRect(0, 0, 1280, 18); x.fillRect(0, 0, 18, 560);
      x.fillStyle = INK; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 64px Georgia, serif'; x.fillText(T[key].h[L], 64, 104);
      x.font = '500 38px Inter, system-ui, sans-serif'; let y = 172;
      T[key].b[L].forEach((b, i) => { x.fillStyle = accent; x.beginPath(); x.arc(76, y - 12, 9, 0, 7); x.fill(); x.fillStyle = i === 0 ? INK : '#3b3f45'; x.font = (i === 0 ? '700 ' : '500 ') + '38px Inter, system-ui, sans-serif'; const lines = wrap(x, b, 1100); lines.forEach((ln, k) => x.fillText(ln, 108, y + k * 46)); y += lines.length * 46 + 14; });
      this.t.needsUpdate = true;
    } };
  };
  const pc = mkPanel('client', COPPER), pk = mkPanel('craft', GREEN);

  // ---- frames on the wall (inside face of the x = 9 wall, either side of the door at z -34..-32) ----
  const fmat = M.charInt || M.char;
  // v0.8.8: the wall moved to the west wall of its own room (office wing, z -27..-38); the wall is solid below the glass band at 2.9 m
  const flow = frame(null, 2.6, 2.44, new THREE.Vector3(X, 1.6, -29.9), ROT, 'platform', { mat: fmat, border: 0.05, tex: tx });
  const cl = frame(null, 2.7, 1.18, new THREE.Vector3(X, 2.2, -34.6), ROT, 'platform', { mat: fmat, border: 0.05, tex: pc.t });
  const cr = frame(null, 2.7, 1.18, new THREE.Vector3(X, 0.95, -34.6), ROT, 'platform', { mat: fmat, border: 0.05, tex: pk.t });
  // a slim name plate above the door
  const nc = document.createElement('canvas'); nc.width = 1200; nc.height = 220; const nx = nc.getContext('2d');
  const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 4;
  const nameDraw = () => { nx.fillStyle = '#2b2e31'; nx.fillRect(0, 0, 1200, 220); nx.strokeStyle = '#e7c9a8'; nx.lineWidth = 5; nx.strokeRect(14, 14, 1172, 192); nx.fillStyle = '#e7c9a8'; nx.textAlign = 'center'; nx.font = '700 96px Georgia, serif'; nx.fillText(T.title[L], 600, 112); nx.font = '600 40px Inter, system-ui, sans-serif'; nx.fillStyle = '#c9c2b4'; nx.fillText(L === 'pt' ? 'toque para ver como funciona' : 'tap to see how it works', 600, 172); nt.needsUpdate = true; };
  // v0.8.8: the name plate hangs from the ceiling in front of the door from the House process hall (faces the hall)
  const SG = o.sign || { pos: [-11.0, 3.62, -26.62], rotY: 0 };
  const nm = frame(null, 1.9, 0.35, new THREE.Vector3(SG.pos[0], SG.pos[1], SG.pos[2]), SG.rotY, 'platform', { mat: fmat, border: 0.03, tex: nt });
  // v0.8.8: the same name, large, on the room side of the partition (faces north, west of the door)
  const IN = o.inner || { pos: [-16.2, 2.55, -27.20], rotY: Math.PI, w: 4.2 };   // v0.9.0: 3 cm off the partition face (wall is 25 cm thick at z -27)
  const nmIn = frame(null, IN.w, IN.w * 220 / 1200, new THREE.Vector3(IN.pos[0], IN.pos[1], IN.pos[2]), IN.rotY, 'platform', { mat: fmat, border: 0.04, tex: nt });
  langDraw.push((l) => { L = l === 'pt' ? 'pt' : 'en'; pc.draw(); pk.draw(); nameDraw(); drawFlow(clock); });

  let clock = 0, acc = 0; const every = phone ? 1 / 8 : 1 / 15; const cam = o.camera;
  tickers.push((dt) => {
    clock += dt; acc += dt; if (acc < every) return; acc = 0;
    // only animate while the wall can be seen (inside the Websites room) or while it is the zoomed item
    const c = cam && cam(); if (c && !(c.x > -21.5 && c.x < -8.5 && c.z < -26.5 && c.z > -38.5)) return;   // v0.8.8: the Platform room
    drawFlow(clock);
  });
  // the zoom view comes from data/rooms/websites.json (views: platform)
  marker('platform', 0, new THREE.Vector3(X + 0.2, 3.25, -29.9));
  return { frames: [flow, cl, cr, nm, nmIn], state: () => ({ L, clock }) };
}
