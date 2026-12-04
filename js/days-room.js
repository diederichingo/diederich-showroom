// v0.5.0 365 Days room: walkable 3D of the live site. Data from js/days-data.js (public snapshot).
import * as THREE from 'three';
import { SNAPSHOT, UI, PILLAR_ORDER, STATUS_COL, dayPillText, journeyState, catLabel, stLabel, pillarCounts, journeyByCategory, itemsIn } from './days-data.js?v=0.6.4.1';

const NAVY = 0x102536, GOLD = 0xb3944f, PAPER = 0xeee5cd, INK = 0x283025;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ctx2d(c) { const x = c.getContext('2d'); x.textBaseline = 'alphabetic'; return x; }
function wrap(x, text, cx, y, maxW, lineH, maxLines = 8) {
  const words = String(text || '').split(/\s+/); let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > maxW && line) { x.fillText(line, cx, y); y += lineH; line = w; if (++n >= maxLines) { line = ''; break; } }
    else line = t;
  }
  if (line) x.fillText(line, cx, y);
  return y;
}

export function buildDaysRoom(A) {
  const { scene, M, box, bbox, cyl, colBox, pick, view, marker, langDraw, tex, tickers, std, warm } = A;
  const days = { boards: {}, list: [], tick: () => {} };
  const paperM = warm(PAPER, { roughness: 0.85 });
  const navyM = std(NAVY, { roughness: 0.6 });
  const goldM = std(GOLD, { roughness: 0.45, metalness: 0.35, emissive: GOLD, emissiveIntensity: 0.12 });
  const terra = warm(0xb5653a, { roughness: 0.9 });
  const leaf = M.leaf, leafD = M.leafDark, timber = M.timber, tLight = M.timberLight, soil = M.soil, copper = M.copper, steel = M.steel;

  const tag = (mesh, id, vi = 0) => { pick(mesh, id, vi); mesh.userData.days = id; return mesh; };
  const tagG = (g, id, vi = 0) => { g.traverse((m) => m.isMesh && tag(m, id, vi)); return g; };
  const look = (id, center, normal, w, h, minD = 1.6) => { view(id, center.clone(), normal.clone(), { w, h }, { minD, sizeP: { w, h } }); };

  // ---------- typography boards ----------
  function board(id, w, h, px, py, drawer, pos, rotY, frameMat = copper) {
    const c = canvas(Math.round(px), Math.round(py));
    const mat = new THREE.MeshBasicMaterial({ map: tex(c), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; scene.add(g);
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), frameMat.clone()); g.add(f);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); pl.position.z = 0.045; g.add(pl);
    tag(pl, id, 0); tag(f, id, 0);
    langDraw.push((L) => { drawer(ctx2d(c), c, L); mat.map.needsUpdate = true; });
    const nrm = V(Math.sin(rotY), 0, Math.cos(rotY));
    look(id, pos.clone().add(V(0, 0, 0)), nrm, w, h, Math.max(1.5, w * 0.7));
    days.boards[id] = { c, mat };
    days.list.push({ id, c, g, w, h });   // v0.6.3: swipe cards fly from here
    return g;
  }

  const fontSerif = (w, style = '600') => `${style} ${w}px "Cormorant Garamond", Georgia, serif`;
  const fontSans = (w, style = '500') => `${style} ${w}px Montserrat, system-ui, sans-serif`;

  function paintPaper(x, c, navy = '#102536') {
    x.fillStyle = '#eee5cd'; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = '#b3944f'; x.lineWidth = 8; x.strokeRect(10, 10, c.width - 20, c.height - 20);
  }

  // ---------- HERO lintel above the west door (x=9, z≈-6) ----------
  {
    const pos = V(9.28, 3.82, -6.0);
    board('days_hero', 3.6, 1.15, 1400, 460, (x, c, L) => {
      paintPaper(x, c);
      x.fillStyle = '#102536'; x.textAlign = 'center';
      x.font = fontSerif(64, '700');
      x.fillText(L === 'pt' ? '365 Days' : '365 Days', 700, 120);
      x.font = fontSerif(42, '600');
      x.fillText(L === 'pt' ? 'Liberdade e Abundância' : 'Freedom and Abundance', 700, 175);
      x.fillStyle = '#b3944f'; x.font = fontSans(22); x.fillText('—  ❧  —', 700, 220);
      x.fillStyle = '#283025'; x.font = fontSerif(32, '500');
      const hero = L === 'pt' ? UI.hero.pt : UI.hero.en;
      wrap(x, hero, 700, 275, 1280, 38, 2);
      // day pill
      const pill = dayPillText(L);
      x.fillStyle = '#102536';
      const pw = Math.max(280, x.measureText(pill).width + 80), ph = 70;
      roundRect(x, 700 - pw / 2, 340, pw, ph, 24); x.fill();
      x.fillStyle = '#eee5cd'; x.font = fontSans(28, '600'); x.fillText(pill, 700, 386);
    }, pos, Math.PI / 2, navyM);
    days.hero = days.boards.days_hero;
    tickers.push(() => {
      const L = days.lang || 'en';
      const key = dayPillText(L) + L;
      if (days._pill === key) return;
      days._pill = key;
      // force redraw via last lang
      if (days.redrawHero) days.redrawHero(L);
    });
    // spiritual plaque, south of the door
    board('days_hero', 0.9, 0.7, 640, 500, (x, c, L) => {
      paintPaper(x, c);
      x.fillStyle = '#283025'; x.textAlign = 'center'; x.font = fontSerif(28, '500');
      wrap(x, L === 'pt' ? UI.gateway.pt : UI.gateway.en, 320, 160, 560, 42, 5);
    }, V(9.28, 1.55, -3.95), Math.PI / 2, goldM);
  }

  // live day counter plaque, north of the door (eye height)
  board('days_counter', 1.15, 0.85, 800, 600, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#102536'; x.textAlign = 'center';
    const s = journeyState();
    x.font = fontSerif(44, '700');
    x.fillText(s.mode === 'countdown' ? (L === 'pt' ? 'Faltam' : 'Starts in') : (L === 'pt' ? 'DIA' : 'DAY'), 400, 160);
    x.font = fontSerif(120, '700');
    x.fillStyle = '#b3944f';
    x.fillText(s.mode === 'countdown' ? String(s.startsIn) : String(s.day).padStart(3, '0'), 400, 300);
    x.fillStyle = '#283025'; x.font = fontSans(28, '500');
    x.fillText(dayPillText(L), 400, 380);
    x.font = fontSans(22);
    x.fillText(L === 'pt' ? 'Dia 1 · 11 de dezembro de 2026' : 'Day 1 · 11 December 2026', 400, 440);
    x.fillText(L === 'pt' ? 'de 365' : 'of 365', 400, 510);
  }, V(9.28, 1.7, -8.15), Math.PI / 2, navyM);
  days.counter = days.boards.days_counter;
  days.lang = 'en';
  const redrawCounter = (L) => { days.lang = L; days._pill = ''; };
  langDraw.push(redrawCounter);
  tickers.push(() => {
    const L = days.lang || 'en';
    const key = dayPillText(L);
    if (days._cKey === key) return;
    days._cKey = key;
    // langDraw entries don't auto-rerun; paint via stored
    if (days.counter && days._paintCounter) days._paintCounter(L);
  });

  // ---------- LADDER + METER on north wall, west of workshop door ----------
  {
    const z = -9.72, x0 = 9.55;
    // slim timber posts beside the official ladder board (rungs are painted on the board, not in front of the text)
    bbox(x0 - 0.02, 0.15, z - 0.05, x0 + 0.06, 3.55, z + 0.02, timber);
    bbox(x0 + 1.34, 0.15, z - 0.05, x0 + 1.42, 3.55, z + 0.02, timber);
    days.rungs = [];
    board('days_ladder', 1.55, 2.35, 700, 1050, (x, c, L) => {
      x.fillStyle = '#102536'; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = '#b3944f'; x.lineWidth = 10; x.strokeRect(12, 12, c.width - 24, c.height - 24);
      x.fillStyle = '#eee5cd'; x.textAlign = 'center';
      x.font = fontSerif(54, '700'); x.fillText(L === 'pt' ? 'Escada da' : 'Ladder of', 350, 90);
      x.fillText(L === 'pt' ? 'Liberdade' : 'Freedom', 350, 145);
      const names = UI.rungs.map((r) => r[L] || r.en);
      // official page is Freedom at top, Awareness at bottom (active)
      names.forEach((n, i) => {
        const y = 210 + i * 90;
        const active = i === 5;
        x.fillStyle = active ? '#b3944f' : '#eee5cd';
        x.beginPath(); x.arc(90, y - 12, 16, 0, Math.PI * 2); x.fill();
        x.font = fontSans(active ? 32 : 28, active ? '600' : '500');
        x.textAlign = 'left'; x.fillText(n, 130, y);
      });
      x.textAlign = 'center'; x.font = fontSans(20); x.fillStyle = '#c9b79a';
      wrap(x, L === 'pt' ? UI.mottoShort.pt : UI.mottoShort.en, 350, 860, 620, 28, 2);
    }, V(x0 + 0.7, 2.15, z + 0.04), 0, navyM);

    // Transformation meter beside the ladder
    board('days_meter', 1.15, 1.7, 600, 900, (x, c, L) => {
      x.fillStyle = '#102536'; x.fillRect(0, 0, c.width, c.height);
      x.strokeStyle = '#b3944f'; x.lineWidth = 8; x.strokeRect(10, 10, c.width - 20, c.height - 20);
      const pct = SNAPSHOT.journey.transformationPercent;
      x.fillStyle = '#eee5cd'; x.textAlign = 'center';
      x.font = fontSerif(44, '600'); x.fillText(L === 'pt' ? 'Transformação' : 'Transformation', 300, 90);
      x.font = fontSerif(140, '700'); x.fillStyle = '#b3944f'; x.fillText(pct + '%', 300, 260);
      // bar
      x.fillStyle = '#1c3344'; x.fillRect(70, 320, 460, 36);
      x.fillStyle = '#b3944f'; x.fillRect(70, 320, 460 * pct / 100, 36);
      x.fillStyle = '#eee5cd'; x.font = fontSans(24);
      x.fillText(`${SNAPSHOT.counts.tracked} ${L === 'pt' ? 'itens acompanhados' : 'items tracked'}`, 300, 420);
      x.font = fontSans(22);
      x.fillText(`${SNAPSHOT.counts.established} ${L === 'pt' ? 'estabelecidos' : 'established'}`, 300, 520);
      x.fillText(`${SNAPSHOT.counts.transforming} ${L === 'pt' ? 'em transição' : 'in transition'}`, 300, 570);
      x.fillText(`${SNAPSHOT.counts.dependent} ${L === 'pt' ? 'ainda dependentes' : 'still dependent'}`, 300, 620);
      x.fillStyle = '#c9b79a'; x.font = fontSans(18);
      wrap(x, L === 'pt' ? UI.snapshot.pt : UI.snapshot.en, 300, 720, 520, 24, 3);
    }, V(x0 + 2.15, 1.85, z + 0.04), 0, navyM);
    look('days_ladder', V(x0 + 0.7, 1.8, z + 0.2), V(0, 0, 1), 1.6, 2.4, 1.8);
    look('days_meter', V(x0 + 2.15, 1.7, z + 0.2), V(0, 0, 1), 1.2, 1.7, 1.6);
  }

  // ---------- NEWS + JOURNAL + PLAN on the south wall (z≈-3.14) ----------
  const zS = -3.28;
  board('days_week', 1.7, 1.35, 900, 720, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(22, '600');
    x.fillText((L === 'pt' ? UI.thisWeek.pt : UI.thisWeek.en).toUpperCase(), 450, 70);
    x.fillStyle = '#102536'; x.font = fontSerif(36, '700');
    wrap(x, SNAPSHOT.week.label, 450, 130, 820, 42, 2);
    x.fillStyle = '#283025'; x.font = fontSans(22); x.textAlign = 'center';
    wrap(x, SNAPSHOT.week.summary, 450, 250, 820, 32, 10);
  }, V(10.5, 2.15, zS), Math.PI, copper);

  board('days_discovery', 1.35, 1.2, 800, 700, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(20, '600');
    x.fillText((L === 'pt' ? UI.discovery.pt : UI.discovery.en).toUpperCase(), 400, 70);
    x.fillStyle = '#283025'; x.font = fontSans(22);
    wrap(x, SNAPSHOT.currentDiscovery, 400, 140, 720, 32, 14);
  }, V(12.2, 2.1, zS), Math.PI, copper);

  board('days_homestead', 1.2, 1.15, 760, 700, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(20, '600');
    x.fillText((L === 'pt' ? UI.homestead.pt : UI.homestead.en).toUpperCase(), 380, 70);
    x.fillStyle = '#283025'; x.font = fontSans(22);
    wrap(x, SNAPSHOT.week.homestead, 380, 130, 680, 30, 14);
  }, V(13.7, 2.05, zS), Math.PI, copper);

  board('days_season', 1.2, 1.15, 760, 700, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(20, '600');
    x.fillText((L === 'pt' ? UI.season.pt : UI.season.en).toUpperCase(), 380, 70);
    x.fillStyle = '#283025'; x.font = fontSans(22);
    wrap(x, SNAPSHOT.week.season, 380, 130, 680, 30, 14);
  }, V(15.15, 2.05, zS), Math.PI, copper);

  board('days_journal', 1.35, 1.25, 800, 740, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(20, '600');
    x.fillText((L === 'pt' ? UI.journal.pt : UI.journal.en).toUpperCase(), 400, 70);
    x.fillStyle = '#102536'; x.font = fontSerif(32, '600');
    wrap(x, L === 'pt' ? UI.journalH.pt : UI.journalH.en, 400, 130, 720, 38, 2);
    x.fillStyle = '#283025'; x.font = fontSans(20);
    wrap(x, L === 'pt' ? UI.journalB.pt : UI.journalB.en, 400, 230, 720, 28, 12);
  }, V(16.7, 2.15, zS), Math.PI, navyM);

  // Plan wall (needs + invitation)
  board('days_plan', 1.9, 1.45, 1000, 760, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#b3944f'; x.textAlign = 'center'; x.font = fontSans(20, '600');
    x.fillText((L === 'pt' ? UI.plan.pt : UI.plan.en).toUpperCase(), 500, 64);
    x.fillStyle = '#102536'; x.font = fontSerif(28, '600');
    x.fillText(L === 'pt' ? UI.resources.pt : UI.resources.en, 500, 110);
    x.textAlign = 'left'; x.font = fontSans(22);
    SNAPSHOT.needs.slice(0, 8).forEach((n, i) => {
      const y = 165 + i * 68;
      x.fillStyle = STATUS_COL[n.status] || '#6a5a3a';
      x.fillRect(40, y - 28, 16, 36);
      x.fillStyle = '#283025';
      x.fillText(n.name, 70, y, 880);
    });
    x.textAlign = 'center'; x.font = fontSans(18); x.fillStyle = '#6a5a3a';
    x.fillText((L === 'pt' ? 'Toque para ler as 13 necessidades e o plano de cada jornada.' : 'Tap to read all 13 needs and each journey’s Now → Next → Aim.'), 500, 720);
  }, V(19.0, 2.25, zS), Math.PI, navyM);

  // needs tags under the plan board, all 13 clickable
  SNAPSHOT.needs.forEach((n, i) => {
    const col = i % 7, row = Math.floor(i / 7);
    const x = 17.4 + col * 0.48, y = 1.15 - row * 0.28, z = zS - 0.01;
    const m = box(x, y, z, 0.42, 0.2, 0.04, warm(new THREE.Color(STATUS_COL[n.status] || 0x6a5a3a).getHex(), { roughness: 0.7 }));
    tag(m, 'days_need_' + i, 0);
    look('days_need_' + i, V(x, y, z), V(0, 0, -1), 0.5, 0.3, 1.15);
  });

  // overview numbers plaque, east end of south wall high
  board('days_overview', 1.5, 0.85, 900, 500, (x, c, L) => {
    x.fillStyle = '#102536'; x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = '#b3944f'; x.lineWidth = 8; x.strokeRect(8, 8, c.width - 16, c.height - 16);
    x.fillStyle = '#eee5cd'; x.textAlign = 'center';
    x.font = fontSerif(36, '700'); x.fillText(L === 'pt' ? UI.overview.pt : UI.overview.en, 450, 70);
    const ctn = SNAPSHOT.counts;
    x.font = fontSans(28, '600');
    x.fillText(`${ctn.tracked}  ·  ${ctn.established}  ·  ${ctn.transforming}  ·  ${ctn.dependent}`, 450, 200);
    x.font = fontSans(20);
    x.fillText(L === 'pt' ? 'acompanhados · estabelecidos · em transição · dependentes' : 'tracked · established · in transition · dependent', 450, 250);
    x.fillStyle = '#b3944f'; x.font = fontSerif(72, '700');
    x.fillText(SNAPSHOT.journey.transformationPercent + '%', 450, 380);
    x.fillStyle = '#c9b79a'; x.font = fontSans(20);
    x.fillText(L === 'pt' ? UI.transform.pt : UI.transform.en, 450, 430);
  }, V(19.0, 3.35, zS), Math.PI, navyM);

  // live-site invitation
  board('days_site', 1.4, 0.45, 900, 280, (x, c, L) => {
    paintPaper(x, c);
    x.fillStyle = '#102536'; x.textAlign = 'center'; x.font = fontSans(22, '600');
    wrap(x, L === 'pt' ? UI.siteInvite.pt : UI.siteInvite.en, 450, 100, 820, 32, 2);
    x.font = fontSans(20); x.fillStyle = '#b3944f';
    x.fillText('echoofcoherence.world/365-days', 450, 200);
  }, V(10.5, 3.35, zS), Math.PI, goldM);

  // ---------- TRACKED-ITEM SHELF (south-east, all 99 clickable) ----------
  {
    const x0 = 17.15, z0 = -4.35;
    // cabinet body
    bbox(x0, 0, z0 - 0.28, x0 + 3.55, 1.02, z0 + 0.28, timber);
    bbox(x0, 1.00, z0 - 0.30, x0 + 3.55, 1.06, z0 + 0.30, tLight);
    bbox(x0, 0.50, z0 - 0.30, x0 + 3.55, 0.54, z0 + 0.30, tLight);
    colBox(x0 + 1.75, z0, 3.6, 0.7);
    board('days_overview', 1.4, 0.22, 700, 110, (x, c, L) => {
      x.fillStyle = '#102536'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#eee5cd'; x.textAlign = 'center'; x.font = fontSans(28, '600');
      x.fillText(L === 'pt' ? '99 itens acompanhados — toque num deles' : '99 tracked items — tap any one', 350, 70);
    }, V(x0 + 1.75, 1.22, z0 + 0.3), 0, navyM);

    // pack items by category along the top then lower shelf
    const cats = PILLAR_ORDER;
    const all = [];
    cats.forEach((cat) => itemsIn(cat).forEach((it) => all.push(it)));
    // 2 shelves, ~50 per shelf, ~3.4m width
    all.forEach((it, n) => {
      const shelf = n < 50 ? 1 : 0;
      const i = n < 50 ? n : n - 50;
      const cols = n < 50 ? 50 : all.length - 50;
      const x = x0 + 0.12 + (i + 0.5) * (3.3 / Math.max(cols, 1));
      const y = shelf ? 1.18 : 0.66;
      const col = STATUS_COL[it.status] || '#6a5a3a';
      const m = box(x, y, z0, 0.055, 0.14, 0.08, warm(new THREE.Color(col).getHex(), { roughness: 0.55 }));
      tag(m, 'days_item_' + it.i, 0);
      look('days_item_' + it.i, V(x, y + 0.05, z0), V(0, 0, 1), 0.25, 0.25, 0.9);
    });
  }

  // ---------- EIGHT PILLAR STATIONS ----------
  function pot(x, y, z, r, h, parent) {
    const p = cyl(x, y + h / 2, z, r, r * 0.78, h, terra, parent); const s = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 16), soil);
    s.rotation.x = -Math.PI / 2; s.position.set(x, y + h - 0.01, z); parent.add(s); return p;
  }
  function sprig(x, y, z, parent, scale = 1, mat = leaf) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12 * scale, 1), mat);
    c.position.set(x, y, z); parent.add(c); return c;
  }
  function stationSign(id, cat, pos, rotY = 0) {
    board(id, 0.7, 0.38, 560, 300, (x, c, L) => {
      paintPaper(x, c);
      const j = journeyByCategory(cat);
      x.fillStyle = '#102536'; x.textAlign = 'center'; x.font = fontSerif(40, '700');
      x.fillText(catLabel(cat, L), 280, 90);
      x.fillStyle = STATUS_COL[j?.status] || '#6a5a3a'; x.font = fontSans(22, '600');
      x.fillText(j ? stLabel(j.status, L) : '', 280, 145);
      const cnt = pillarCounts(cat);
      x.fillStyle = '#283025'; x.font = fontSans(18);
      x.fillText(`${cnt.total} · ${cnt.established}/${cnt.transforming + cnt.creating}/${cnt.dependent}`, 280, 200);
    }, pos, rotY, copper);
  }

  // 1 Coffee — morning table, cups, tea plants  x=10.4 z=-4.2
  {
    const g = new THREE.Group(); g.position.set(10.45, 0, -4.25); scene.add(g);
    bbox(-0.45, 0, -0.35, 0.45, 0.72, 0.35, timber, g);
    [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]].forEach(([x, z]) => bbox(x - 0.04, 0, z - 0.04, x + 0.04, 0.72, z + 0.04, M.timberDark, g));
    colBox(10.45, -4.25, 1.05, 0.85);
    const cup = (x, z) => { cyl(x, 0.8, z, 0.05, 0.045, 0.07, paperM, g); cyl(x, 0.78, z, 0.04, 0.04, 0.01, std(0x3a2a20), g); };
    cup(-0.16, 0.05); cup(0.14, 0.08);
    pot(-0.28, 0.72, -0.16, 0.08, 0.12, g); sprig(-0.28, 0.95, -0.16, g, 0.9);
    pot(0.26, 0.72, -0.14, 0.08, 0.12, g); sprig(0.26, 0.97, -0.14, g, 1.0, leafD);
    tagG(g, 'days_pillar_Coffee', 0);
    stationSign('days_pillar_Coffee', 'Coffee', V(10.45, 1.25, -3.85), Math.PI);
    look('days_pillar_Coffee', V(10.45, 0.95, -4.25), V(0, 0.1, 1), 1.1, 1.1, 1.5);
  }

  // 2 Herbs — scented bench  x=12.85 z=-4.2
  {
    const g = new THREE.Group(); g.position.set(12.85, 0, -4.2); scene.add(g);
    bbox(-0.7, 0, -0.4, 0.7, 0.45, 0.4, timber, g);
    bbox(-0.65, 0.45, -0.35, 0.65, 0.52, 0.35, soil, g);
    colBox(12.85, -4.2, 1.5, 0.95);
    for (let i = 0; i < 14; i++) sprig(-0.5 + (i % 7) * 0.16, 0.68 + (i % 3) * 0.04, -0.15 + Math.floor(i / 7) * 0.22, g, 0.7 + (i % 3) * 0.12, i % 2 ? leafD : leaf);
    [0.3, 0.5, 0.7].forEach((x, i) => cyl(0.35 + i * 0.12, 0.62, 0.22, 0.03, 0.03, 0.12, [copper, std(0xa33a2a, { transparent: true, opacity: 0.8 }), std(0x6a8a3a, { transparent: true, opacity: 0.8 })][i], g));
    tagG(g, 'days_pillar_Herbs', 0);
    stationSign('days_pillar_Herbs', 'Herbs', V(12.85, 1.15, -3.82), Math.PI);
    look('days_pillar_Herbs', V(12.85, 0.85, -4.2), V(0, 0.15, 1), 1.4, 1.0, 1.5);
  }

  // 3 Food — pantry jars, eggs, olives  x=15.3 z=-4.25
  {
    const g = new THREE.Group(); g.position.set(15.35, 0, -4.28); scene.add(g);
    bbox(-0.55, 0, -0.28, 0.55, 0.9, 0.28, timber, g);
    bbox(-0.55, 0.9, -0.30, 0.55, 0.95, 0.30, tLight, g);
    colBox(15.35, -4.28, 1.25, 0.75);
    const cols = [0xd08a3a, 0xa33a2a, 0x6a8a3a, 0xcfae7c, 0xe8d9b4, 0x8a3a2a];
    for (let i = 0; i < 6; i++) cyl(-0.35 + (i % 3) * 0.25, 1.08, -0.08 + Math.floor(i / 3) * 0.16, 0.06, 0.055, 0.16, std(cols[i], { transparent: true, opacity: 0.85 }), g);
    // egg basket
    cyl(0.28, 0.98, 0.1, 0.12, 0.1, 0.06, tLight, g);
    for (let i = 0; i < 4; i++) cyl(0.24 + (i % 2) * 0.07, 1.05, 0.07 + Math.floor(i / 2) * 0.07, 0.025, 0.02, 0.035, paperM, g);
    tagG(g, 'days_pillar_Food', 0);
    stationSign('days_pillar_Food', 'Food', V(15.35, 1.35, -3.95), Math.PI);
    look('days_pillar_Food', V(15.35, 1.0, -4.28), V(0, 0.1, 1), 1.2, 1.2, 1.5);
  }

  // 4 Water — gravity barrel + drip  x=19.5 z=-7.9
  {
    const g = new THREE.Group(); g.position.set(19.45, 0, -7.85); scene.add(g);
    cyl(0, 0.7, 0, 0.28, 0.3, 1.35, std(0x4a5560, { roughness: 0.45, metalness: 0.3 }), g);
    cyl(0, 1.4, 0, 0.31, 0.31, 0.06, steel, g);
    // drip line into a small bed
    bbox(-0.7, 0, 0.45, 0.15, 0.28, 0.85, timber, g);
    bbox(-0.65, 0.28, 0.5, 0.1, 0.32, 0.8, soil, g);
    const pipe = cyl(0.05, 1.15, 0.35, 0.015, 0.015, 0.7, copper, g); pipe.rotation.x = 0.9;
    sprig(-0.3, 0.48, 0.62, g, 0.8);
    colBox(19.45, -7.85, 1.1, 1.4);
    tagG(g, 'days_pillar_Water', 0);
    stationSign('days_pillar_Water', 'Water', V(19.05, 1.55, -7.85), -Math.PI / 2);
    look('days_pillar_Water', V(19.45, 1.1, -7.85), V(-1, 0.1, 0), 1.2, 1.6, 1.7);
  }

  // 5 Energy — solar panel + battery  x=19.5 z=-5.55
  {
    const g = new THREE.Group(); g.position.set(19.5, 0, -5.5); scene.add(g);
    const panel = box(0.05, 1.15, 0, 0.08, 0.9, 1.15, std(0x102536, { roughness: 0.25, metalness: 0.4, emissive: 0x0a1a28, emissiveIntensity: 0.3 }), g);
    panel.rotation.z = -0.45;
    bbox(-0.15, 0, -0.15, 0.15, 0.55, 0.15, steel, g);
    bbox(-0.25, 0, 0.4, 0.35, 0.28, 0.7, navyM, g); // battery crate
    const lamp = cyl(-0.05, 1.55, 0.55, 0.04, 0.04, 0.08, new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), g);
    const light = new THREE.PointLight(0xffd8a0, 0.6, 3.2, 2); light.position.set(0, 1.5, 0.4); g.add(light);
    colBox(19.5, -5.5, 0.9, 1.5);
    tagG(g, 'days_pillar_Energy', 0);
    stationSign('days_pillar_Energy', 'Energy', V(19.05, 1.85, -5.5), -Math.PI / 2);
    look('days_pillar_Energy', V(19.5, 1.15, -5.5), V(-1, 0.15, 0), 1.2, 1.6, 1.7);
    days.energyLight = light;
  }

  // 6 Nature — alcove by the east window  x=19.55 z=-8.85
  {
    const g = new THREE.Group(); g.position.set(18.9, 0, -8.9); scene.add(g);
    // small trees
    const tree = (x, z, h) => {
      cyl(x, h * 0.35, z, 0.05, 0.07, h * 0.7, M.bark, g);
      [0, 1, 2].forEach((i) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), i % 2 ? leafD : leaf); c.position.set(x + (i - 1) * 0.18, h * 0.75 + i * 0.1, z + (i % 2) * 0.1); g.add(c); });
    };
    tree(-0.25, -0.1, 1.7); tree(0.3, 0.15, 1.4);
    pot(0.15, 0, 0.4, 0.12, 0.2, g); sprig(0.15, 0.35, 0.4, g, 1.1);
    colBox(18.9, -8.9, 1.1, 1.1);
    tagG(g, 'days_pillar_Nature', 0);
    stationSign('days_pillar_Nature', 'Nature', V(18.9, 1.55, -8.45), 0);
    look('days_pillar_Nature', V(18.9, 1.1, -8.9), V(0, 0.2, 1), 1.3, 1.6, 1.7);
  }

  // 7 Skills — workbench east of workshop door  x=17.15 z=-8.75
  {
    const g = new THREE.Group(); g.position.set(17.15, 0, -8.75); scene.add(g);
    bbox(-0.55, 0.72, -0.28, 0.55, 0.78, 0.28, tLight, g);
    [[-0.48, -0.22], [0.48, -0.22], [-0.48, 0.22], [0.48, 0.22]].forEach(([x, z]) => bbox(x - 0.04, 0, z - 0.04, x + 0.04, 0.72, z + 0.04, M.timberDark, g));
    // tools
    box(-0.2, 0.84, 0, 0.35, 0.03, 0.06, steel, g);
    box(0.15, 0.86, 0.05, 0.04, 0.16, 0.04, M.timberDark, g);
    box(0.15, 0.96, 0.05, 0.12, 0.05, 0.05, steel, g);
    colBox(17.15, -8.75, 1.2, 0.75);
    tagG(g, 'days_pillar_Skills', 0);
    stationSign('days_pillar_Skills', 'Skills', V(17.15, 1.2, -8.4), 0);
    look('days_pillar_Skills', V(17.15, 0.95, -8.75), V(0, 0.15, 1), 1.2, 1.1, 1.5);
  }

  // 8 Community — shared table west of workshop door  x=11.15 z=-8.55
  {
    const g = new THREE.Group(); g.position.set(11.2, 0, -8.55); scene.add(g);
    bbox(-0.5, 0.62, -0.35, 0.5, 0.68, 0.35, tLight, g);
    [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]].forEach(([x, z]) => bbox(x - 0.04, 0, z - 0.04, x + 0.04, 0.62, z + 0.04, timber, g));
    bbox(-0.2, 0.68, -0.2, 0.2, 0.92, 0.2, M.timberDark, g); // crate
    colBox(11.2, -8.55, 1.15, 0.85);
    tagG(g, 'days_pillar_Community', 0);
    stationSign('days_pillar_Community', 'Community', V(11.2, 1.15, -8.15), 0);
    look('days_pillar_Community', V(11.2, 0.9, -8.55), V(0, 0.15, 1), 1.2, 1.1, 1.5);
  }

  // ---------- homestead corner + 115 kg feed sack (NW) ----------
  {
    const g = new THREE.Group(); g.position.set(10.35, 0, -8.55); // wait community is 11.2; put sack at 10.35,-8.0? Community already at 11.2,-8.55
    // shift sack slightly south of community? Use 10.3, -8.05 — might crowd. Place at 10.3, -9.15 against north wall under ladder? Ladder is 9.55-12.7. Put sack at 12.3, -8.5 just west of workshop path.
  }
  {
    const g = new THREE.Group(); g.position.set(12.35, 0, -8.55); scene.add(g);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), warm(0xc4a574, { roughness: 1 }));
    sack.scale.set(1.1, 0.85, 0.9); sack.position.set(0, 0.22, 0); g.add(sack);
    tagG(g, 'days_feedsack', 0);
    board('days_feedsack', 0.7, 0.32, 560, 240, (x, c, L) => {
      paintPaper(x, c);
      x.fillStyle = '#8a3a2a'; x.textAlign = 'center'; x.font = fontSans(20, '600');
      wrap(x, L === 'pt' ? UI.feedSack.pt : UI.feedSack.en, 280, 80, 500, 28, 4);
    }, V(12.35, 0.7, -8.25), 0, copper);
    look('days_feedsack', V(12.35, 0.4, -8.55), V(0, 0.2, 1), 0.8, 0.6, 1.2);
    colBox(12.35, -8.55, 0.6, 0.5);
    // modest chicken shapes (not for sale)
    const hen = (x, z) => {
      const b = cyl(x, 0.14, z, 0.07, 0.08, 0.16, paperM, g);
      cyl(x + 0.08, 0.22, z, 0.04, 0.04, 0.08, paperM, g);
      return b;
    };
    hen(0.4, 0.25); hen(0.55, 0.05);
  }

  // soft warm fill in the room
  const amb = new THREE.PointLight(0xffe2b0, 0.55, 11, 1.4); amb.position.set(15, 3.2, -6.5); scene.add(amb);
  days.roomLight = amb;

  // default room view (from the aisle, looking east toward stations + east window)
  view('days', V(15.2, 1.6, -6.4), V(1, 0.05, 0), { w: 6.5, h: 3.2 }, { minD: 3.2, sizeP: { w: 5.4, h: 3.4 } });
  marker('days', 0, V(12.6, 3.55, -6.5));

  function roundRect(x, x0, y0, w, h, r) {
    x.beginPath();
    if (x.roundRect) x.roundRect(x0, y0, w, h, r);
    else x.rect(x0, y0, w, h);
  }

  return days;
}
