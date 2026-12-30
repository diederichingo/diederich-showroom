// v0.8.9: top tab row removed (every old tab is on the board), Info board tab built into the title card (top-left), integrated start layout
// (two choices + a grid of every place). v0.8.7 nav-check: start menu (3 choices) -> info board -> jump to every destination -> 'Back to info board' each time,
// info post tap, journey reachability, joystick/keyboard speed curve + Shift run, receptionist greeting (EN + PT).
// node tools/nav-check.mjs [phone]     (BASE=url SHOTS=dir; default screens/v087)
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v089/tests', BASE = process.env.BASE || 'http://127.0.0.1:8765/';
fs.mkdirSync(dir, { recursive: true });
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' ' + d); };
const VP = phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } };
const b = await launch();
const ctx = await b.newContext(VP);
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => { if (['error'].includes(m.type())) { const t = m.text(); if (!/favicon|404/i.test(t)) logs.push(t); } });
page.on('pageerror', (e) => logs.push('PAGEERR ' + e.message));
await ctx.addInitScript(() => { window.__greetSeen = false; new MutationObserver(() => { const g = document.getElementById('greet'); if (g && !g.classList.contains('hidden') && g.textContent) window.__greetSeen = true; }).observe(document, { subtree: true, attributes: true, childList: true }); });
const shot = (n) => page.screenshot({ path: `${dir}/${n}-${tag}.png`, timeout: 60000, animations: 'disabled' });
const ev = (f, a) => page.evaluate(f, a);

// ---- 1. start menu after the language pick ----
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await page.waitForFunction(() => window.__showroom && (!__showroom.warm || __showroom.warm().done), null, { timeout: 240000, polling: 500 }).catch(() => {});   // v0.9.10: wait for the start-up warm-up
await page.waitForSelector('#landing button[data-l="en"]', { timeout: 90000 });
await page.click('#landing button[data-l="en"]');
await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show') && window.__showroom.S.ui === 'free', null, { timeout: 90000 });
await page.waitForTimeout(800);
const menu = await ev(() => { const box = (e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; };
  return { btns: ['jStart', 'jFree', 'jBoard'].map((id) => { const e = document.getElementById(id); return Object.assign({ id, t: e.textContent.trim() }, box(e)); }), chips: [...document.querySelectorAll('#jGrid .jChip')].map((e) => Object.assign({ k: e.dataset.k || 'all', t: e.textContent.trim() }, box(e))),
    want: __showroom.BOARD.filter((d) => d.k !== 'exterior').length + 1, tabs: !!document.getElementById('presets'), preset: __showroom.S.preset, ui: __showroom.S.ui }; });
check('start layout on the exterior overview: Start the journey, Explore freely, and every place as a grid chip (all on screen, thumb-sized)', menu.btns.every((x) => x.w > 80 && x.h >= 44 && x.inView) && menu.chips.length === menu.want && menu.chips.every((x) => x.w >= 50 && x.h >= 44 && x.inView) && menu.preset === 'exterior', JSON.stringify({ btns: menu.btns, n: menu.chips.length, want: menu.want, small: menu.chips.filter((x) => x.w < 50 || x.h < 44 || !x.inView) }));
check('the top tab row (Exterior, Reception, House process, ...) is gone', !menu.tabs);
check('labels: Start the journey / Explore freely / Info board chip', /Start the journey/.test(menu.btns[0].t) && /Explore freely/.test(menu.btns[1].t) && /Info board/.test(menu.btns[2].t), menu.btns.map((x) => x.t).join(' | '));
await shot('start-menu');

// ---- 2. Info board opens from the menu ----
await page.click('#jBoard');
await page.waitForFunction(() => __showroom.S.panel === 'board' && !document.getElementById('board').classList.contains('hidden'), null, { timeout: 10000 });
await page.waitForTimeout(500);
const bd = await ev(() => ({ n: document.querySelectorAll('#bdList .bdItem').length, want: __showroom.BOARD.length, name: document.getElementById('bdName').textContent, sub: document.getElementById('bdSub').textContent, tours: document.querySelectorAll('#bdList .bdTour').length, ui: __showroom.S.ui,
  small: [...document.querySelectorAll('#bdList .bdItem')].every((e) => e.getBoundingClientRect().height >= 44) }));
check('info board lists every destination (icon + name + line)', bd.n === bd.want && bd.n >= 11 && bd.small, JSON.stringify(bd));
await shot('info-board');
await page.click('#bdClose'); await page.waitForFunction(() => document.getElementById('board').classList.contains('hidden'), null, { timeout: 5000 });
check('board closes back to the overview', await ev(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'exterior'));
// every destination the old tab row offered must be on the info board
const cover = await ev(() => { const board = new Set(__showroom.BOARD.map((d) => d.preset)); return { missing: Object.keys(__showroom.PRESETS).filter((k) => !board.has(k)), presets: Object.keys(__showroom.PRESETS).length }; });
check('every old tab destination exists on the info board', cover.missing.length === 0, JSON.stringify(cover));
// the Info board tab in the title card, upper-left
const tab = await ev(() => { const e = document.getElementById('brandBoard'), q = e.getBoundingClientRect(), br = document.getElementById('brand').getBoundingClientRect(), cs = getComputedStyle(e); return { vis: cs.display !== 'none' && q.width > 0, left: Math.round(q.left), top: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height), insideCard: q.left >= br.left - 1 && q.right <= br.right + 1 && q.bottom <= br.bottom + 1, text: e.textContent.trim(), vw: innerWidth }; });
check('Info board tab sits in the upper-left title card, thumb-sized', tab.vis && tab.left < 40 && tab.top < 120 && tab.h >= 34 && tab.w >= 100 && tab.insideCard && /Info board/.test(tab.text), JSON.stringify(tab));
await ev(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); }); await page.waitForTimeout(300);
const tabPt = await ev(() => document.getElementById('brandBoard').textContent.trim() + '|' + [...document.querySelectorAll('#jGrid .jChip')].length);
check('PT: the tab says Painel and the grid is rebuilt', /^Painel\|12$/.test(tabPt), tabPt);
await ev(() => { __showroom.S.lang = 'en'; __showroom.applyLang(); }); await page.waitForTimeout(300);
await page.click('#brandBoard');
await page.waitForFunction(() => __showroom.S.panel === 'board' && !document.getElementById('board').classList.contains('hidden'), null, { timeout: 8000 }).catch(() => {});
check('tapping the tab opens the info board', await ev(() => __showroom.S.panel === 'board'));
await page.click('#bdClose'); await page.waitForFunction(() => document.getElementById('board').classList.contains('hidden'), null, { timeout: 5000 });

// ---- 3. tap the info post in 3D ----
await ev(() => { const s = __showroom; const f = s.W.park.totemFace; f.updateWorldMatrix(true, false); const v = f.getWorldPosition(new f.position.constructor()); v.project(s.camera); window.__tot = { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, nx: v.x, ny: v.y }; });
const tot = await ev(() => window.__tot);
const hit = await ev(([x, y]) => __showroom.pickAt(x, y), [tot.x, tot.y]);
check('the info post (right of the entrance) is on screen and picks as the board', Math.abs(tot.nx) < 1 && Math.abs(tot.ny) < 1 && hit && hit.item === 'board', JSON.stringify({ tot, hit }));
await ev(([x, y]) => __showroom.onTap(x, y), [tot.x, tot.y]);
await page.waitForFunction(() => __showroom.S.panel === 'board', null, { timeout: 5000 }).catch(() => {});
check('tapping the post opens the info board', await ev(() => __showroom.S.panel === 'board'));
await ev(() => __showroom.closeBoard());

// a grid chip jumps like the board does
await page.click('#jGrid .jChip[data-k="platform"]');
await page.waitForFunction(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'platform', null, { timeout: 60000 }).catch(() => {});
await page.waitForTimeout(700);
const chipGo = await ev(() => ({ ui: __showroom.S.ui, preset: __showroom.S.preset, pickGone: !document.getElementById('journeyPick').classList.contains('show'), btn: document.getElementById('btnStart').dataset.id, p: [__showroom.walk.x, __showroom.walk.z] }));
check('a start-grid chip walks you to that place (Platform room, its own Start button, start layout closed)', chipGo.ui === 'free' && chipGo.preset === 'platform' && chipGo.pickGone && chipGo.btn === 'platform' && chipGo.p[1] < -27, JSON.stringify(chipGo));
await shot('tab-in-room');

// ---- 4. every destination and back ----
const dests = await ev(() => __showroom.BOARD.map((d) => d.k));
let shotDone = false;
for (const k of dests) {
  await ev(() => __showroom.openBoard());
  await page.waitForFunction(() => __showroom.S.panel === 'board', null, { timeout: 8000 });
  await page.click(`#bdList .bdItem[data-k="${k}"]`);
  await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(900);
  const r = await ev((k) => {
    const s = __showroom, d = s.BOARD.find((x) => x.k === k), P = s.boardPose(d), c = s.camera.position, [cx, cz] = s.collide(P.x, P.z);
    const bb = document.getElementById('btnBoard'), br = bb.getBoundingClientRect(), st = document.getElementById('btnStart'), sr = st.getBoundingClientRect();
    return { k, ui: s.S.ui, mode: s.S.mode, dxz: Math.hypot(c.x - P.x, c.z - P.z), free: Math.hypot(cx - P.x, cz - P.z) < 0.02, storyOn: !!(s.SP && s.SP.cur), fade: getComputedStyle(document.getElementById('fade')).opacity,
      back: { vis: br.width > 0 && getComputedStyle(bb).display !== 'none', h: Math.round(br.height), w: Math.round(br.width), inView: br.top >= 0 && br.bottom <= innerHeight && br.left >= 0 && br.right <= innerWidth, text: bb.textContent.trim() },
      start: { vis: !st.classList.contains('hidden') && sr.width > 0, id: st.dataset.id, text: st.textContent.trim() }, tour: !!d.tour, jOn: s.J.on };
  }, k);
  check(`go ${k}: arrives at the pose, free walking, nothing auto-started`, r.ui === 'free' && r.mode === 'walk' && r.dxz < 0.06 && r.free && !r.storyOn, JSON.stringify({ ui: r.ui, dxz: +r.dxz.toFixed(3), free: r.free, storyOn: r.storyOn }));
  check(`go ${k}: 'Back to info board' button visible and thumb-sized`, r.back.vis && r.back.inView && r.back.h >= 38 && /Back to info board/.test(r.back.text), JSON.stringify(r.back));
  if (r.tour) check(`go ${k}: a start button is offered there (not auto-started)`, r.start.vis && !!r.start.id, JSON.stringify(r.start));
  if (k === 'roundhouse') check('go roundhouse: Start the tour (hall), not the Platform story', r.start.id === 'hall' && /Start the tour/.test(r.start.text), JSON.stringify(r.start));
  if (k === 'platform') check('go platform: Start the process runs the Platform story', r.start.id === 'platform', JSON.stringify(r.start));
  if (k === 'websites' || (phone && k === 'roundhouse')) { /* extra screenshots below */ }
  if (k === 'platform' && !shotDone) { await shot('destination-back'); shotDone = true; }
  if (k === 'roundhouse') await shot('dest-roundhouse');
  if (k === 'reception') {
    await page.waitForFunction(() => window.__greetSeen, null, { timeout: 8000 }).catch(() => {});
    const g = await ev(() => ({ greet: document.getElementById('greet').textContent, vis: window.__greetSeen, id: __showroom.speakState().id }));
    check('reception: greeting "Welcome to Aperto Plaza" shown and voice line queued', g.vis && /Welcome to Aperto Plaza/.test(g.greet) && (g.id === 'reception-welcome' || g.id == null), JSON.stringify(g));
    await shot('reception-greeting');
  }
  // back to the board by the persistent button
  await page.click('#btnBoard');
  await page.waitForFunction(() => __showroom.S.panel === 'board', null, { timeout: 8000 }).catch(() => {});
  check(`go ${k}: Back to info board reopens the board`, await ev(() => __showroom.S.panel === 'board' && __showroom.S.ui === 'panel'));
  await ev(() => __showroom.closeBoard());
}
if (phone) { /* the destination shot with the back button is the platform wall */ }

// ---- 5. reachable during the guided journey ----
await ev(() => { __showroom.teleportTo('exterior'); });
await ev(() => __showroom.startJourney());
await page.waitForTimeout(600);
const jv = await ev(() => { const bb = document.getElementById('btnBoard'), r = bb.getBoundingClientRect(); return { jOn: __showroom.J.on, ui: __showroom.S.ui, vis: r.width > 0 && getComputedStyle(bb).display !== 'none' && getComputedStyle(document.getElementById('corner')).display !== 'none' }; });
check('journey running: the board button is reachable', jv.jOn && jv.vis, JSON.stringify(jv));
await page.click('#btnBoard');
await page.waitForFunction(() => __showroom.S.panel === 'board', null, { timeout: 8000 }).catch(() => {});
await page.click('#bdList .bdItem[data-k="nursery"]');
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(() => {});
check('picking a destination during the journey leaves the journey and lands there', await ev(() => !__showroom.J.on && __showroom.S.preset === 'nursery' && __showroom.S.ui === 'free'));

// ---- 6. joystick + keyboard: speed follows deflection; Shift runs ----
const spd = () => ev(() => Math.hypot(__showroom.walk.vx, __showroom.walk.vz));
const settle = async () => { await page.waitForTimeout(1500); let a = await spd(), n = 0; for (let i = 0; i < 40 && n < 3; i++) { await page.waitForTimeout(500); const b2 = await spd(); if (Math.abs(b2 - a) < 0.015 * Math.max(b2, 0.2)) n++; else n = 0; a = b2; } return a; };
const speedAt = async (y) => { await ev(() => { Object.assign(__showroom.walk, { x: 0, z: 36, yaw: 0, yawT: 0, vx: 0, vz: 0 }); __showroom.camera.position.set(0, 1.75, 36); }); await ev((y) => __showroom.setJoy(0, -y), y); const v = await settle(); await ev(() => __showroom.clearJoy()); await page.waitForTimeout(500); return v; };
await ev(() => __showroom.teleportTo('reception')); await page.waitForTimeout(900);
// v0.9.12: the magic-carpet glide (ui 'flying') can take longer than 900 ms on a slow machine; walking only runs once it has arrived
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(500);
const vs = []; for (const y of [0.3, 0.45, 0.6, 0.8, 1.0]) vs.push(+(await speedAt(y)).toFixed(3));
check('joystick speed rises smoothly with deflection (light touch = slow, full = fast)', vs.every((v, i) => i === 0 || v > vs[i - 1] - 0.001) && vs[2] / vs[4] > 0.15 && vs[2] / vs[4] < 0.55 && vs[4] > 5.0, JSON.stringify(vs));
const keySpeed = async (shift) => { await ev(() => { Object.assign(__showroom.walk, { x: 0, z: 36, yaw: 0, yawT: 0, vx: 0, vz: 0 }); __showroom.camera.position.set(0, 1.75, 36); }); if (shift) await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW'); await page.waitForTimeout(260); const early = await ev(() => Math.hypot(__showroom.walk.vx, __showroom.walk.vz)); const v = await settle(); await page.keyboard.up('KeyW'); if (shift) await page.keyboard.up('ShiftLeft'); await page.waitForTimeout(600); return { early: +early.toFixed(2), v: +v.toFixed(2) }; };
const kw = await keySpeed(false), kr = await keySpeed(true);
check('keyboard eases in (not instant), reaches walking speed', kw.early < kw.v * 0.8 && kw.v > 5.0 && kw.v < 6.1, JSON.stringify(kw));
check('Shift runs faster than walking', kr.v > kw.v * 1.35, JSON.stringify({ walk: kw.v, run: kr.v }));

// ---- 7. PT: labels and greeting ----
const page2 = await ctx.newPage();
const logs2 = await bootShowroom(page2, 'lang=pt&nocards&nolanding');
await page2.evaluate(() => { __showroom.armSpeak(); __showroom.openBoard(); });
await page2.waitForTimeout(500);
const pt = await page2.evaluate(() => ({ sub: document.getElementById('bdSub').textContent, back: document.getElementById('btnBoard').textContent, jb: document.getElementById('jBoard').textContent, items: [...document.querySelectorAll('#bdList .bdItem b')].map((e) => e.textContent) }));
check('PT: Painel de informação / Voltar ao painel', /Painel de informação/.test(pt.sub) && /Voltar ao painel/.test(pt.back) && /Painel de informação/.test(pt.jb) && pt.items.length === dests.length, JSON.stringify({ sub: pt.sub, back: pt.back, jb: pt.jb }));
await page2.click('#bdList .bdItem[data-k="reception"]');
await page2.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(() => {});
await page2.waitForTimeout(900);
await page2.waitForFunction(() => window.__greetSeen, null, { timeout: 8000 }).catch(() => {});
const g2 = await page2.evaluate(() => ({ greet: document.getElementById('greet').textContent, vis: window.__greetSeen, id: __showroom.speakState().id }));
check('PT: "Bem-vindo ao Aperto Plaza" greeting', g2.vis && /Bem-vindo ao Aperto Plaza/.test(g2.greet), JSON.stringify(g2));

check('no page errors', !logs.some((l) => /PAGEERR/.test(l)) && !logs2.some((l) => /PAGEERR/.test(l)), logs.concat(logs2).filter((l) => /PAGEERR/.test(l)).join('|'));
console.log(`${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
