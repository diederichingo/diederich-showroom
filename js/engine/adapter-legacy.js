// v0.7 adapter: gives the old module-level tables (ROOMS, ROOM_TAG, PRESETS, INFO_ROOMS, ...) from the registry,
// so existing code keeps its names while the data moves to data/rooms/*.json.
import { ROOM, ROOM_IDS, SITE, JOURNEY, roomField, resolveRoom } from './registry.js?v=0.7.9.3';
const pairs = (f) => Object.fromEntries(Object.entries(roomField(f)).map(([k, v]) => [k, { en: v.en, pt: v.pt }]));
export const ROOMS = pairs('title');
export const ROOM_TAG = pairs('tag');
export const ROOM_LINE = pairs('line');
export const PRESET_LABEL = (lang) => Object.fromEntries(Object.entries(roomField('preset')).map(([k, v]) => [k, v[lang] ?? v.en]));
export const POSES = roomField('pose');
export const INFO_ROOMS = ROOM_IDS.filter((id) => ROOM[id].info !== false);
export const ROOM_BOX = roomField('box');
export const ROOM_COL = Object.fromEntries(Object.entries(roomField('color')).map(([k, v]) => [k, parseInt(String(v).replace('#', ''), 16)]));
export const zoneOf = (id) => { const r = ROOM[id]; if (!r || r.noZone) return null; const [x0, x1, z0, z1] = r.zone || r.box; const z = { id, x0, x1, z0, z1 }; if (r.zoneStory) z.story = true; return z; };
export const ZONE_ORDER = SITE.zoneOrder || ROOM_IDS;
export const JOURNEY_FINALE = JOURNEY.finale || null;   // v0.7.6
export const JOURNEY_STOPS = JOURNEY.stops.map((s) => resolveRoom(typeof s === 'string' ? s : s.room));
export const ROOM_XF = Object.fromEntries(ROOM_IDS.map((id) => [id, ROOM[id].xf || null]));
export const STORY_PATH_WORLD = new Set(ROOM_IDS.filter((id) => ROOM[id].storyPath === 'world'));
export const ROOM_WING = roomField('wing');
export const MINI_LABEL = roomField('miniLabel');
export const DATA_ROOMS = ROOM_IDS.map((id) => ROOM[id]);
export const DATA_ITEMS = Object.assign({}, ...DATA_ROOMS.map((r) => r.items || {}));
export const ROOM_STEP = roomField('step');
