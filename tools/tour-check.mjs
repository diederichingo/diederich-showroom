// v0.8.5 (AP-16) guided house tour check: Start the tour in the House process room, sign stops with voice, empty centre,
// self-build with the roof last, drawing board, ~4 s countdown into the 3D model, "Stay here" cancels. node tools/tour-check.mjs [phone]
// v0.9.12: ten stations of the house chain ("one contact all the way"), then the drawing board.
import fs from 'fs';
import { launch, bootShowroom, teleport } from './pw.mjs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v085'; fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' ' + d); };
await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'hall', 900);
await page.waitForFunction(() => document.getElementById('btnStart').dataset.id === 'hall' && !document.getElementById('btnStart').classList.contains('hidden'), null, { timeout: 20000 }).catch(() => {});
const st = () => page.evaluate(() => { const s = __showroom, rh = s.W.rhHall; let roof = null, any = 0; rh.root.traverse((m) => { if (m.isMesh && m.visible && m.parent && m.parent.visible) any++; }); return { ui: s.S.ui, cur: s.SP.cur, T: s.SP.T, dur: s.tour.dur, cam: s.camera.position.toArray().map((v) => +v.toFixed(2)), cap: document.getElementById('caption').textContent, rootY: rh.root.position.y, btn: document.getElementById('btnStart').textContent, enter: s.enterState(), rh: document.body.classList.contains('rhOpen') }; });
let s = await st();
check('Start button says Start the tour', /Start the tour/.test(s.btn), s.btn);
check('model stands on a raised platform', s.rootY >= 0.5, String(s.rootY));
const visCount = () => page.evaluate(() => { let n = 0; const rh = __showroom.W.rhHall; rh.root.traverse((m) => { if (!m.isMesh) return; let v = true; for (let p = m; p && p !== rh.root.parent; p = p.parent) if (!p.visible) v = false; const op = m.material && m.material.opacity; if (v && (op === undefined || op > 0.05)) n++; }); return n; });
const n0 = await visCount();
await page.evaluate(() => document.getElementById('btnStart').click());
await page.waitForFunction(() => __showroom.S.ui === 'story' && __showroom.SP.cur === 'hall', null, { timeout: 15000 });
const allCaps = await page.evaluate(() => { const t = __showroom.tour; return t.caps.map((c) => ({ id: c.id, t: c.t, cap: c.en || "" })); });
const names = ['idea', 'listen', 'sketch', 'measure', '3d', 'drawings', 'materials', 'plan', 'manage', 'build', 'board'];
const stops = allCaps;
const want = names.slice(0, 10).map((x, i) => 'chain-' + String(i + 1).padStart(2, '0') + '-' + x).concat('tour-07-enter').join();
check('tour has the ten chain stations + the board', stops.map((x) => x.id).join() === want, JSON.stringify(allCaps.map((x) => x.id)));
const chain = await page.evaluate(() => { const c = __showroom.W.houseChain; return c ? { n: c.stages.length, hits: c.hits.length, tours: c.stages.map((s) => s.tour).join(), views: c.stages.every((s) => __showroom.W.items[s.id] && __showroom.W.items[s.id].views.length) } : null; });
check('ten clickable stations match the tour stops', chain && chain.n === 10 && chain.hits === 10 && chain.views && want.startsWith(chain.tours), JSON.stringify(chain));
let nEmpty = null;
const timing = await page.evaluate(() => __showroom.tour.stops.map((s) => ({ id: s.id, panel: s.panel, buildStart: s.buildStart })));
const stationView = (i) => page.evaluate(async (i) => {
  const s = __showroom, c = s.camera, h = s.W.houseChain, hit = h.hits[i];
  const THREE = await import('three');
  c.updateMatrixWorld(true); h.root.updateMatrixWorld(true);
  hit.geometry.computeBoundingBox(); const bb = hit.geometry.boundingBox;
  const world = (x, y) => new THREE.Vector3(x, y, 0).applyMatrix4(hit.matrixWorld);
  const screen = (v) => { const q = v.clone().project(c); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight, z: q.z }; };
  const pts = [[bb.min.x, bb.min.y], [bb.max.x, bb.min.y], [bb.min.x, bb.max.y], [bb.max.x, bb.max.y]].map(([x, y]) => screen(world(x, y)));
  const r = { l: Math.min(...pts.map((q) => q.x)), r: Math.max(...pts.map((q) => q.x)), t: Math.min(...pts.map((q) => q.y)), b: Math.max(...pts.map((q) => q.y)) };
  const cap = document.getElementById('caption'), cr = cap.getBoundingClientRect();
  const overlap = !cap.classList.contains('hidden') && Math.min(r.r, cr.right) - Math.max(r.l, cr.left) > 1 && Math.min(r.b, cr.bottom) - Math.max(r.t, cr.top) > 1;
  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const center = world(0, 0);
  // Opaque meshes between the camera and the panel would hide it.
  const opaque = [];
  h.root.parent.traverse((o) => {
    if (!o.isMesh || !shown(o) || o === h.root || o.parent === h.root) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.visible && (!m.transparent || m.opacity > 0.6)) opaque.push(o);
  });
  let blocked = 0; const blockers = [];
  const ray = new THREE.Raycaster();
  for (const [fx, fy] of [[0, 0], [-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
    const target = world((bb.max.x - bb.min.x) * fx, (bb.max.y - bb.min.y) * fy);
    const dir = target.clone().sub(c.position), dist = dir.length();
    ray.set(c.position, dir.normalize()); ray.far = Math.max(0, dist - 0.08);
    const hits = ray.intersectObjects(opaque, false);
    if (hits.length) { blocked++; blockers.push(hits[0].object.name || hits[0].object.type); }
  }
  return { inView: pts.every((q) => q.z > -1 && q.z < 1 && q.x >= 0 && q.x <= innerWidth && q.y >= 0 && q.y <= innerHeight),
    facing: c.position.x > center.x && Math.abs(c.position.z - center.z) < 0.5 && c.position.x - center.x < 4.5,
    visible: shown(hit), overlap, blocked, blockers, width: Math.round(r.r - r.l), caption: cap.textContent,
    rect: [r.l, r.t, r.r, r.b].map(Math.round) };
}, i);
for (let i = 0; i < stops.length; i++) {
  const T = stops[i].t + 1.6;
  await page.evaluate((T) => { __showroom.SP.T = T; }, T);
  await page.waitForFunction((want) => (document.getElementById('caption').textContent || '').slice(0, 20) === want, stops[i].cap.slice(0, 20), { timeout: 5000 }).catch(() => {});
  s = await st();
  check(`stop ${names[i]}: caption is the stage line`, s.cap && stops[i].cap.slice(0, 20) === s.cap.slice(0, 20), (s.cap || '').slice(0, 50));
  if (i < 10) {
    await page.waitForTimeout(250);
    const v = await stationView(i), pn = timing[i].panel, buildStart = timing[9].buildStart;
    const dwell = pn ? pn.t1 - pn.t0 : 0;
    check('station ' + (i + 1) + ' (' + names[i] + '): whole panel clearly shown for at least 5 s before the assembly',
      v.inView && v.facing && v.visible && !v.overlap && v.blocked === 0 && v.caption === stops[i].cap && dwell >= 5 && pn.t1 <= buildStart && (i === 0 || pn.t0 > timing[i - 1].panel.t1),
      JSON.stringify({ ...v, caption: undefined, dwell: +dwell.toFixed(2) }));
  }
  if (names[i] === 'build') {
    const emptyAtPanel = await visCount();
    check('centre stays empty until station 10 has been shown', emptyAtPanel <= 4, 'visible meshes ' + emptyAtPanel);
  }
  if (i === 0) { nEmpty = await visCount(); check('centre is empty while the tour visits the signs', nEmpty <= 4, `visible meshes ${nEmpty} (idle ${n0})`); }
  await page.screenshot({ path: `${dir}/tour-${String(i + 1)}-${names[i]}-${tag}.png` });
  if (names[i] === 'build') {
    const buildT = timing[i].buildStart;
    await page.evaluate((T) => { __showroom.SP.T = T; }, buildT + 3.7); await page.waitForTimeout(600);
    const mid = await visCount();
    await page.evaluate((T) => { __showroom.SP.T = T; }, buildT + 7.2); await page.waitForTimeout(600);
    const roofMid = await page.evaluate(() => { return __showroom.W.rhHall.root.getObjectByName('rhRoof').visible; });
    await page.screenshot({ path: `${dir}/tour-6b-build-walls-${tag}.png` });
    const next = stops[i + 1].t - 3.6;
    await page.evaluate((T) => { __showroom.SP.T = T; }, next); await page.waitForTimeout(700);
    const full = await visCount();
    const roofEnd = await page.evaluate(() => { return __showroom.W.rhHall.root.getObjectByName('rhRoof').visible; });
    check('the roundhouse builds itself in the centre', full > nEmpty + 8 && mid >= nEmpty, `empty ${nEmpty} mid ${mid} full ${full}`);
    check('roof comes last (hidden mid-build, on at the end)', roofMid === false && roofEnd === true, `mid ${roofMid} end ${roofEnd}`);
    await page.screenshot({ path: `${dir}/tour-6c-build-done-${tag}.png` });
    // v0.9.5: the build is watched from the side (south-east / east, above the roof edge) and the FINISHED house is held ~4 s before the camera leaves for the drawing board
    await page.evaluate(() => { __showroom.SP.paused = true; });
    const camAt = async (T) => { await page.evaluate((T) => { __showroom.SP.T = T; }, T); await page.waitForTimeout(1200); return page.evaluate(() => __showroom.camera.position.toArray()); };
    const buildEnd = stops[i + 1].t + 0.3 - 3.6;   // end of the build stay; the move to the board takes 3.6 s
    const cA = await camAt(buildEnd - 3.2), cB = await camAt(buildEnd - 0.2), dd = Math.hypot(cA[0] - cB[0], cA[1] - cB[1], cA[2] - cB[2]);
    check('finished house is held still for about 3 s before the move to the drawing board', dd < 0.05, 'moved ' + dd.toFixed(3) + ' m');
    check('build camera stands to the side (east of the house) and above the roof edge', cB[0] > -11.5 && cB[1] > 2.8, JSON.stringify(cB.map((v) => +v.toFixed(2))));
    await page.evaluate(() => { __showroom.SP.paused = false; });
  }
}
// end: countdown + Stay here
await page.evaluate(() => { __showroom.SP.T = __showroom.tour.dur - 0.05; });
await page.waitForFunction(() => __showroom.enterState(), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
s = await st();
const cd = await page.evaluate(() => { const e = document.getElementById('enterRh'); return e ? e.textContent : null; });
check('countdown "Entering the 3D model in 4…" with Stay here', !!cd && /Entering the 3D model in \d/.test(cd) && /Stay here/.test(cd), cd);
await page.screenshot({ path: `${dir}/tour-8-countdown-${tag}.png` });
await page.waitForTimeout(5200);
s = await st();
check('enters the 3D walkthrough automatically after ~4 s', s.rh === true, JSON.stringify({ rh: s.rh, ui: s.ui }));
await page.screenshot({ path: `${dir}/tour-9-entered-${tag}.png` });
await page.evaluate(() => __showroom.closeRoundhouse());
await page.waitForTimeout(800);
// again, but Stay here
await page.evaluate(() => __showroom.enterCountdown()); await page.waitForTimeout(400);
await page.evaluate(() => document.getElementById('enterStay').click());
await page.waitForTimeout(5000);
s = await st();
check('"Stay here" cancels the countdown', s.rh === false && !s.enter, JSON.stringify({ rh: s.rh, enter: s.enter }));
// free roaming works after the tour
const w0 = await page.evaluate(() => [__showroom.walk.x, __showroom.walk.z]);
await page.evaluate(() => __showroom.setJoy(0, 1)); await page.waitForTimeout(2500); await page.evaluate(() => __showroom.clearJoy());
const w1 = await page.evaluate(() => [__showroom.walk.x, __showroom.walk.z, __showroom.S.ui]);
check('free roaming still works after the tour', w1[2] === 'free' && Math.hypot(w1[0] - w0[0], w1[1] - w0[1]) > 0.2, JSON.stringify({ w0, w1 }));
// v0.9.6: wording + muted-voice data checks (cheap, no extra page load)
const v096 = await page.evaluate(() => {
  const tc = (__showroom.tour.caps || []).map((c) => ({ id: c.id, en: c.en, pt: c.pt, voice: c.voice, audioSec: c.audioSec }));
  const ST = typeof __showroom.stories === 'function' ? __showroom.stories() : __showroom.stories; const w = ST && ST.work; const wc = ((w && w.caps) || []).map((c) => ({ id: c.id, en: c.en, pt: c.pt, voice: c.voice, audioSec: c.audioSec }));
  return { tc, wc };
});
const byId = (l, id) => l.find((c) => c.id === id) || {};
check('v0.9.12 the ten new captions have EN and PT text and stay silent until recorded', v096.tc.slice(0, 10).every((c) => c.en && c.pt && c.voice === false), '');
check('v0.9.12 the tour opens with the headline', /one contact all the way/.test(byId(v096.tc, 'chain-01-idea').en) && /um só contacto do início ao fim/.test(byId(v096.tc, 'chain-01-idea').pt), '');
const b6 = byId(v096.tc, 'chain-10-build');
check('build stop: project manager supervises the assembly EN/PT', /project manager/.test(b6.en) && /assembly/.test(b6.en) && /gestor do seu projeto/.test(b6.pt) && /montagem/.test(b6.pt), JSON.stringify(b6));
const selfRe = /builds? itself|building itself|constr[oó]i-se|construir-se|se constr[oó]i/i;
const selfHits = v096.tc.filter((c) => selfRe.test(c.en || '') || selfRe.test(c.pt || '')).map((c) => c.id);
check('v0.9.6 no tour stop says the house builds itself', selfHits.length === 0, JSON.stringify(selfHits));
const w6 = byId(v096.wc, 'story-work-06');
check('v0.9.6 story-work-06: finished natural pool wording EN/PT, voice false, audioSec kept (EN 3.41 / PT 3.17)', w6.en === 'And here is the finished natural pool.' && w6.pt === 'E aqui está a piscina natural terminada.' && w6.voice === false && w6.audioSec && w6.audioSec.en === 3.41 && w6.audioSec.pt === 3.17, JSON.stringify(w6));
const tourDur = await page.evaluate(() => __showroom.tour.dur);
check('v0.9.12 tour length is between 90 and 130 s', tourDur > 90 && tourDur < 130, String(tourDur));
const glide = await page.evaluate(() => { const t = __showroom.tour; let max = 0, prev = t.path(0.5).pos, out = 0; for (let T = 0.6; T < t.dur; T += 0.1) { const q = t.path(T).pos; max = Math.max(max, q.distanceTo(prev)); if (q.x < -21 || q.x > -9 || q.z < -27 || q.z > -3 || q.y > 4.4) out++; prev = q; } return { max, out }; });
check('v0.9.12 camera path stays inside the hall with no jumps', glide.out === 0 && glide.max < 1, JSON.stringify(glide));
// v0.9.7 draft: hall intro wording + muted
const hallData = JSON.parse(fs.readFileSync(new URL('../data/rooms/hall.json', import.meta.url), 'utf8'));
const hi = (hallData.voice || []).find((v) => v.id === 'room-hall-intro') || {};
check('v0.9.7 room-hall-intro: Tom\'s wording EN/PT (no "in six steps"), voice false', hi.en === 'Watch the assembly of the Roundhouse project on the floor.' && hi.pt === 'Veja a montagem do Projeto casa redonda no chão.' && hi.voice === false, JSON.stringify(hi));
const hooksSrc = fs.readFileSync(new URL('../js/voice-hooks.js', import.meta.url), 'utf8');
check('v0.9.7 voice hooks skip data lines with "voice": false', /export function speakHook[\s\S]*?hl\.voice === false\) return false;/.test(hooksSrc) && /speakHookQueue[\s\S]*?hl\.voice === false\) \{ run\(i \+ 1\)/.test(hooksSrc), '');
console.log(`${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
