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
