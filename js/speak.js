// v0.7.9.3 — spoken narration (voice is ON by default; a stored OFF choice is respected).
// Prefer pre-generated warm, deep male MP3s (pt-PT-DuarteNeural / en-GB-RyanNeural)
// at assets/voice/<lang>/<id>.mp3. If assets/voice/tom/<lang>/<id>.mp3 is present,
// that file wins (Tom's own recording, same id, no code change).
// Fall back to speechSynthesis only when a file is missing, preferring male voices.
// v0.8.3: once any gesture has started voice, the session stays unlocked: every later caption,
// card, hook and room story plays automatically on the SAME HTMLAudioElement until the visitor
// mutes, turns Sound off, or closes the story. The ▶ / “Tap to hear” control is recovery only
// (play() rejected, or stalled/error with no progress for ~1.5 s). Next clips are started
// synchronously in the ended/advance handler (no new Audio(), no await before play(), src is
// never cleared to empty). A missing file skips silently to the next step.
// Prefer pre-generated warm, deep male MP3s; assets/voice/tom/<lang>/<id>.mp3 wins when known.
import { sanitizeSpeak } from './voice-sanitize.js?v=0.9.10';
const STORE = 'ds-speak';
const VER = '0.9.10';   // cache-bust for the voice files (v0.8.9: remastered 48 kHz / 96 kbps)
const TOM_WAIT = 400;
const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

// 0.05s silent wav — used only to unlock the shared element inside a user gesture
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const STORE_V = 'ds-speak-v';   // v0.9.4: '2' = the saved choice was made with the state-showing button (0.9.3+)
function loadPref() {
  try {
    let v = localStorage.getItem(STORE);
    // v0.9.4: up to 0.9.2 the button showed the ACTION ('🔇 Mute' while sound was ON), so many visitors switched sound off by mistake
    // and the site then stayed silent on that device. Reset such an old OFF once; choices made with the new button are respected.
    if (v === '0' && localStorage.getItem(STORE_V) !== '2') { localStorage.setItem(STORE, '1'); v = '1'; }
    localStorage.setItem(STORE_V, '2');
    if (v === '0') return true; if (v === '1') return false;
  } catch (e) { /* ignore */ }
  return false;   // v0.7.9.3: default ON for new visitors. A stored OFF ('0') is respected.
}

let muted = loadPref();
let armed = false;
let unlocked = false;
let blocked = false;
let voices = [];
let current = null;
let endCb = null;
let onChange = [];
let pending = null;
let lastJob = null;      // the most recent narrated line (even while Read aloud is OFF), for the ▶ button
let endedKey = null;
let gestureAt = 0;
let gen = 0;
let silenceGen = 0;
let haveFiles = true;
const existsCache = new Map();
const tomOk = new Set();          // 'lang:id' known to have a Tom override
const STALL_MS = 1500;

let el = null;
let actx = null;
let userPaused = false;
let stallTimer = 0;
let stallGen = 0;
let nextProvider = null;          // () => job|null, called from the ended handler

function ensureEl() {
  if (el || typeof Audio === 'undefined') return el;
  el = new Audio();
  el.preload = 'auto';
  el.playsInline = true;
  el.setAttribute('playsinline', '');
  el.setAttribute('webkit-playsinline', '');
  ['play', 'playing', 'pause', 'ended', 'emptied'].forEach((ev) => el.addEventListener(ev, () => emit()));
  return el;
}

function emit() { for (const fn of onChange) try { fn(state()); } catch (e) { /* ignore */ } }
function loadVoices() { if (!canSpeak()) return; voices = speechSynthesis.getVoices() || []; }
if (canSpeak()) {
  loadVoices();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', loadVoices);
  else speechSynthesis.onvoiceschanged = loadVoices;
}

export function onSpeakChange(fn) { onChange.push(fn); return () => { onChange = onChange.filter((x) => x !== fn); }; }
export function isArmed() { return armed; }
export function isUnlocked() { return unlocked; }
export function isBlocked() { return blocked; }
export function isMuted() { return muted; }
export function hasSpeech() { return haveFiles || canSpeak(); }
export function audioEl() { return el; }
export function setNextLineProvider(fn) { nextProvider = fn; }

function isPlaying() {
  return !!(el && el.src && !el.paused && !el.ended && el.currentTime > 0);
}

function isNotAllowed(err) {
  const name = (err && (err.name || err.code || '')) + '';
  const msg = (err && err.message) ? String(err.message) : '';
  return /NotAllowedError|notAllowed|NotAllowed/i.test(name) || /user didn't interact|user gesture|autoplay/i.test(msg);
}

function resumeCtx() {
  if (typeof window === 'undefined') return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    const buf = actx.createBuffer(1, 1, 22050);
    const src = actx.createBufferSource();
    src.buffer = buf;
    src.connect(actx.destination);
    src.start(0);
  } catch (e) { /* ignore */ }
}

function playSilence() {
  const a = ensureEl();
  if (!a || unlocked) return;
  if (current && current.kind === 'file' && isPlaying()) { unlocked = true; return; }
  // v0.8.3: do not replace a real voice src with silence (tablets drop the unlock if src is cleared)
  if (a.src && !String(a.src).startsWith('data:')) { unlocked = true; return; }
  const my = ++silenceGen;
  try {
    a.muted = true;
    a.src = SILENT;
    const p = a.play();
    if (p && p.then) {
      p.then(() => {
        if (my !== silenceGen) return;
        try { a.pause(); a.currentTime = 0; } catch (e) { /* ignore */ }
        a.muted = false;
        unlocked = true;
        emit();
      }).catch(() => {
        if (my !== silenceGen) return;
        try { a.muted = false; } catch (e) { /* ignore */ }
      });
    }
  } catch (e) {
    try { a.muted = false; } catch (e2) { /* ignore */ }
  }
}

export function unlockSpeak() {
  armed = true;
  resumeCtx();
  playSilence();
  emit();
  return unlocked;
}

export function armSpeak() { unlockSpeak(); }

// v0.8.4: prime a line inside a user tap (landing language buttons): stop whatever was queued, load the clip on the SHARED element and
// play it muted for a moment (this is the unlock on tablets), then pause at 0. Resolves once the clip can play through (or after maxMs).
// The caller starts the line later with speak()/speakHookQueue(); playFile reuses the already loaded src.
export function primeLine(id, lang, maxMs = 6000) {
  const a = ensureEl();
  if (!a || muted || !id) return Promise.resolve(false);
  gen++; current = null; pending = null; endCb = null; blocked = false; clearStall(); clearElHandlers();
  const url = peekUrl(id, lang); silenceGen++;
  try { a.pause(); } catch (e) { /* ignore */ }
  return new Promise((resolve) => {
    let done = false; const fin = (v) => { if (done) return; done = true; a.removeEventListener('canplaythrough', ok); resolve(v); };
    const ok = () => fin(true);
    a.addEventListener('canplaythrough', ok);
    setTimeout(() => fin(a.readyState >= 4), maxMs);
    try {
      a.muted = true; a.src = url;
      const p = a.play();
      const settle = () => { try { a.pause(); a.currentTime = 0; } catch (e) { /* ignore */ } a.muted = false; };
      if (p && p.then) p.then(() => { unlocked = true; settle(); if (a.readyState >= 4) fin(true); }).catch(() => { a.muted = false; });
      else settle();
    } catch (e) { a.muted = false; fin(false); }
  });
}


export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(STORE, muted ? '0' : '1'); localStorage.setItem(STORE_V, '2'); } catch (e) { /* ignore */ }
  if (muted) { blocked = false; pending = null; userPaused = false; clearStall(); stopSpeak(); }
  emit();
}
export function toggleSpeak() { unlockSpeak(); setMuted(!muted); return !muted; }

function isFemale(v) {
  const n = ((v.name || '') + ' ' + (v.lang || '')).toLowerCase();
  if (v.gender && /female/i.test(v.gender)) return true;
  return /female|woman|samantha|zira|karen|moira|tessa|victoria|siri|maria|helena|ines|inês|carmit|susan|hazel|serena|linda|catherine|heather/i.test(n);
}
function isMale(v) {
  if (isFemale(v)) return false;
  const n = ((v.name || '') + ' ' + (v.lang || '')).toLowerCase();
  if (v.gender && /male/i.test(v.gender)) return true;
  return /male|duarte|antónio|antonio|ryan|guy|andrew|george|david|daniel|rui|nuno|thomas|christopher|brian|roger|eric|steffan|james|william|liam|conor|prabhat|mark|fred|jorge|joão|joao|aaron|arthur|gordon|oliver|michael|alex|richard|paul/i.test(n);
}

export function pickVoice(lang) {
  loadVoices();
  const list = voices;
  if (!list.length) return null;
  const norm = (s) => String(s || '').replace(/_/g, '-').toLowerCase();
  const tags = lang === 'pt'
    ? ['pt-pt', 'pt-br', 'pt']
    : ['en-gb', 'en-us', 'en-au', 'en-ie', 'en'];
  const match = (tag, pred) => list.find((v) => {
    const l = norm(v.lang);
    const ok = l === tag || l.startsWith(tag + '-') || (tag.length === 2 && l.split('-')[0] === tag);
    return ok && pred(v);
  });
  for (const tag of tags) { const hit = match(tag, isMale); if (hit) return hit; }
  for (const tag of tags) { const hit = match(tag, (v) => !isFemale(v)); if (hit) return hit; }
  for (const tag of tags) { const hit = match(tag, () => true); if (hit) return hit; }
  const males = list.filter(isMale);
  return males[0] || null;
}

function asset(path) { return path + (path.includes('?') ? '&' : '?') + 'v=' + VER; }
export function tomUrl(id, lang) { const L = lang === 'en' ? 'en' : 'pt'; return asset(`assets/voice/tom/${L}/${id}.mp3`); }
export function stockUrl(id, lang) { const L = lang === 'en' ? 'en' : 'pt'; return asset(`assets/voice/${L}/${id}.mp3`); }

function withTimeout(p, ms, fallback) {
  return new Promise((resolve) => {
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; resolve(fallback); } }, ms);
    Promise.resolve(p).then((v) => { if (!done) { done = true; clearTimeout(t); resolve(v); } }, () => { if (!done) { done = true; clearTimeout(t); resolve(fallback); } });
  });
}

function urlExists(url) {
  if (existsCache.has(url)) return existsCache.get(url);
  const p = (async () => {
    try {
      let r = await fetch(url, { method: 'HEAD' });
      if (r.status === 405 || r.status === 501) r = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-1' } });
      return r.ok;
    } catch (e) { return false; }
  })();
  existsCache.set(url, p);
  return p;
}

export async function resolveVoiceUrl(id, lang) {
  if (!id) return null;
  const tUrl = tomUrl(id, lang), sUrl = stockUrl(id, lang);
  const stockP = urlExists(sUrl);
  const tomHit = await withTimeout(urlExists(tUrl), TOM_WAIT, false);
  if (tomHit) { tomOk.add((lang === 'en' ? 'en' : 'pt') + ':' + id); return tUrl; }
  if (await stockP) return sUrl;
  return null;
}

// Synchronous URL for play(): use a known Tom override if we already proved it exists,
// otherwise the stock path (every manifest line has one). Never await on the play path.
function peekUrl(id, lang) {
  if (!id) return null;
  const L = lang === 'en' ? 'en' : 'pt';
  const tUrl = tomUrl(id, L), sUrl = stockUrl(id, L);
  if (tomOk.has(L + ':' + id)) return tUrl;
  return sUrl;
}

function probeTom(id, lang) {
  if (!id) return;
  const L = lang === 'en' ? 'en' : 'pt';
  if (tomOk.has(L + ':' + id)) return;
  const tUrl = tomUrl(id, L);
  Promise.resolve(urlExists(tUrl)).then((ok) => { if (ok) tomOk.add(L + ':' + id); }).catch(() => {});
}

export function prefetchIds(ids, lang) {
  const L = lang === 'en' ? 'en' : 'pt';
  (ids || []).forEach((id) => { if (id) { peekUrl(id, L); probeTom(id, L); urlExists(stockUrl(id, L)); } });
}

function loadManifest() {
  if (typeof fetch === 'undefined') return;
  fetch(asset('assets/voice/manifest.json')).then((r) => r.ok ? r.json() : null).then((man) => {
    if (!man || !man.lines) return;
    for (const L of man.lines) {
      for (const lang of ['en', 'pt']) {
        if (L.files && L.files[lang]) existsCache.set(asset(L.files[lang]), Promise.resolve(true));
      }
    }
  }).catch(() => {});
}
if (typeof fetch !== 'undefined') loadManifest();

function clearElHandlers() {
  if (!el) return;
  el.onended = el.onerror = el.onpause = el.onstalled = el.onwaiting = el.onsuspend = null;
}

function clearStall() { stallGen++; if (stallTimer) { clearTimeout(stallTimer); stallTimer = 0; } }

function armStall(a) {
  clearStall();
  if (!a) return;
  const my = ++stallGen;
  const t0 = a.currentTime || 0;
  const start = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const check = () => {
    stallTimer = 0;
    if (my !== stallGen || muted || userPaused) return;
    if (!current || current.kind !== 'file') return;
    if (a.ended || (!a.paused && a.currentTime > t0 + 0.04)) return;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - start >= STALL_MS) { blocked = true; emit(); return; }
    stallTimer = setTimeout(check, 200);
  };
  stallTimer = setTimeout(check, STALL_MS);
}

function onMediaTrouble() {
  if (muted || userPaused || !current || current.kind !== 'file') return;
  armStall(el);
}

// v0.8.9: soft cuts. A clip that is interrupted mid-sound (skip, step change, language switch, mute, pause) used to be cut dead at an
// arbitrary sample, which is an audible click. Ramp the element volume down over ~28 ms first, then pause. iOS keeps element.volume fixed
// at 1, so there the ramp is skipped (volOK = false) and behaviour is unchanged. Hidden tabs skip it too (timers are throttled there).
const FADE_MS = 28;
let volOK = null, fadeGen = 0, fadeT = 0, playGen = 0;
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
function canFade(a) {
  if (volOK === null) { try { const v = a.volume; a.volume = 0.5; volOK = Math.abs(a.volume - 0.5) < 0.01; a.volume = v; } catch (e) { volOK = false; } }
  return volOK;
}
function softLive(a) {
  return !!(a && !a.paused && !a.ended && a.currentTime > 0.03 && !a.muted && a.readyState >= 2 && String(a.src).indexOf('data:') !== 0 &&
    !(typeof document !== 'undefined' && document.hidden) && canFade(a));
}
function fadeOut(a, ms, done) {
  const my = ++fadeGen, v0 = a.volume, t0 = nowMs();
  if (fadeT) { clearTimeout(fadeT); fadeT = 0; }
  const step = () => {
    fadeT = 0; if (my !== fadeGen) return;
    const k = Math.min(1, (nowMs() - t0) / ms);
    try { a.volume = Math.max(0, v0 * (1 - k)); } catch (e) { /* ignore */ }
    if (k >= 1) { try { a.pause(); } catch (e) { /* ignore */ } try { a.volume = 1; } catch (e) { /* ignore */ } done && done(); }
    else fadeT = setTimeout(step, 5);
  };
  step();
}
function softPause(a) { if (!a) return; if (softLive(a)) fadeOut(a, FADE_MS); else { try { a.pause(); } catch (e) { /* ignore */ } } }

// Pause only. Never set src to empty: tablets treat a cleared element as a new sound and drop the unlock.
function stopPlayback() {
  clearElHandlers();
  clearStall();
  if (!el) return;
  softPause(el);
}

const keyOf = (j) => (j ? (j.id || j.text || null) : null);

function skipSilent() {
  const cb = endCb; endCb = null; current = null; blocked = false;
  cb && cb();
  if (!current && !pending && !muted) {
    const nxt = nextProvider && nextProvider();
    if (nxt) { lastJob = nxt; pending = nxt; endCb = (nxt.opts && nxt.opts.onend) || null; startLine(nxt); }
  }
  emit();
}

function fireEnd() {
  endedKey = keyOf(lastJob);
  const cb = endCb; endCb = null; current = null; pending = null; blocked = false;
  userPaused = false; clearStall();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  // Call the line's onend first: hook queues and card tours start the NEXT clip here,
  // in the ended turn, on the same element, with no await.
  cb && cb();
  if (!current && !pending && !muted) {
    const nxt = nextProvider && nextProvider();
    if (nxt) { lastJob = nxt; pending = nxt; endCb = (nxt.opts && nxt.opts.onend) || null; startLine(nxt); }
  }
  emit();
}

export function stopSpeak() {
  gen++;
  current = null; endCb = null; pending = null; blocked = false; userPaused = false;
  stopPlayback();
  if (canSpeak()) {
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  emit();
}
export function pauseSpeak() {
  userPaused = true; clearStall();
  if (el && !el.paused) { softPause(el); return; }
  if (canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused) try { speechSynthesis.pause(); } catch (e) { /* ignore */ }
}
export function resumeSpeak() {
  if (el && el.paused && el.src && !String(el.src).startsWith('data:')) {
    userPaused = false;
    const p = el.play();
    if (p && p.catch) p.catch((err) => { if (isNotAllowed(err)) { blocked = true; emit(); } else armStall(el); });
    else armStall(el);
    return;
  }
  if (canSpeak() && speechSynthesis.paused) try { speechSynthesis.resume(); } catch (e) { /* ignore */ }
}

function playFile(url, clean, lang, id, triedFallback) {
  const a = ensureEl();
  if (!a) { skipSilent(); return false; }
  silenceGen++;
  clearElHandlers();
  userPaused = false;
  if (softLive(a)) {   // v0.8.9: something is sounding right now: fade it out (28 ms), then start this clip
    const my = ++playGen;
    fadeOut(a, FADE_MS, () => { if (my === playGen) playFile(url, clean, lang, id, triedFallback); });
    return true;
  }
  playGen++;
  try { a.pause(); } catch (e) { /* ignore */ }
  a.muted = false;
  try { a.volume = 1; } catch (e) { /* ignore */ }
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  current = { kind: 'file', url, id };
  let failed = false;
  const fail = (err) => {
    if (failed) return; failed = true;
    if (current && current.kind === 'file' && current.url !== url) return;
    if (isNotAllowed(err)) {
      blocked = true;
      pending = Object.assign({}, pending || lastJob || {}, { clean, lang, id, text: clean, url, opts: { id, onend: endCb } });
      emit();
      return;
    }
    if (!triedFallback && id && String(url).indexOf('/voice/tom/') !== -1) {
      // same turn as the error handler — stay on the unlocked element, no await
      playFile(stockUrl(id, lang), clean, lang, id, true);
      return;
    }
    // missing / broken file: skip silently so the tour can continue (no recovery pill)
    skipSilent();
  };
  a.onended = () => { if (current && current.kind === 'file' && current.url === url) fireEnd(); };
  a.onerror = () => fail();
  a.onstalled = onMediaTrouble;
  a.onwaiting = onMediaTrouble;
  a.onsuspend = onMediaTrouble;
  try {
    let abs = url; try { abs = new URL(url, location.href).href; } catch (e) { /* ignore */ }
    if (a.src === abs && a.readyState >= 2) { try { a.currentTime = 0; } catch (e) { /* ignore */ } }   // v0.8.4: primed clip, keep its buffer
    else a.src = url;   // assign the next clip; never assign ''
  } catch (e) { fail(e); return false; }
  const p = a.play();
  if (p && p.then) {
    p.then(() => { unlocked = true; blocked = false; armStall(a); emit(); }).catch(fail);
  } else if (!p) { /* some engines play sync and fire onerror later */ armStall(a); }
  else armStall(a);
  blocked = false;
  emit();
  return true;
}

function speakTTS(clean, lang) {
  if (!canSpeak()) return false;
  const u = new SpeechSynthesisUtterance(clean);
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  u.lang = voice && voice.lang ? voice.lang : (lang === 'pt' ? 'pt-PT' : 'en-GB');
  u.rate = 0.9;
  u.pitch = 0.9;
  current = { kind: 'tts', u };
  u.onend = () => { if (!current || current.u !== u) return; endedKey = keyOf(lastJob); current = null; const cb = endCb; endCb = null; cb && cb(); emit(); };
  u.onerror = (ev) => {
    if (!current || current.u !== u) return;
    if (ev && isNotAllowed(ev.error || ev)) { blocked = true; emit(); return; }
    current = null; endCb = null; emit();
  };
  try { speechSynthesis.speak(u); } catch (e) { current = null; if (isNotAllowed(e)) { blocked = true; emit(); return false; } endCb = null; return false; }
  blocked = false;
  emit();
  return true;
}

function startLine(job) {
  if (!job || (muted && !job.force)) return false;
  const clean = job.clean || job.text;
  const lang = job.lang === 'en' ? 'en' : 'pt';
  const id = job.id || (job.opts && job.opts.id);
  endCb = (job.opts && job.opts.onend) || endCb;
  const my = ++gen;
  // Play in THIS turn. peekUrl is synchronous (stock path, or a Tom file we already know).
  const url = job.url || (id ? peekUrl(id, lang) : null);
  if (url) {
    job.url = url;
    if (id) probeTom(id, lang);   // background only; this play uses the known url
    playFile(url, clean, lang, id);
    return true;
  }
  if (id) {
    current = { kind: 'pending', id, my };
    resolveVoiceUrl(id, lang).then((u) => {
      if (gen !== my) return;
      if (u) { job.url = u; playFile(u, clean, lang, id); return; }
      haveFiles = false;
      skipSilent();
    }).catch(() => { if (gen === my) skipSilent(); });
    return true;
  }
  // no file id: skip rather than using TTS (TTS would also need a gesture and can surface the pill)
  skipSilent();
  return false;
}

export function speak(text, lang, opts = {}) {
  const clean = sanitizeSpeak(String(text || '').replace(/\s+/g, ' ').trim(), lang === 'en' ? 'en' : 'pt');
  const id = opts.id;
  // Already playing this line (the ended handler started it early): leave it alone.
  if (id && current && current.id === id && (isPlaying() || (current.kind === 'file' && el && !el.paused))) return true;
  gen++;
  // Do not clear src. Pause only if something else is on the element.
  if (current && current.kind === 'file') { if (el && !el.paused && !el.ended) softPause(el); }
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  current = null;
  endCb = opts.onend || null;
  const L = lang === 'en' ? 'en' : 'pt';
  if (clean) {
    // remember the line even when Read aloud is OFF, so the ▶ button can play it
    if (!lastJob || keyOf(lastJob) !== (opts.id || clean) || lastJob.lang !== L) endedKey = null;
    lastJob = { text: clean, clean, lang: L, id: opts.id, hook: !!opts.hook, opts: { id: opts.id, onend: opts.onend } };
  }
  if (!clean || muted) { pending = null; blocked = false; emit(); return false; }
  pending = lastJob;
  return startLine(pending);
}

// A hook or caption can register its line without playing (Read aloud OFF) so ▶ can play it on demand.
export function rememberLine(text, lang, opts = {}) {
  const L = lang === 'en' ? 'en' : 'pt';
  const clean = sanitizeSpeak(String(text || '').replace(/\s+/g, ' ').trim(), L);
  if (!clean) return false;
  if (!lastJob || keyOf(lastJob) !== (opts.id || clean) || lastJob.lang !== L) endedKey = null;
  lastJob = { text: clean, clean, lang: L, id: opts.id, hook: !!opts.hook, opts: { id: opts.id } };
  emit();
  return true;
}
export function hasLine() { return !!lastJob; }
export function lastLineIsHook() { return !!(lastJob && lastJob.hook); }

export function lineStatus() {
  const j = lastJob; if (!j) return 'none';
  const fileLine = !!(el && el.src && !el.src.startsWith('data:') && current && current.kind === 'file');
  if (fileLine) {
    if (el.ended) return 'ended';
    if (!el.paused) return 'playing';
    if (el.currentTime > 0) return 'paused';
  }
  if (canSpeak() && current && current.kind === 'tts') {
    if (speechSynthesis.paused) return 'paused';
    if (speechSynthesis.speaking) return 'playing';
  }
  if (endedKey && endedKey === keyOf(j)) return 'ended';
  return 'idle';
}

// Play the current line from its start, inside the tap, even when Read aloud is OFF (does not switch it on).
export function playLastLine() {
  unlockSpeak();
  const j = lastJob; if (!j) return false;
  gen++;
  stopPlayback();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  current = null; endCb = null; endedKey = null; blocked = false;
  const job = Object.assign(j, { force: true, opts: { id: j.id } });
  pending = job;
  const ok = startLine(job);
  emit();
  return ok;
}

// ▶ → play from start; ❚❚ → pause; resume from ▶ after a pause; ⟲ → play again.
export function togglePlayLine() {
  unlockSpeak();
  const st = lineStatus();
  if (st === 'playing') {
    userPaused = true; clearStall();
    if (el && !el.paused) softPause(el);
    else if (canSpeak() && speechSynthesis.speaking) { try { speechSynthesis.pause(); } catch (e) { /* ignore */ } }
    emit();
    return 'paused';
  }
  if (st === 'paused') {
    if (el && el.paused && el.src && !el.src.startsWith('data:')) {
      userPaused = false;
      const p = el.play();
      if (p && p.catch) p.catch((err) => { if (isNotAllowed(err)) { blocked = true; emit(); } });
    } else if (canSpeak() && speechSynthesis.paused) { try { speechSynthesis.resume(); } catch (e) { /* ignore */ } }
    emit();
    return 'playing';
  }
  return playLastLine() ? 'playing' : 'none';
}

export function retrySpeak() {
  unlockSpeak();
  if (muted || !pending) return false;
  blocked = false;
  return startLine(pending);
}

function onUserGesture(ev) {
  const was = armed;
  armed = true;
  resumeCtx();
  const t = ev && ev.target;
  const onBtn = !!(t && t.closest && t.closest('.playLine, #tapHear, #landing button[data-l]'));   // those buttons start the line themselves (v0.8.4: landing primes its slogan)
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const waiting = !onBtn && !muted && pending && (blocked || (!isPlaying() && !current)) && (now - gestureAt > 350);
  if (waiting) { gestureAt = now; startLine(pending); }
  else if (!unlocked) playSilence();
  if (!was) emit();
}

if (typeof document !== 'undefined') {
  const bind = () => {
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => {
      document.addEventListener(ev, onUserGesture, { capture: true, passive: true });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
}

export function state() {
  const v = pickVoice(typeof document !== 'undefined' ? (document.documentElement.lang || 'pt') : 'pt');
  const fileOn = !!(el && el.src && !el.src.startsWith('data:') && !el.paused && !el.ended);
  const ttsOn = canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused;
  return {
    muted, armed, unlocked, blocked,
    line: lineStatus(), hasLine: !!lastJob, hookLine: !!(lastJob && lastJob.hook), lineId: lastJob ? (lastJob.id || null) : null,
    can: hasSpeech(), speaking: fileOn || ttsOn,
    paused: !!(el && el.paused && el.src && !el.src.startsWith('data:') && el.currentTime > 0) || (canSpeak() && speechSynthesis.paused),
    voice: v ? { name: v.name, lang: v.lang } : null,
    voices: voices.length,
    source: (el && el.src && !el.src.startsWith('data:')) ? 'file' : (ttsOn || (current && current.kind === 'tts') ? 'tts' : (current && current.kind === 'pending' ? 'file' : null)),
    id: current && current.id ? current.id : (pending && pending.id ? pending.id : null),
    src: (el && el.src && !el.src.startsWith('data:')) ? (el.currentSrc || el.src) : null,
    duration: el && isFinite(el.duration) ? el.duration : null,
    currentTime: el && el.src && !el.src.startsWith('data:') ? el.currentTime : 0,
    ended: !!(el && el.ended),
    pending: !!(pending && !muted),
  };
}

export { sanitizeSpeak };
export function speakLabel(u, on) {
  if (on) return u.speakOff || (u.speak && u.speak.off) || 'Mute';
  return u.speakOn || (u.speak && u.speak.on) || 'Listen';
}
