// v0.6.5 — playback hooks for landing, journey, room intros and nursery.
// Looks up texts from voice-data.js. Speaks only when voice is on (opt-in) and armed.
// Never overlaps the 365 card tour: cards open() should call stopHook(), and room-days
// is not spoken on walk-in.
import { hookText, hookLine, ROOM_INTRO_ID, JOURNEY_ARRIVE_ID, PLANT_HOOK_ID, NURSERY_SIGN_ID } from './voice-data.js?v=0.9.10';
import { speak, stopSpeak, isMuted, rememberLine } from './speak.js?v=0.9.10';
import { HOOK_BY_ID } from './voice-data.js?v=0.9.10';
import { DATA_ROOMS } from './engine/adapter-legacy.js?v=0.9.10';
// v0.7: rooms and pieces bring their own lines (data/rooms/<id>.json "voice"); existing ids are never renamed.
for (const r of DATA_ROOMS) for (const v of r.voice || []) {
  if (!HOOK_BY_ID[v.id]) HOOK_BY_ID[v.id] = { kind: v.intro ? 'room-intro' : 'journey-arrive', ...v };
  if (v.intro && !ROOM_INTRO_ID[v.intro]) ROOM_INTRO_ID[v.intro] = v.id;
  if (v.arrive && (v.replace || !JOURNEY_ARRIVE_ID[v.arrive])) JOURNEY_ARRIVE_ID[v.arrive] = v.id;   // v0.7.6: a data line may take over a stop (the old id stays in the manifest)
}

let lastId = null;
let lastAt = 0;
let chainToken = 0;

export function stopHook() {
  chainToken++;
  lastId = null;
  stopSpeak();
}

export function hookActive() { return lastId; }

export function speakHook(id, lang, opts = {}) {
  if (!id) return false;
  // v0.9.7 draft: a data voice line with "voice": false is caption-only / muted (new words, recorded clip still says the old sentence): never play it.
  const hl = hookLine(id); if (hl && hl.voice === false) return false;
  const text = hookText(id, lang);
  if (!text) return false;
  if (isMuted()) { rememberLine(text, lang, { id, hook: true }); return false; }
  lastId = id;
  lastAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const my = ++chainToken;
  return speak(text, lang, {
    id,
    hook: true,
    onend: () => {
      if (chainToken !== my) return;
      if (lastId === id) lastId = null;
      opts.onend && opts.onend();
    },
  });
}

export function speakHookQueue(ids, lang) {
  const list = (ids || []).filter(Boolean);
  if (!list.length) return false;
  if (isMuted()) { const t0 = hookText(list[0], lang); if (t0) rememberLine(t0, lang, { id: list[0], hook: true }); return false; }
  const my = ++chainToken;
  const run = (i) => {
    if (chainToken !== my || i >= list.length) return;
    const id = list[i];
    const hl = hookLine(id); if (hl && hl.voice === false) { run(i + 1); return; }   // v0.9.7 draft: muted data line
    const text = hookText(id, lang);
    if (!text) { run(i + 1); return; }
    lastId = id;
    speak(text, lang, {
      id,
      hook: true,
      onend: () => {
        if (chainToken !== my) return;
        if (i + 1 < list.length) run(i + 1);   // v0.8.3: next clip in the ended handler, same element, no timer
        else lastId = null;
      },
    });
  };
  run(0);
  return true;
}

export function speakRoomIntro(room, lang, ctx = {}) {
  if (!room) return false;
  if (ctx.cardsOpen || ctx.ui === 'cards' || ctx.ui === 'story' || ctx.ui === 'panel') return false;
  if (ctx.journeyOn) return false;
  if (room === 'days') return false;   // 365 card tour owns narration in that room
  const id = ROOM_INTRO_ID[room];
  if (!id) return false;
  if (lastId === id && ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - lastAt) < 8000) return false;
  return speakHook(id, lang);
}

export function speakJourneyArrive(room, lang) {
  const id = JOURNEY_ARRIVE_ID[room];
  return id ? speakHook(id, lang) : false;
}

export function speakPlantHook(item, lang) {
  const id = PLANT_HOOK_ID[item];
  return id ? speakHook(id, lang) : false;
}

export function speakNurserySign(lang) { return speakHook(NURSERY_SIGN_ID, lang); }

export { ROOM_INTRO_ID, JOURNEY_ARRIVE_ID, PLANT_HOOK_ID, hookLine, hookText };
