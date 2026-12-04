// Compare two text dumps (tools/baseline/text-<tag>.json) ignoring key order. Usage: node tools/text-diff.mjs v070 v071 [--allow-new]
import fs from 'fs';
const [a, b] = process.argv.slice(2, 4).map((t) => JSON.parse(fs.readFileSync(`tools/baseline/text-${t}.json`, 'utf8')));
const allowNew = process.argv.includes('--allow-new'); const out = [];
(function cmp(x, y, p) {
  if (typeof x !== typeof y || Array.isArray(x) !== Array.isArray(y) || (x === null) !== (y === null)) { out.push(`${p}: type ${JSON.stringify(x)?.slice(0, 60)} -> ${JSON.stringify(y)?.slice(0, 60)}`); return; }
  if (x && typeof x === 'object') { const ks = new Set([...Object.keys(x), ...Object.keys(y)]); for (const k of ks) { if (!(k in y)) out.push(`${p}.${k}: removed`); else if (!(k in x)) { if (!allowNew) out.push(`${p}.${k}: added`); } else cmp(x[k], y[k], p + '.' + k); } return; }
  if (x !== y) out.push(`${p}: ${JSON.stringify(x).slice(0, 80)} -> ${JSON.stringify(y).slice(0, 80)}`);
})(a, b, '');
console.log(out.length ? out.join('\n') : 'text dumps identical'); process.exit(out.length ? 1 : 0);
