// v0.7.7 text version: node tools/build-text.mjs -> text/index.html (PT) + text/en.html (EN), built from the same data as the 3D Plaza.
// Order follows the guided journey. No prices, noindex. Re-run after any content change (tools/bump.mjs does not do it).
import fs from 'fs';
process.chdir(new URL('..', import.meta.url).pathname);
globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(String(u).split('?')[0], 'utf8')) });
const { ITEMS, ROOMS } = await import('../js/content.js');
const { APP_VERSION, BUILDING_NAME, OWNER, PHONE, EMAIL, SLOGAN } = await import('../js/config.js');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
const T = (v, L) => (v == null ? '' : typeof v === 'string' ? v : v[L] ?? v.en ?? '');
const blocks = (bs) => (bs || []).map((b) => typeof b === 'string' ? `<p>${md(b)}</p>` : b.ul ? `<ul>${b.ul.map((x) => `<li>${md(x)}</li>`).join('')}</ul>` : b.ol ? `<ol>${b.ol.map((x) => `<li>${md(x)}</li>`).join('')}</ol>` : b.h ? `<h4>${md(b.h)}</h4>`
  : b.table ? `<table><thead><tr>${b.table.head.map((c) => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '').join('\n');
const item = (id, L, lvl = 3) => { const it = ITEMS[id]; if (!it) return ''; const secs = (it.sections || []).filter((s) => s.k !== 'contact' && s.k !== 'text');
  return `<section id="${id}"><h${lvl}>${md(T(it.title, L))}</h${lvl}>\n<p class="lead">${md(T(it.short, L))}</p>\n${secs.map((s) => (T(s.h, L) ? `<h4>${md(T(s.h, L))}</h4>\n` : '') + blocks(s.b && (s.b[L] || s.b.en))).join('\n')}</section>`; };
const PARTS = [
  { h: { en: 'Welcome', pt: 'Bem-vindos' }, ids: ['reception', 'info'] },
  { h: { en: 'West wing · the house-process hall', pt: 'Ala oeste · a sala do processo da casa' }, ids: ['hall', 'idea', 'chain2', 'chain3', 'measure', 'chain5', 'chain6', 'chain7', 'chain8', 'chain9', 'built', 'roundhouse', 'animation'] },
  { h: { en: 'Courtyard · nature', pt: 'Pátio · natureza' }, ids: ['nature', 'nursery', 'questions', 'forest', 'fountain', 'abundia'] },
  { h: { en: 'Yard', pt: 'Pátio das máquinas' }, ids: ['work', 'rental'] },
  { h: { en: 'East wing · crafts, websites and 365 Days', pt: 'Ala leste · ofícios, sítios web e 365 Dias' }, ids: ['workshop', 'solar', 'story', 'websites', 'reveal', 'days'] },
  { h: { en: 'Finale', pt: 'Final' }, ids: ['finale'] },
];
const UIT = {
  pt: { title: 'versão em texto', intro: 'A mesma Plaza, sem 3D: todas as salas e textos, pela ordem da visita guiada. Para leitores de ecrã, ligações lentas ou para imprimir.', back: '← Voltar à Plaza em 3D', other: 'English', otherHref: 'en.html', contents: 'Conteúdo', draft: 'Rascunho · os textos em português ainda estão a ser revistos (PT-DRAFT).', photos: 'As fotografias ainda vão chegar.' },
  en: { title: 'text version', intro: 'The same Plaza without 3D: every room and text, in the order of the guided journey. For screen readers, slow connections or printing.', back: '← Back to the 3D Plaza', other: 'Português', otherHref: 'index.html', contents: 'Contents', draft: 'Draft.', photos: 'Photos are still to come.' },
};
const page = (L) => { const u = UIT[L];
  const toc = PARTS.map((p, i) => `<li><a href="#p${i}">${esc(T(p.h, L))}</a></li>`).join('');
  const body = PARTS.map((p, i) => `<h2 id="p${i}">${esc(T(p.h, L))}</h2>\n${p.ids.map((id) => item(id, L)).join('\n')}`).join('\n');
  return `<!doctype html>
<html lang="${L === 'pt' ? 'pt-PT' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(BUILDING_NAME)} · ${esc(u.title)}</title>
<style>body{font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#24201b;background:#f6f1e8;margin:0}main{max-width:44rem;margin:0 auto;padding:1.2rem 1.1rem 4rem}
h1{font-family:Georgia,serif;font-weight:600;margin:.4rem 0 0}h2{font-family:Georgia,serif;border-top:2px solid #c46835;padding-top:.8rem;margin-top:2.6rem}h3{font-family:Georgia,serif;margin:1.8rem 0 .3rem}h4{margin:1rem 0 .2rem;font-size:1rem;color:#7a4a2a}
.lead{font-size:1.05rem}a{color:#a4532a}nav.top{display:flex;justify-content:space-between;gap:1rem;font-size:.95rem}.muted{color:#6d6255;font-size:.9rem}table{border-collapse:collapse;font-size:.92rem}td,th{border:1px solid #d9cdb9;padding:.3rem .5rem;text-align:left}
footer{margin-top:3rem;border-top:1px solid #d9cdb9;padding-top:1rem;font-size:.92rem}</style></head>
<body><main>
<nav class="top"><a href="../">${esc(u.back)}</a><a href="${u.otherHref}" lang="${L === 'pt' ? 'en' : 'pt'}">${esc(u.other)}</a></nav>
<h1>${esc(BUILDING_NAME)}</h1><p class="muted">${esc(OWNER)} · ${esc(T(SLOGAN, L))} · ${esc(u.title)} · v${esc(APP_VERSION)}</p>
<p>${esc(u.intro)}</p>${L === 'pt' ? `<p class="muted">${esc(u.draft)}</p>` : ''}<p class="muted">${esc(u.photos)}</p>
<nav aria-label="${esc(u.contents)}"><h2 style="border:0;margin-top:1rem">${esc(u.contents)}</h2><ol>${toc}</ol></nav>
${body}
<footer>${esc(OWNER)} · <a href="tel:${PHONE.replace(/\s/g, '')}">${esc(PHONE)}</a> · <a href="mailto:${EMAIL}">${esc(EMAIL)}</a><br><a href="../">${esc(u.back)}</a></footer>
</main></body></html>
`; };
fs.mkdirSync('text', { recursive: true });
fs.writeFileSync('text/index.html', page('pt')); fs.writeFileSync('text/en.html', page('en'));
const miss = PARTS.flatMap((p) => p.ids).filter((id) => !ITEMS[id]);
console.log('text/index.html + text/en.html written' + (miss.length ? ' (missing items: ' + miss.join(',') + ')' : ''));
