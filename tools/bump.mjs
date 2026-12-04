// Bump the cache-busting version everywhere: node tools/bump.mjs 0.7.0
import fs from 'fs';
const NEW = process.argv[2]; if (!/^\d+\.\d+\.\d+(\.\d+)?$/.test(NEW || '')) { console.error('usage: node tools/bump.mjs X.Y.Z'); process.exit(1); }
const OLD = JSON.parse(fs.readFileSync('version.json', 'utf8')).version;
const esc = (s) => s.replace(/\./g, '\\.');
const files = ['index.html', 'style.css', ...fs.readdirSync('js').filter((f) => f.endsWith('.js')).map((f) => 'js/' + f), ...['js/engine', 'js/rooms'].flatMap((d) => (fs.existsSync(d) ? fs.readdirSync(d).map((f) => d + '/' + f) : []))];
let n = 0;
for (const f of files) {
  if (!fs.existsSync(f)) continue; const s = fs.readFileSync(f, 'utf8');
  let t = s.replace(new RegExp('\\?v=' + esc(OLD) + '(?![\\d.])', 'g'), '?v=' + NEW);
  if (f === 'js/config.js') t = t.replace(`APP_VERSION = '${OLD}'`, `APP_VERSION = '${NEW}'`);
  if (f === 'js/speak.js') t = t.replace(`const VER = '${OLD}'`, `const VER = '${NEW}'`);
  if (t !== s) { fs.writeFileSync(f, t); n++; }
}
fs.writeFileSync('version.json', JSON.stringify({ version: NEW, name: 'diederich-showroom', draft: true }));
console.log(`bumped ${OLD} -> ${NEW} in ${n} files`);
