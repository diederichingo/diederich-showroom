// Merge data/*.json into data/site.bundle.json (the one file the site fetches). Run after editing any data file.
// Usage: node tools/build-data.mjs   (also checks references; exit 1 on errors)
import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); const D = (p) => path.join(ROOT, 'data', p);
const J = (p) => JSON.parse(fs.readFileSync(D(p), 'utf8'));
const site = J('site.json'), shell = J(`shell/${site.shell}.json`), journey = J('journey.json');
const rooms = {}; for (const f of fs.readdirSync(D('rooms')).filter((f) => f.endsWith('.json')).sort()) { const r = J('rooms/' + f); rooms[r.id] = r; }
const err = [];
const alias = {}; for (const r of Object.values(rooms)) for (const a of r.aliases || []) alias[a] = r.id;
const known = (id) => rooms[id] || alias[id];
for (const id of site.rooms) if (!rooms[id]) err.push(`site.rooms: unknown room ${id}`);
for (const id of site.zoneOrder || []) if (!rooms[id]) err.push(`site.zoneOrder: unknown room ${id}`);
for (const s of journey.stops) { const id = typeof s === 'string' ? s : s.room; if (!known(id)) err.push(`journey: unknown stop ${id}`); }
for (const r of Object.values(rooms)) { if (r.slot && !shell.slots[r.slot]) err.push(`${r.id}: unknown slot ${r.slot}`); if (!r.box && r.slot) r.box = shell.slots[r.slot]; }
if (err.length) { console.error(err.join('\n')); process.exit(1); }
const bundle = { generated: 'tools/build-data.mjs — do not edit by hand', site, shell, journey, rooms };
fs.writeFileSync(D('site.bundle.json'), JSON.stringify(bundle));
console.log(`data/site.bundle.json: ${Object.keys(rooms).length} rooms, ${journey.stops.length} journey stops`);
