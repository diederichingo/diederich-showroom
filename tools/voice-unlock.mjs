// v0.8.3: autoplay needs a user gesture (simulated: headless Chrome ignores the flag, see tools/pw.mjs blockAutoplay).
// Narration is ON by default (opt-out). After one tap that starts voice, a full story plays every step
// with no ▶ / "Tap to hear" pill. The pill is recovery only (rejected play() or a stall). Stored OFF,
// landing tap, Start the process, PT/EN, tom/404 fallback still hold.
import { launch, bootShowroom, blockAutoplay } from './pw.mjs';

const phone = { viewport: { width: 800, height: 1280 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const fail = [], pass = [];
const check = (name, cond, extra = '') => { (cond ? pass : fail).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };

async function open(storage) {
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  if (storage !== undefined) await ctx.addInitScript((v) => { if (!sessionStorage.getItem('__seeded')) { try { localStorage.setItem('ds-speak', v); if (v === '0') localStorage.setItem('ds-speak-v', '2'); sessionStorage.setItem('__seeded', '1'); } catch (e) {} } }, storage);
  const page = await ctx.newPage();
  return { b, ctx, page };
}
async function snapshot(page) {
  return page.evaluate(() => {
    const st = __showroom.speakState(), pill = document.getElementById('tapHear');
    const cap = document.getElementById('playCap');
    const capR = cap && cap.getBoundingClientRect();
    const hook = document.getElementById('playHook');
    const hookR = hook && hook.getBoundingClientRect();
    return { ...st, ui: __showroom.S.ui, lang: __showroom.S.lang, pillHidden: !pill || pill.hidden || pill.classList.contains('hidden'), pillText: pill ? pill.textContent : '',
      playCapVisible: !!(cap && !cap.hidden && !cap.classList.contains('hidden') && capR && capR.width > 0 && capR.height > 0),
      playHookVisible: !!(hook && !hook.hidden && !hook.classList.contains('hidden') && hookR && hookR.width > 0 && hookR.height > 0 && getComputedStyle(hook).display !== 'none'),
      elSame: !!(__showroom.audioEl && __showroom.audioEl()),
      setSpeak: document.getElementById('setSpeak')?.textContent || '', setPressed: document.getElementById('setSpeak')?.getAttribute('aria-pressed'), ap: window.__autoplay };
  });
}
async function waitUntil(page, pred, ms = 8000) { const t0 = Date.now(); let last = null; while (Date.now() - t0 < ms) { last = await snapshot(page); if (pred(last)) return last; await page.waitForTimeout(120); } return last; }
async function assertPlays(page, label, ms = 9000) {
  const a = await waitUntil(page, (s) => s.currentTime > 0.05, ms);
  check(label + ': currentTime started', a && a.currentTime > 0.05, JSON.stringify({ t: a && a.currentTime, src: a && a.src, blocked: a && a.blocked, muted: a && a.muted, id: a && a.id, ap: a && a.ap }));
  if (!(a && a.currentTime > 0.05)) return a;
  await page.waitForTimeout(500);
  const b = await snapshot(page);
  check(label + ': currentTime advances', b.currentTime > a.currentTime, `t0=${a.currentTime.toFixed(2)} t1=${b.currentTime.toFixed(2)}`);
  return b;
}
// v0.9.12: the house tour is silent until its new lines are recorded; use the narrated Websites story for these voice checks
async function gotoHall(page) {
  await page.evaluate(() => { __showroom.teleportTo('websites'); });
  await page.waitForFunction(() => __showroom.S.preset === 'websites' && __showroom.S.ui === 'free', null, { timeout: 60000 });
  await page.evaluate(() => { if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion());   // v0.9.10: 300 tries (was 40): the arrival is a glide now, slow frames on the test box need longer
    if (s.startsWith('free|') && s.endsWith('|')) break; await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
}

// sanity: the simulated policy really blocks
{
  const { b, page } = await open();
  await page.goto(BASE + 'version.json');
  const r = await page.evaluate(async () => { try { await new Audio().play(); return 'played'; } catch (e) { return e.name; } });
  check('simulated autoplay policy blocks play() before a gesture', r === 'NotAllowedError', r);
  await b.close();
}

// --- 1. EN, nothing stored: ON by default; programmatic story start is blocked -> pill; tap plays ---
{
  const { b, page } = await open();
  const logs = await bootShowroom(page, 'lang=en&nocards');
  check('EN boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  let s = await snapshot(page);
  check('EN default (no storage): Read aloud is ON', s.muted === false, JSON.stringify({ muted: s.muted }));
  check('EN Settings shows "Sound on"', /Sound on/.test(s.setSpeak) && s.setPressed === 'true', s.setSpeak + ' / ' + s.setPressed);
  const t0 = Date.now();
  const urls = await page.evaluate(async () => { const t = performance.now(); const step = await __showroom.resolveVoiceUrl('rh-step-1-measure', 'en'); const tom = await __showroom.resolveVoiceUrl('d365-card-03-overview', 'en'); return { step, tom, ms: Math.round(performance.now() - t) }; });
  check('tom 404 on a hall line falls back to the interim file', /assets\/voice\/en\/rh-step-1-measure/.test(urls.step || '') && !/\/tom\//.test(urls.step || ''), urls.step);
  check('v0.8.4: the temporary song is gone, the 365 overview card falls back to the interim file', /assets\/voice\/en\/d365-card-03-overview\.mp3/.test(urls.tom || ''), urls.tom);
  check('tom 404 fallback is quick (measured in the page)', urls.ms < 1500, urls.ms + 'ms (round trip ' + (Date.now() - t0) + 'ms)');
  await gotoHall(page);
  await page.evaluate(() => __showroom.startStory('websites'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  // The Websites story starts its first narrated caption shortly after starting.
  // waitUntil polls with page.evaluate, which starves rAF (dt is clamped), so story time crawls — wait longer.
  s = await waitUntil(page, (x) => x.pillHidden === false || x.currentTime > 0.05, 25000);
  check('EN: story line is blocked without a gesture (policy active)', s.currentTime <= 0.05 && s.ap.blocked > 0 && s.ap.allowed === 0, JSON.stringify({ t: s.currentTime, ap: s.ap }));
  s = await waitUntil(page, (x) => x.pillHidden === false, 25000);
  check('EN: "Tap to hear" pill appears', s.pillHidden === false && /Tap to hear/i.test(s.pillText), s.pillText);
  await page.click('#tapHear');
  await assertPlays(page, 'EN pill tap');
  await b.close();
}

// --- 2. stored OFF is respected and persists across reload ---
{
  const { b, page } = await open('0');
  await bootShowroom(page, 'lang=en&nocards');
  let s = await snapshot(page);
  check('stored OFF: starts muted', s.muted === true, JSON.stringify({ muted: s.muted }));
  check('stored OFF: Settings shows "Sound off"', /Sound off/.test(s.setSpeak) && s.setPressed === 'false', s.setSpeak);
  await gotoHall(page);
  await page.evaluate(() => __showroom.startStory('websites'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  s = await snapshot(page);
  check('stored OFF: nothing plays, no pill, no ▶', s.currentTime <= 0.05 && s.ap.allowed === 0 && s.pillHidden === true && !s.playCapVisible && !/voice\//.test(s.src || ''), JSON.stringify({ t: s.currentTime, ap: s.ap, src: s.src, pill: s.pillHidden, cap: s.playCapVisible }));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
  s = await snapshot(page);
  check('stored OFF persists across reload', s.muted === true, JSON.stringify({ muted: s.muted }));
  // turn it ON from Settings, reload, stays ON
  await page.evaluate(() => document.getElementById('setSpeak').click());
  s = await snapshot(page);
  check('Settings toggle turns Sound on', s.muted === false && /Sound on/.test(s.setSpeak), s.setSpeak);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
  s = await snapshot(page);
  check('Sound on persists across reload', s.muted === false, JSON.stringify({ muted: s.muted }));
  await page.evaluate(() => document.getElementById('setSpeak').click());
  s = await snapshot(page);
  check('Settings toggle turns Sound off again (stored)', s.muted === true && /Sound off/.test(s.setSpeak), s.setSpeak);
  await b.close();
}

// --- 2b. v0.9.4: an OFF saved with the old action-label button (no ds-speak-v marker) is reset to ON once; landing language tap turns sound on ---
{
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('__seeded')) { try { localStorage.setItem('ds-speak', '0'); localStorage.removeItem('ds-speak-v'); sessionStorage.setItem('__seeded', '1'); } catch (e) {} } });
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en&nocards');
  const s = await snapshot(page);
  const ls = await page.evaluate(() => [localStorage.getItem('ds-speak'), localStorage.getItem('ds-speak-v')]);
  check('old OFF (pre-0.9.3 button, no marker) is reset to ON once', s.muted === false && ls[0] === '1' && ls[1] === '2', JSON.stringify({ muted: s.muted, ls }));
  await b.close();
}
for (const code of ['pt', 'en']) {
  const { b, page } = await open('0');
  await page.goto(BASE + 'index.html?_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await page.waitForFunction(() => window.__showroom && (!__showroom.warm || __showroom.warm().done), null, { timeout: 240000, polling: 500 }).catch(() => {});   // v0.9.10: wait for the start-up warm-up
  await page.waitForFunction(() => document.body.classList.contains('landing'), null, { timeout: 90000 });
  let s = await snapshot(page);
  check(`landing ${code} with sound saved OFF (new button): starts muted, chip shown`, s.muted === true && await page.evaluate(() => !document.getElementById('sndOffChip').hidden), JSON.stringify({ muted: s.muted }));
  await page.click(`#landing button[data-l="${code}"]`);
  const first = await page.evaluate(() => new Promise((ok) => { const t0 = performance.now(); const step = () => { const a = __showroom.audioEl(), st = __showroom.speakState(); if (a && !a.paused && !a.muted && a.currentTime > 0 && st.id === 'landing-01-slogan') ok({ t: a.currentTime }); else if (performance.now() - t0 > 15000) ok(null); else setTimeout(step, 50); }; step(); }));
  s = await snapshot(page);
  check(`landing ${code}: language tap ("enter with sound") turns sound on and the slogan plays`, s.muted === false && !!first && await page.evaluate(() => localStorage.getItem('ds-speak') === '1'), JSON.stringify({ muted: s.muted, first }));
  await b.close();
}

// --- 3. landing: first tap on a language button unlocks and starts a line right away (PT and EN) ---
for (const code of ['pt', 'en']) {
  const { b, page } = await open();
  await page.goto(BASE + 'index.html?_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await page.waitForFunction(() => window.__showroom && (!__showroom.warm || __showroom.warm().done), null, { timeout: 240000, polling: 500 }).catch(() => {});   // v0.9.10: wait for the start-up warm-up
  await page.waitForFunction(() => document.body.classList.contains('landing'), null, { timeout: 90000 });
  let s = await snapshot(page);
  check(`landing ${code}: Read aloud ON by default`, s.muted === false);
  const hint = await page.evaluate(() => document.querySelector('#landing .lhint')?.textContent || '');
  check(`landing ${code}: entry hint present`, /som|sound/i.test(hint), hint);
  await page.touchscreen.tap(400, 300);  // any first tap on the page (not a button) also unlocks
  await page.waitForTimeout(300);
  const tTap = Date.now();
  await page.click(`#landing button[data-l="${code}"]`);
  // v0.8.4: the slogan waits ~3 s (full screen + loading) and canplaythrough, then plays the WHOLE sentence from the start
  const early = await page.evaluate(() => new Promise((ok) => setTimeout(() => { const a = __showroom.audioEl(); ok({ t: a ? a.currentTime : 0, paused: a ? a.paused : true, muted: a ? a.muted : null }); }, 1800)));
  check(`landing ${code}: nothing audible in the first ~2 s after the tap (full screen + loading)`, early.paused || early.muted || early.t < 0.05, JSON.stringify(early));
  const first = await page.evaluate(() => new Promise((ok) => { const t0 = performance.now(); const step = () => { const a = __showroom.audioEl(), st = __showroom.speakState(); if (a && !a.paused && !a.muted && a.currentTime > 0 && st.id === 'landing-01-slogan') ok({ t: a.currentTime, dur: a.duration, src: a.src, rs: a.readyState }); else if (performance.now() - t0 > 9000) ok(null); else requestAnimationFrame(step); }; step(); }));
  const waited = (Date.now() - tTap) / 1000;
  check(`landing ${code}: slogan starts ~3 s after the tap, loaded, from the very start`, !!first && waited >= 2.7 && first.t < 0.6 && first.rs >= 3, JSON.stringify({ waited, ...(first || {}) }));
  if (first) check(`landing ${code}: plays ${code} audio`, new RegExp('/voice/' + code + '/landing-01-slogan').test(first.src), first.src);
  const full = await page.evaluate(() => new Promise((ok) => { let maxT = 0; const t0 = performance.now(); const step = () => { const a = __showroom.audioEl(); if (a && __showroom.speakState().id === 'landing-01-slogan') maxT = Math.max(maxT, a.currentTime); if (a && (a.ended || performance.now() - t0 > 9000)) { const pr = a.played; ok({ maxT: pr && pr.length ? pr.end(pr.length - 1) : maxT, from: pr && pr.length ? pr.start(0) : null, dur: a.duration, ended: a.ended }); } else requestAnimationFrame(step); }; step(); }));
  check(`landing ${code}: the full sentence plays to the end`, full.ended && full.from !== null && full.from < 0.3 && full.maxT > full.dur - 0.25, JSON.stringify(full));
  const nxt = await page.evaluate(() => new Promise((ok) => { const t0 = performance.now(); let tp = 0; const step = () => { const id = __showroom.speakState().id; if (__showroom.J.pickShown && !tp) tp = performance.now(); if (id && id.startsWith('journey-01')) ok(id); else if (performance.now() - t0 > 60000 || (tp && performance.now() - tp > 8000)) ok(id || null); else setTimeout(step, 100); }; step(); }));
  check(`landing ${code}: the journey question follows the slogan (not cut into it)`, nxt === 'journey-01-question', String(nxt));
  await b.close();
}

// --- 4. PT, storage ON, Start the process is the gesture ---
{
  const { b, page } = await open('1');
  const logs = await bootShowroom(page, 'lang=pt&nocards');
  check('PT boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  await gotoHall(page);
  await page.waitForFunction(() => { const b = document.getElementById('btnStart'); return b && !b.classList.contains('hidden') && !b.classList.contains('disabled'); }, null, { timeout: 20000 });
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const st = await assertPlays(page, 'PT after Start the process', 25000);   // v0.9.12: first narrated clip of the Websites story on the slow 800x1280 @2x software render
  if (st && st.src) check('PT plays a Portuguese file', /\/voice\/pt\//.test(st.src), st.src);
  const url = await page.evaluate(() => __showroom.resolveVoiceUrl('rh-step-1-measure', 'pt'));
  check('PT tom 404 falls back to the interim file', /assets\/voice\/pt\/rh-step-1-measure/.test(url || '') && !/\/tom\//.test(url || ''), url);
  await b.close();
}


function noRecovery(s) { return s.pillHidden === true && !s.playCapVisible && !s.playHookVisible; }
async function settleFree(page) {
  for (let i = 0; i < 50; i++) {
    const s = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion());
    if (s.startsWith('free|') && s.endsWith('|')) break;
    await page.waitForTimeout(80);
  }
}
async function gotoWorkshop(page, x, z) {
  await page.evaluate(() => { if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  await settleFree(page);
  // teleportTo applies after a 380ms fade; if we are already in the workshop the
  // "preset === workshop" wait returns immediately and the fade would later snap
  // the camera back to the room preset, wiping the forge/solar pose. Skip the
  // teleport when we are already there.
  const already = await page.evaluate(() => __showroom.S.preset === 'workshop' && __showroom.S.mode === 'walk' && __showroom.S.ui === 'free');
  if (!already) {
    await page.evaluate((r) => __showroom.teleportTo(r), 'workshop');
    await page.waitForFunction(() => __showroom.S.preset === 'workshop' && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 120000 });
    await settleFree(page);
  }
  await page.evaluate(([x, z]) => {
    Object.assign(__showroom.walk, { x, z, yaw: -1.2, yawT: -1.2, pitch: -0.1, pitchT: -0.1, vx: 0, vz: 0 });
    __showroom.camera.position.x = x; __showroom.camera.position.z = z;
  }, [x, z]);
  await page.waitForFunction(([x, z]) => __showroom.S.ui === 'free' && __showroom.S.mode === 'walk' && Math.hypot(__showroom.camera.position.x - x, __showroom.camera.position.z - z) < 0.35, [x, z], { timeout: 20000 });
  await page.waitForTimeout(600);
}
async function fireEnded(page) {
  return page.evaluate(() => {
    const el = __showroom.audioEl && __showroom.audioEl();
    if (!el) return false;
    try { if (isFinite(el.duration) && el.duration > 0) el.currentTime = Math.max(0, el.duration - 0.02); } catch (e) { /* ignore */ }
    el.dispatchEvent(new Event('ended'));
    return true;
  });
}

async function walkStory(page, storyId, pose, label) {
  await gotoWorkshop(page, pose[0], pose[1]);
  try {
    await page.waitForFunction((id) => { const b = document.getElementById('btnStart'); return b && !b.classList.contains('hidden') && !b.classList.contains('disabled') && b.dataset.id === id; }, storyId, { timeout: 20000 });
  } catch (err) {
    const dump = await page.evaluate(() => {
      const b = document.getElementById('btnStart');
      const c = __showroom.camera.position, w = __showroom.walk;
      return { ui: __showroom.S.ui, mode: __showroom.S.mode, preset: __showroom.S.preset, cam: [c.x, c.y, c.z], walk: [w.x, w.z], btn: b && { id: b.dataset.id, hidden: b.classList.contains('hidden'), disabled: b.classList.contains('disabled'), text: b.textContent } };
    });
    throw new Error(String(label) + ' btnStart wait failed: ' + JSON.stringify(dump) + ' :: ' + err.message);
  }
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const ids = await page.evaluate((id) => {
    const st = id === 'solar' ? __showroom.W.solar : id === 'forge' ? __showroom.W.forge : null;
    return (st && st.caps ? st.caps : []).map((c) => c.id).filter(Boolean);
  }, storyId);
  check(label + ': has caption ids', ids.length >= 5, String(ids.length));
  for (let i = 0; i < ids.length; i++) {
    const s = await waitUntil(page, (x) => x.ui === 'story' && x.id === ids[i] && x.currentTime > 0.02, 10000);
    const okPlay = s && s.id === ids[i] && s.currentTime > 0.02;
    check(label + ' step ' + (i + 1) + ' (' + ids[i] + ') plays', okPlay, JSON.stringify({ id: s && s.id, t: s && s.currentTime, blocked: s && s.blocked, pill: s && s.pillHidden }));
    check(label + ' step ' + (i + 1) + ': no ▶ / pill', noRecovery(s || {}), JSON.stringify({ pill: s && s.pillHidden, cap: s && s.playCapVisible, hook: s && s.playHookVisible }));
    if (!okPlay) break;
    if (i < ids.length - 1) {
      const same = await page.evaluate(() => { const a = __showroom.audioEl && __showroom.audioEl(); return !!(a && a.tagName === 'AUDIO' && a.src && !String(a.src).startsWith('data:')); });
      check(label + ' step ' + (i + 1) + ': shared element kept a real src (not cleared)', same, '');
      await fireEnded(page);
    }
  }
  return ids;
}

// --- 5. after one Start-the-process tap, solar and forge play every step with no recovery UI ---
{
  const { b, page } = await open();
  const logs = await bootShowroom(page, 'lang=en&nocards');
  check('chain boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  await walkStory(page, 'solar', [14.7, -19.8], 'solar');
  await page.evaluate(() => { if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion());   // v0.9.10: 300 tries (was 40): the arrival is a glide now, slow frames on the test box need longer
    if (s.startsWith('free|') && s.endsWith('|')) break; await page.waitForTimeout(80); }
  await walkStory(page, 'forge', [16.6, -17.5], 'forge');
  await b.close();
}

// --- 6. a rejected play() shows the recovery pill; a tap resumes the chain ---
{
  const { b, page } = await open();
  await bootShowroom(page, 'lang=en&nocards');
  await gotoWorkshop(page, 14.7, -19.8);
  await page.waitForFunction(() => { const b = document.getElementById('btnStart'); return b && !b.classList.contains('hidden') && b.dataset.id === 'solar'; }, null, { timeout: 20000 });
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const first = await waitUntil(page, (s) => s.currentTime > 0.05, 9000);
  check('recovery setup: first solar line plays after the Start tap', first && first.currentTime > 0.05, JSON.stringify({ t: first && first.currentTime, id: first && first.id }));
  check('recovery setup: no pill on a healthy line', noRecovery(first || {}), JSON.stringify({ pill: first && first.pillHidden, cap: first && first.playCapVisible }));
  await page.evaluate(() => {
    const proto = HTMLMediaElement.prototype;
    const orig = proto.play;
    proto.play = function () {
      proto.play = orig;
      return Promise.reject(new DOMException('play() failed because the user did not interact with the document first.', 'NotAllowedError'));
    };
  });
  await fireEnded(page);
  const blocked = await waitUntil(page, (s) => s.blocked === true || s.pillHidden === false, 4000);
  check('rejected play() marks blocked and shows "Tap to hear"', blocked && blocked.blocked === true && blocked.pillHidden === false && /Tap to hear/i.test(blocked.pillText || ''), JSON.stringify({ blocked: blocked && blocked.blocked, pill: blocked && blocked.pillHidden, text: blocked && blocked.pillText, cap: blocked && blocked.playCapVisible }));
  await page.click('#tapHear');
  const resumed = await waitUntil(page, (s) => s.currentTime > 0.05 && s.blocked !== true && s.pillHidden === true, 8000);
  check('pill tap resumes the chain (next line plays, pill hides)', resumed && resumed.currentTime > 0.05 && resumed.pillHidden === true && resumed.blocked !== true, JSON.stringify({ t: resumed && resumed.currentTime, id: resumed && resumed.id, pill: resumed && resumed.pillHidden, blocked: resumed && resumed.blocked }));
  await fireEnded(page);
  const third = await waitUntil(page, (s) => s.currentTime > 0.05 && s.pillHidden === true && s.id && s.id !== (resumed && resumed.id), 8000);
  check('after recovery, the auto chain keeps going with no pill', third && third.currentTime > 0.05 && noRecovery(third), JSON.stringify({ t: third && third.currentTime, id: third && third.id, pill: third && third.pillHidden, cap: third && third.playCapVisible }));
  await b.close();
}

// --- 7. v0.9.1: Aperto Platform room on a phone, entry through the Info board (EN) and a start tile (PT), autoplay policy simulated.
// The room intro must play on arrival, then Start the process must play all 8 story steps in order, from the right language folder.
for (const [code, how] of [['en', 'board'], ['pt', 'tile']]) {
  const { b, page } = await open();
  await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await page.waitForFunction(() => window.__showroom && (!__showroom.warm || __showroom.warm().done), null, { timeout: 240000, polling: 500 }).catch(() => {});   // v0.9.10: wait for the start-up warm-up
  await page.waitForSelector(`#landing button[data-l="${code}"]`, { timeout: 90000 });
  await page.tap(`#landing button[data-l="${code}"]`);
  await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show') && __showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  if (how === 'board') {
    await page.tap('#brandBoard');
    await page.waitForSelector('#bdList .bdItem[data-k="platform"]', { timeout: 10000 });
    await page.tap('#bdList .bdItem[data-k="platform"]');
  } else {
    await page.tap('#jGrid .jChip[data-k="platform"]');
  }
  await page.waitForFunction(() => __showroom.S.preset === 'platform' && __showroom.S.ui === 'free', null, { timeout: 30000 });
  const intro = await waitUntil(page, (x) => x.id === 'platform-01-intro' && x.currentTime > 0.05, 15000);
  check(`Platform ${code} via ${how}: the room intro plays on arrival (first tap was the unlock)`, !!intro && intro.id === 'platform-01-intro' && new RegExp('/voice/' + code + '/platform-01-intro').test(intro.src || ''), JSON.stringify({ id: intro && intro.id, t: intro && intro.currentTime, src: intro && intro.src, blocked: intro && intro.blocked, pill: intro && intro.pillHidden }));
  check(`Platform ${code}: no "Tap to hear" recovery pill on arrival`, !!intro && intro.pillHidden === true && intro.blocked !== true, '');
  await page.waitForFunction(() => { const x = document.getElementById('btnStart'); return x && !x.classList.contains('hidden') && x.dataset.id === 'platform'; }, null, { timeout: 20000 });
  await page.tap('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const ids = await page.evaluate(() => (__showroom.stories().platform.caps || []).map((c) => c.id));
  check(`Platform ${code}: the story has 8 narrated steps`, ids.length === 8 && ids.every(Boolean), JSON.stringify(ids));
  for (let i = 0; i < ids.length; i++) {
    const st = await waitUntil(page, (x) => x.ui === 'story' && x.id === ids[i] && x.currentTime > 0.02, 25000);
    const ok = !!st && st.id === ids[i] && st.currentTime > 0.02 && new RegExp('/voice/' + code + '/' + ids[i]).test(st.src || '');
    check(`Platform ${code} step ${i + 1} (${ids[i]}) plays`, ok, JSON.stringify({ id: st && st.id, t: st && st.currentTime, src: st && st.src && st.src.split('/').slice(-2).join('/'), blocked: st && st.blocked, pill: st && st.pillHidden }));
    if (ok) { await page.waitForTimeout(400); const st2 = await snapshot(page); check(`Platform ${code} step ${i + 1} keeps advancing, not paused`, st2.currentTime > st.currentTime || st2.id !== ids[i], `${st.currentTime.toFixed(2)} -> ${st2.currentTime.toFixed(2)}`); }
  }
  await b.close();
}

console.log(`\n${pass.length} passed, ${fail.length} failed`);
if (fail.length) process.exit(1);
