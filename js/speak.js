// v0.6.4 — spoken narration.
// Prefer pre-generated warm, deep male MP3s (pt-PT-DuarteNeural / en-GB-RyanNeural)
// at assets/voice/<lang>/<id>.mp3. If assets/voice/tom/<lang>/<id>.mp3 is present,
// that file wins (Tom's own recording, same id, no code change).
// Fall back to speechSynthesis only when a file is missing, preferring male voices.
// Speech never starts on its own: armSpeak() must run from a click, tap or key first.
import { sanitizeSpeak } from './voice-sanitize.js?v=0.6.4.2';
const STORE = 'ds-speak';
const VER = '0.6.4.2';
const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

function loadPref() {
  try { const v = localStorage.getItem(STORE); if (v === '0') return true; if (v === '1') return false; } catch (e) { /* ignore */ }
  return true;    // default: voice OFF (opt-in). Choice is remembered in localStorage.
}

let muted = loadPref();
let armed = false;
let voices = [];
let current = null;
let endCb = null;
let onChange = [];
let audio = null;
let haveFiles = true;   // we ship assets/voice; refined after first probe
const existsCache = new Map();

function emit() { for (const fn of onChange) try { fn(state()); } catch (e) { /* ignore */ } }
function loadVoices() { if (!canSpeak()) return; voices = speechSynthesis.getVoices() || []; }
if (canSpeak()) {
  loadVoices();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', loadVoices);
  else speechSynthesis.onvoiceschanged = loadVoices;
}

export function onSpeakChange(fn) { onChange.push(fn); return () => { onChange = onChange.filter((x) => x !== fn); }; }
export function armSpeak() { if (!armed) { armed = true; emit(); } }
export function isArmed() { return armed; }
export function isMuted() { return muted; }
export function hasSpeech() { return haveFiles || canSpeak(); }

export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(STORE, muted ? '0' : '1'); } catch (e) { /* ignore */ }
  if (muted) stopSpeak();
  emit();
}
export function toggleSpeak() { armSpeak(); setMuted(!muted); return !muted; }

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
  const L = lang === 'en' ? 'en' : 'pt';
  const tom = `assets/voice/tom/${L}/${id}.mp3`;
  const stock = `assets/voice/${L}/${id}.mp3`;
  const tomUrl = asset(tom), stockUrl = asset(stock);
  const [tomOk, stockOk] = await Promise.all([urlExists(tomUrl), urlExists(stockUrl)]);
  if (tomOk) return tomUrl;
  if (stockOk) return stockUrl;
  return null;
}

function stopAudio() {
  if (!audio) return;
  try { audio.pause(); audio.onended = audio.onerror = audio.onpause = null; audio.removeAttribute('src'); audio.load(); } catch (e) { /* ignore */ }
  audio = null;
}

function fireEnd() {
  const cb = endCb; endCb = null; current = null; stopAudio();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  cb && cb();
}

export function stopSpeak() {
  current = null; endCb = null;
  stopAudio();
  if (canSpeak()) {
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
}
export function pauseSpeak() {
  if (audio && !audio.paused) { try { audio.pause(); } catch (e) { /* ignore */ } return; }
  if (canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused) try { speechSynthesis.pause(); } catch (e) { /* ignore */ }
}
export function resumeSpeak() {
  if (audio && audio.paused && audio.src) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); return; }
  if (canSpeak() && speechSynthesis.paused) try { speechSynthesis.resume(); } catch (e) { /* ignore */ }
}

function playFile(url, clean, lang, id) {
  stopAudio();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  const a = new Audio(url);
  a.preload = 'auto';
  audio = a;
  current = { kind: 'file', url, id };
  a.onended = () => { if (audio !== a) return; audio = null; fireEnd(); };
  let failed = false;
  const fail = () => {
    if (failed) return; failed = true;
    if (audio !== a && current && current.kind === 'file' && current.url !== url) return;
    audio = null;
    if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); }
  };
  a.onerror = fail;
  const p = a.play();
  if (p && p.catch) p.catch(fail);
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
  u.onend = () => { if (!current || current.u !== u) return; current = null; const cb = endCb; endCb = null; cb && cb(); };
  u.onerror = () => { if (!current || current.u !== u) return; current = null; endCb = null; };
  try { speechSynthesis.speak(u); } catch (e) { current = null; endCb = null; return false; }
  emit();
  return true;
}

export function speak(text, lang, opts = {}) {
  const clean = sanitizeSpeak(String(text || '').replace(/\s+/g, ' ').trim(), lang === 'en' ? 'en' : 'pt');
  stopSpeak();
  if (!clean || muted || !armed) return false;
  endCb = opts.onend || null;
  const id = opts.id;
  if (id) {
    const token = { kind: 'pending', id };
    current = token;
    resolveVoiceUrl(id, lang).then((url) => {
      if (current !== token) return;
      if (url) { playFile(url, clean, lang, id); return; }
      haveFiles = false;
      if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); }
    }).catch(() => {
      if (current !== token) return;
      if (!speakTTS(clean, lang)) { const cb = endCb; endCb = null; current = null; cb && cb(); }
    });
    return true;
  }
  return speakTTS(clean, lang);
}

export function state() {
  const v = pickVoice(typeof document !== 'undefined' ? (document.documentElement.lang || 'pt') : 'pt');
  const fileOn = !!(audio && !audio.paused && !audio.ended);
  const ttsOn = canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused;
  return {
    muted, armed, can: hasSpeech(), speaking: fileOn || ttsOn,
    paused: !!(audio && audio.paused && audio.src && audio.currentTime > 0) || (canSpeak() && speechSynthesis.paused),
    voice: v ? { name: v.name, lang: v.lang } : null,
    voices: voices.length,
    source: audio ? 'file' : (ttsOn || (current && current.kind === 'tts') ? 'tts' : (current && current.kind === 'pending' ? 'file' : null)),
    id: current && current.id ? current.id : null,
    src: audio ? audio.currentSrc || audio.src || null : null,
    duration: audio && isFinite(audio.duration) ? audio.duration : null,
    currentTime: audio ? audio.currentTime : 0,
    ended: !!(audio && audio.ended),
  };
}

export { sanitizeSpeak };
export function speakLabel(u, on) {
  if (on) return u.speakOff || (u.speak && u.speak.off) || 'Mute';
  return u.speakOn || (u.speak && u.speak.on) || 'Listen';
}
