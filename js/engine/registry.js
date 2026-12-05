// v0.7 room registry: the one place a room's identity lives (data/rooms/*.json, merged by tools/build-data.mjs).
// Loaded once with top-level await, so every module that imports it sees the data synchronously.
import { APP_VERSION } from '../config.js?v=0.7.9.2';
let B;
try { const r = await fetch(`data/site.bundle.json?v=${APP_VERSION}`); if (!r.ok) throw new Error('HTTP ' + r.status); B = await r.json(); }
catch (e) { console.error('registry: could not load data/site.bundle.json', e); B = { site: { rooms: [], zoneOrder: [] }, shell: { slots: {} }, journey: { stops: [] }, rooms: {} }; }
export const BUNDLE = B;
export const SITE = B.site;
export const SHELL = B.shell;
export const ROOM = B.rooms;                                   // id -> room record
export const ROOM_IDS = SITE.rooms.filter((id) => ROOM[id]);  // ordered (info point, miniature)
const ALIAS = {}; for (const r of Object.values(ROOM)) for (const a of r.aliases || []) ALIAS[a] = r.id;
export const resolveRoom = (id) => (ROOM[id] ? id : ALIAS[id] || id);
export const JOURNEY = B.journey;
export const roomField = (field) => Object.fromEntries(ROOM_IDS.filter((id) => ROOM[id][field] != null).map((id) => [id, ROOM[id][field]]));
