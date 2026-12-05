// v0.7.9.3 — spoken narration (voice is ON by default; a stored OFF choice is respected).
// Prefer pre-generated warm, deep male MP3s (pt-PT-DuarteNeural / en-GB-RyanNeural)
// at assets/voice/<lang>/<id>.mp3. If assets/voice/tom/<lang>/<id>.mp3 is present,
// that file wins (Tom's own recording, same id, no code change).
// Fall back to speechSynthesis only when a file is missing, preferring male voices.
// Browsers need a gesture: the first pointer/click/key unlocks a shared HTMLAudioElement
// (and resumes an AudioContext) and starts the pending line right away. The Read aloud toggle also unlocks.
// The round ▶ button (playLine) plays the current line even when Read aloud is OFF, without switching it on.
// If play() is still blocked, the UI shows “Tap to hear” and retries inside that tap.
import { sanitizeSpeak } from './voice-sanitize.js?v=0.7.9.3';
const STORE = 'ds-speak';
const VER = '0.7.9.3';
const TOM_WAIT = 400;
const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

// 0.05s silent wav — used only to unlock the shared element inside a user gesture
const SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function loadPref() {
  try { const v = localStorage.getItem(STORE); if (v === '0') return true; if (v === '1') return false; } catch (e) { /* ignore */ }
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

let el = null;
let actx = null;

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

export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(STORE, muted ? '0' : '1'); } catch (e) { /* ignore */ }
  if (muted) { blocked = false; pending = null; stopSpeak(); }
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
  const tomOk = await withTimeout(urlExists(tUrl), TOM_WAIT, false);
  if (tomOk) return tUrl;
  if (await stockP) return sUrl;
  return null;
}

function clearElHandlers() {
  if (!el) return;
  el.onended = el.onerror = el.onpause = null;
}

function stopPlayback() {
  clearElHandlers();
  if (!el) return;
  try { el.pause(); if (el.currentTime) el.currentTime = 0; } catch (e) { /* ignore */ }
}

const keyOf = (j) => (j ? (j.id || j.text || null) : null);
function fireEnd() {
  endedKey = keyOf(lastJob);
  const cb = endCb; endCb = null; current = null; pending = null; blocked = false;
  stopPlayback();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  cb && cb();
}

export function stopSpeak() {
  gen++;
  current = null; endCb = null; pending = null; blocked = false;
  stopPlayback();
  if (canSpeak()) {
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
  emit();
}
export function pauseSpeak() {
  if (el && !el.paused) { try { el.pause(); } catch (e) { /* ignore */ } return; }
  if (canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused) try { speechSynthesis.pause(); } catch (e) { /* ignore */ }
}
export function resumeSpeak() {
  if (el && el.paused && el.src && !el.src.startsWith('data:')) {
    const p = el.play();
    if (p && p.catch) p.catch((err) => { if (isNotAllowed(err)) { blocked = true; emit(); } });
    return;
  }
  if (canSpeak() && speechSynthesis.paused) try { speechSynthesis.resume(); } catch (e) { /* ignore */ }
}

function failToTTSOrEnd(clean, lang) {
  if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); emit(); }
}

function playFile(url, clean, lang, id, triedFallback) {
  const a = ensureEl();
  if (!a) { failToTTSOrEnd(clean, lang); return false; }
  silenceGen++;
  clearElHandlers();
  try { a.pause(); } catch (e) { /* ignore */ }
  a.muted = false;
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  current = { kind: 'file', url, id };
  let failed = false;
  const fail = (err) => {
    if (failed) return; failed = true;
    if (current && current.kind === 'file' && current.url !== url) return;
    if (isNotAllowed(err)) {
      blocked = true;
      pending = Object.assign({}, pending || {}, { clean, lang, id, text: clean, url, opts: { id, onend: endCb } });
      emit();
      return;
    }
    if (!triedFallback && id && url.indexOf('/voice/tom/') !== -1) {
      playFile(stockUrl(id, lang), clean, lang, id, true);
      return;
    }
    failToTTSOrEnd(clean, lang);
  };
  a.onended = () => { if (current && current.kind === 'file' && current.url === url) fireEnd(); };
  a.onerror = () => fail();
  try { a.src = url; } catch (e) { fail(e); return false; }
  const p = a.play();
  if (p && p.catch) p.catch(fail);
  else if (!p) { /* some engines play sync and fire onerror later */ }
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
  // A known url must be played in this turn (inside a user gesture), not after another fetch.
  if (job.url) { playFile(job.url, clean, lang, id); return true; }
  if (id) {
    const token = { kind: 'pending', id, my };
    current = token;
    resolveVoiceUrl(id, lang).then((url) => {
      if (gen !== my) return;
      if (url) {
        job.url = url;
        playFile(url, clean, lang, id);
        return;
      }
      haveFiles = false;
      if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); emit(); }
    }).catch(() => {
      if (gen !== my) return;
      if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); emit(); }
    });
    return true;
  }
  return speakTTS(clean, lang);
}

export function speak(text, lang, opts = {}) {
  const clean = sanitizeSpeak(String(text || '').replace(/\s+/g, ' ').trim(), lang === 'en' ? 'en' : 'pt');
  gen++;
  stopPlayback();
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
    if (el && !el.paused) { try { el.pause(); } catch (e) { /* ignore */ } }
    else if (canSpeak() && speechSynthesis.speaking) { try { speechSynthesis.pause(); } catch (e) { /* ignore */ } }
    emit();
    return 'paused';
  }
  if (st === 'paused') {
    if (el && el.paused && el.src && !el.src.startsWith('data:')) {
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
  const onBtn = !!(t && t.closest && t.closest('.playLine, #tapHear'));   // those buttons start the line themselves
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
