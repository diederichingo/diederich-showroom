// v0.7 content lint: no prices, never the roundhouse client's name, PT present, ids unique. Exit 1 on any problem.
// Usage: node tools/lint-data.mjs
import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SKIP = /^(\.git|node_modules|screens|tools|notes|scratch|assets\/365|assets\/img|assets\/roundhouse\/vendor|vendor)(\/|$)/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const r = path.join(d, f.name); if (SKIP.test(r)) continue; if (f.isDirectory()) walk(r); else if (/\.(js|mjs|json|html|css|md|txt)$/.test(f.name)) files.push(r); } })('');
const problems = [];
const okNoPrice = /no prices?|or prices|sem preços|not a purchase|NO PRICES|no payment/i;
const RULES = [
  { id: 'price-symbol', re: /€|\bEUR\b|US\$|\bUSD\b/ },
  { id: 'price-amount', re: /\d[\d.,]*\s?(euros?|€)\b/i },
  { id: 'price-word', re: /\b(prices?|preços?|preco|custo|tarifa|€\/h)\b/i, unless: okNoPrice },
  { id: 'client-name', re: /\bEls\b|\bElsbeth\b|\bElske\b/ },
  { id: 'old-name-on-walls', re: /Sukarak/i },
];
for (const f of files) {
  const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  lines.forEach((ln, i) => { for (const r of RULES) { if (r.re.test(ln) && !(r.unless && r.unless.test(ln))) problems.push(`${f}:${i + 1} [${r.id}] ${ln.trim().slice(0, 140)}`); } });
}
// structured room data (stage 1+): PT present, ids unique, slot boxes sane
const rdir = path.join(ROOT, 'data/rooms');
if (fs.existsSync(rdir)) {
  const ids = new Set();
  const needPT = (o, where) => { if (o && typeof o === 'object') { if ('en' in o && !('pt' in o && String(o.pt).trim())) problems.push(`${where} [pt-missing] ${JSON.stringify(o).slice(0, 100)}`); for (const [k, v] of Object.entries(o)) needPT(v, where + '.' + k); } };
  for (const f of fs.readdirSync(rdir).filter((f) => f.endsWith('.json'))) {
    let j; try { j = JSON.parse(fs.readFileSync(path.join(rdir, f), 'utf8')); } catch (e) { problems.push(`data/rooms/${f} [json] ${e.message}`); continue; }
    if (!j.id || j.id + '.json' !== f) problems.push(`data/rooms/${f} [id] id must match the file name`);
    if (ids.has(j.id)) problems.push(`data/rooms/${f} [id-dup] ${j.id}`); ids.add(j.id);
    for (const a of j.aliases || []) { if (ids.has(a)) problems.push(`data/rooms/${f} [alias-dup] ${a}`); ids.add(a); }
    if (j.box && !(j.box.length === 4 && j.box[0] < j.box[1] && j.box[2] < j.box[3])) problems.push(`data/rooms/${f} [box] ${j.box}`);
    needPT(j, 'data/rooms/' + f);
  }
}
if (problems.length) { console.log(problems.join('\n')); console.log(`\nlint-data: ${problems.length} problem(s) in ${files.length} files`); process.exit(1); }
console.log(`lint-data: clean (${files.length} files)`);
