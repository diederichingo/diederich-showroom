// v0.6.4 — spoken narration via the Web Speech API (works on Samsung A16 Chrome after a user gesture).
// PT prefers a pt-PT voice, then pt-BR, then the browser default. EN prefers en-GB, then en-US.
// Speech never starts on its own: armSpeak() must run from a click, tap or key first (autoplay rules).
const STORE = 'ds-speak';
const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

function loadPref() {
  try { const v = localStorage.getItem(STORE); if (v === '0') return true; if (v === '1') return false; } catch (e) { /* ignore */ }
  return false;   // default: speaking on, but still waiting for a gesture
}

let muted = loadPref();
let armed = false;
let voices = [];
let current = null;
let endCb = null;
let onChange = [];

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
export function hasSpeech() { return canSpeak(); }

export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(STORE, muted ? '0' : '1'); } catch (e) { /* ignore */ }
  if (muted) stopSpeak();
  emit();
}
export function toggleSpeak() { armSpeak(); setMuted(!muted); return !muted; }

export function pickVoice(lang) {
  loadVoices();
  const list = voices;
  if (!list.length) return null;
  const norm = (s) => String(s || '').replace(/_/g, '-').toLowerCase();
  const tags = lang === 'pt'
    ? ['pt-pt', 'pt-br', 'pt']
    : ['en-gb', 'en-us', 'en-au', 'en-ie', 'en'];
  for (const tag of tags) {
    const hit = list.find((v) => {
      const l = norm(v.lang);
      return l === tag || l.startsWith(tag + '-') || (tag.length === 2 && l.split('-')[0] === tag);
    });
    if (hit) return hit;
  }
  if (lang === 'pt') {
    const hit = list.find((v) => /portugal|european portuguese|português de portugal/i.test((v.name || '') + ' ' + (v.lang || '')));
    if (hit) return hit;
  }
  return null;
}

export function stopSpeak() {
  current = null; endCb = null;
  if (canSpeak()) {
    try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
}
export function pauseSpeak() { if (canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused) try { speechSynthesis.pause(); } catch (e) { /* ignore */ } }
export function resumeSpeak() { if (canSpeak() && speechSynthesis.paused) try { speechSynthesis.resume(); } catch (e) { /* ignore */ } }

export function speak(text, lang, opts = {}) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  stopSpeak();
  if (!clean || muted || !armed || !canSpeak()) {
    if (opts.onend && (!clean || muted || !armed)) { /* caller handles fallback */ }
    return false;
  }
  const u = new SpeechSynthesisUtterance(clean);
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  u.lang = voice && voice.lang ? voice.lang : (lang === 'pt' ? 'pt-PT' : 'en-GB');
  u.rate = 0.95;
  u.pitch = 1;
  current = u;
  endCb = opts.onend || null;
  u.onend = () => { if (current !== u) return; current = null; const cb = endCb; endCb = null; cb && cb(); };
  u.onerror = () => { if (current !== u) return; current = null; endCb = null; };
  try { speechSynthesis.speak(u); } catch (e) { current = null; endCb = null; return false; }
  return true;
}

export function state() {
  const v = pickVoice(typeof document !== 'undefined' ? (document.documentElement.lang || 'pt') : 'pt');
  return {
    muted, armed, can: canSpeak(), speaking: canSpeak() && speechSynthesis.speaking && !speechSynthesis.paused,
    paused: canSpeak() && speechSynthesis.paused,
    voice: v ? { name: v.name, lang: v.lang } : null,
    voices: voices.length,
  };
}

export function speakLabel(u, on) {
  if (on) return u.speakOff || (u.speak && u.speak.off) || 'Mute';
  return u.speakOn || (u.speak && u.speak.on) || 'Listen';
}
