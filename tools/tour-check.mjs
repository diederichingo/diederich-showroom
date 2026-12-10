// v0.8.5 (AP-16) guided house tour check: Start the tour in the House process room, sign stops with voice, empty centre,
// self-build with the roof last, drawing board, ~4 s countdown into the 3D model, "Stay here" cancels. node tools/tour-check.mjs [phone]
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
// v0.9.7 draft: tour-02-model is no longer a stop (silent caption gap while the camera glides past the table)
const stops = allCaps.filter((c) => c.id !== 'tour-02-model');
check('tour has the four sign stops + build + board, named (no numbers); the table miniature is not a stop', stops.length === 6 && stops.map((x) => x.id).join() === 'tour-01-idea,tour-03-measure,tour-04-design,tour-05-3d,tour-06-build,tour-07-enter' && stops.every((x) => !/step\s*\d|\d\s*of\s*\d/i.test(x.cap)), JSON.stringify(allCaps.map((x) => x.id)));
const names = ['idea', 'measure', 'design', '3d', 'build', 'board'];
let nEmpty = null;
for (let i = 0; i < stops.length; i++) {
  const T = stops[i].t + (names[i] === 'build' ? 4 : 1.6);
  await page.evaluate((T) => { __showroom.SP.T = T; }, T);
  await page.waitForFunction((want) => (document.getElementById('caption').textContent || '').slice(0, 20) === want, stops[i].cap.slice(0, 20), { timeout: 5000 }).catch(() => {});
  s = await st();
  check(`stop ${names[i]}: caption is the stage line`, s.cap && stops[i].cap.slice(0, 20) === s.cap.slice(0, 20), (s.cap || '').slice(0, 50));
  if (i === 0) { nEmpty = await visCount(); check('centre is empty while the tour visits the signs', nEmpty <= 4, `visible meshes ${nEmpty} (idle ${n0})`); }
  await page.screenshot({ path: `${dir}/tour-${String(i + 1)}-${names[i]}-${tag}.png` });
  if (names[i] === 'build') {
    const mid = await visCount();
    await page.evaluate((T) => { __showroom.SP.T = T; }, stops[i].t + 7.5); await page.waitForTimeout(600);
    const roofMid = await page.evaluate(() => { let v = null; __showroom.W.rhHall.root.traverse((m) => { if (m.isGroup && m.children.some((c) => c.geometry && c.geometry.type === 'BoxGeometry' && c.material && c.material.color && c.material.color.getHexString() === '4a8a52')) v = m.visible; }); return v; });
    await page.screenshot({ path: `${dir}/tour-6b-build-walls-${tag}.png` });
    const next = stops[i + 1].t - 3.6;
    await page.evaluate((T) => { __showroom.SP.T = T; }, next); await page.waitForTimeout(700);
    const full = await visCount();
    const roofEnd = await page.evaluate(() => { let v = null; __showroom.W.rhHall.root.traverse((m) => { if (m.isGroup && m.children.some((c) => c.geometry && c.geometry.type === 'BoxGeometry' && c.material && c.material.color && c.material.color.getHexString() === '4a8a52')) v = m.visible; }); return v; });
    check('the roundhouse builds itself in the centre', full > nEmpty + 10 && mid >= nEmpty, `empty ${nEmpty} mid ${mid} full ${full}`);
    check('roof comes last (hidden mid-build, on at the end)', roofMid === false && roofEnd === true, `mid ${roofMid} end ${roofEnd}`);
    await page.screenshot({ path: `${dir}/tour-6c-build-done-${tag}.png` });
    // v0.9.5: the build is watched from the side (south-east / east, above the roof edge) and the FINISHED house is held ~4 s before the camera leaves for the drawing board
    await page.evaluate(() => { __showroom.SP.paused = true; });
    const camAt = async (T) => { await page.evaluate((T) => { __showroom.SP.T = T; }, T); await page.waitForTimeout(1200); return page.evaluate(() => __showroom.camera.position.toArray()); };
    const buildEnd = stops[i + 1].t + 0.3 - 3.4;   // end of the build stay; the move to the board takes 3.4 s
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
const m2 = byId(v096.tc, 'tour-02-model');
check('v0.9.7 tour-02-model is a silent caption gap (no EN/PT text, voice false), not a camera stop', !m2.en && !m2.pt && m2.voice === false && m2.audioSec && m2.audioSec.en === 7.51 && m2.audioSec.pt === 6.55, JSON.stringify(m2));
const b6 = byId(v096.tc, 'tour-06-build');
check('v0.9.6 tour-06-build: assembly wording EN/PT, voice false, audioSec kept (EN 9.29 / PT 9.91)', b6.en === 'Here in the centre, you see the assembly of the Roundhouse project: the foundation, the wood frames, the walls, and the roof last.' && b6.pt === 'Aqui no centro, vê a montagem do Projeto casa redonda: a fundação, a estrutura de madeira, as paredes e, por último, o telhado.' && b6.voice === false && b6.audioSec && b6.audioSec.en === 9.29 && b6.audioSec.pt === 9.91, JSON.stringify(b6));
const selfRe = /builds? itself|building itself|constr[oó]i-se|construir-se|se constr[oó]i/i;
const selfHits = v096.tc.filter((c) => selfRe.test(c.en || '') || selfRe.test(c.pt || '')).map((c) => c.id);
check('v0.9.6 no tour stop says the house builds itself', selfHits.length === 0, JSON.stringify(selfHits));
const w6 = byId(v096.wc, 'story-work-06');
check('v0.9.6 story-work-06: finished natural pool wording EN/PT, voice false, audioSec kept (EN 3.41 / PT 3.17)', w6.en === 'And here is the finished natural pool.' && w6.pt === 'E aqui está a piscina natural terminada.' && w6.voice === false && w6.audioSec && w6.audioSec.en === 3.41 && w6.audioSec.pt === 3.17, JSON.stringify(w6));
// v0.9.7 draft: the glide past the table miniature (paused timeline, sampled every 0.1 s)
const gap = allCaps.find((c) => c.id === 'tour-02-model'), ideaC = stops.find((c) => c.id === 'tour-01-idea'), measC = stops.find((c) => c.id === 'tour-03-measure');
const passEnd = measC.t + 0.3;   // measuring stay starts 0.3 s after its caption time
await page.evaluate(() => { __showroom.SP.paused = true; });
const samp = [];
for (let T = ideaC.t + 1.0; T <= measC.t + 2.0; T += 0.1) {
  await page.evaluate((T) => { __showroom.SP.T = T; __showroom.tour.apply(T); const P = __showroom.tour.path(T); __showroom.camera.position.copy(P.pos); __showroom.camera.lookAt(P.look); __showroom.camera.updateMatrixWorld(true); }, T);
  const r = await page.evaluate(() => {
    const c = __showroom.camera; const mini = new c.position.constructor(-16.3, 0.95, -6.5); const v = mini.clone().project(c);
    const e = c.matrixWorld.elements; const cap = document.getElementById('caption');
    return { pos: c.position.toArray(), dir: [-e[8], -e[9], -e[10]], ndc: [v.x, v.y, v.z], cap: cap.classList.contains('hidden') ? '' : cap.textContent };
  });
  samp.push({ T: +T.toFixed(2), ...r });
}
const sp = [];
for (let i = 1; i < samp.length; i++) {
  const a = samp[i - 1], c = samp[i];
  const v = Math.hypot(c.pos[0] - a.pos[0], c.pos[1] - a.pos[1], c.pos[2] - a.pos[2]) / 0.1;
  const dot = Math.max(-1, Math.min(1, a.dir[0] * c.dir[0] + a.dir[1] * c.dir[1] + a.dir[2] * c.dir[2]));
  sp.push({ T: c.T, v, turn: Math.acos(dot) * 180 / Math.PI, cap: c.cap, inFrame: Math.abs(c.ndc[0]) < 0.9 && Math.abs(c.ndc[1]) < 0.9 && c.ndc[2] < 1 });
}
const inPass = sp.filter((x) => x.T > gap.t + 0.05 && x.T < passEnd - 0.05);
// the whole move from leaving the idea stop to arriving at the measuring stop (smoothstep eases only at the two stops)
const midMove = sp.filter((x) => x.T > gap.t + 0.4 && x.T < passEnd - 0.4);
const minV = Math.min(...inPass.map((x) => x.v)), maxTurn = Math.max(...inPass.map((x) => x.turn));
const mid = samp.reduce((b, x) => (Math.abs(x.T - (gap.t + passEnd) / 2) < Math.abs(b.T - (gap.t + passEnd) / 2) ? x : b), samp[0]);
const midIn = Math.abs(mid.ndc[0]) < 0.9 && Math.abs(mid.ndc[1]) < 0.9 && mid.ndc[2] < 1;
const minMid = Math.min(...midMove.map((x) => x.v));
let slowRun = 0, maxSlowRun = 0; for (const x of inPass) { if (x.v <= 0.05) { slowRun++; maxSlowRun = Math.max(maxSlowRun, slowRun); } else slowRun = 0; }
check('v0.9.7 glide past the table: camera never stops between the idea stop and the measuring stop', midMove.length > 10 && minMid > 0.5 && maxSlowRun <= 2, `min speed mid-move ${minMid.toFixed(3)} m/s, longest slow (<=0.05 m/s) stretch ${(maxSlowRun * 0.1).toFixed(1)} s, pass ${gap.t}-${passEnd.toFixed(2)}`);
check('v0.9.7 glide past the table: no jump or snap (view turns < 6 deg per 0.1 s)', maxTurn < 6, `max turn ${maxTurn.toFixed(2)} deg/0.1 s`);
check('v0.9.7 glide past the table: miniature in frame at mid-pass', midIn, JSON.stringify({ T: mid.T, ndc: mid.ndc.map((v) => +v.toFixed(2)), cam: mid.pos.map((v) => +v.toFixed(2)) }));
check('v0.9.7 glide past the table: no caption during the pass', inPass.every((x) => !x.cap), JSON.stringify([...new Set(inPass.map((x) => x.cap))]));
const tourDur = await page.evaluate(() => __showroom.tour.dur);
check('v0.9.7 tour length EN is 85.23 s (0.9.6: 93.64 s; shorter by the removed 8.41 s miniature dwell, the 6.8 s glide replaces the two 3.4 s travels)', Math.abs(tourDur - 85.23) < 0.05, String(tourDur));
await page.evaluate(() => { __showroom.SP.paused = false; });
// v0.9.7 draft: hall intro wording + muted
const hallData = JSON.parse(fs.readFileSync(new URL('../data/rooms/hall.json', import.meta.url), 'utf8'));
const hi = (hallData.voice || []).find((v) => v.id === 'room-hall-intro') || {};
check('v0.9.7 room-hall-intro: Tom\'s wording EN/PT (no "in six steps"), voice false', hi.en === 'Watch the assembly of the Roundhouse project on the floor.' && hi.pt === 'Veja a montagem do Projeto casa redonda no chão.' && hi.voice === false, JSON.stringify(hi));
const hooksSrc = fs.readFileSync(new URL('../js/voice-hooks.js', import.meta.url), 'utf8');
check('v0.9.7 voice hooks skip data lines with "voice": false', /export function speakHook[\s\S]*?hl\.voice === false\) return false;/.test(hooksSrc) && /speakHookQueue[\s\S]*?hl\.voice === false\) \{ run\(i \+ 1\)/.test(hooksSrc), '');
console.log(`${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
