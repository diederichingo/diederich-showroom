// v0.6.6: faster carpet cruise + final follow-the-journey card
import { launch, bootShowroom, teleport } from './pw.mjs';
const QS = process.env.QS || 'lang=en&quality=fast&nocards';
const VP = process.env.PHONE
  ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
  : { viewport: { width: 1280, height: 720 } };
const b = await launch(); const ctx = await b.newContext(VP); const page = await ctx.newPage();
const ok = [], bad = [];
const check = (name, cond, extra = '') => { (cond ? ok : bad).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const ev = (f, a) => page.evaluate(f, a);

const logs = await bootShowroom(page, QS);
check('boot has no page errors', !logs.some((l) => /PAGEERR/i.test(l)), logs.slice(0, 4).join(' | '));

const ver = await ev(async () => (await fetch('version.json?_=' + Date.now())).json());
check('version.json is 0.6.6', ver.version === '0.6.6', JSON.stringify(ver));
check('APP_VERSION cache-bust is 0.6.6', await ev(() => !!document.querySelector('script[src*="main.js?v=0.6.6"]')));

const cruise = await ev(() => ({ c: __showroom.CARPET_CRUISE, mid: __showroom.carpetSpeed(20, 80) }));
check('carpet cruise is ~18% faster than 2.35 m/s', Math.abs(cruise.c - 2.35 * 1.18) < 1e-6 && Math.abs(cruise.mid - cruise.c) < 1e-6, JSON.stringify(cruise));
check('ease-in still starts slower than cruise', await ev(() => __showroom.carpetSpeed(0.2, 80) < __showroom.CARPET_CRUISE * 0.5));

await ev(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {} });
await teleport(page, 'days', 400);
await ev(() => { __showroom.S.ui = 'free'; __showroom.openCards(0); });
await page.waitForFunction(() => __showroom.cardsState().open && !__showroom.cardsState().busy, null, { timeout: 20000 });

const tour = await ev(() => {
  const st = __showroom.cardsState();
  const ids = __showroom.cards.state ? null : null;
  const list = Array.from(document.querySelectorAll('#daysCards .dcCard')).map((el) => el.dataset.id);
  return { n: st.n, last: list[list.length - 1], site: list.includes('days_site'), followAt: list.lastIndexOf('days_follow'), siteAt: list.lastIndexOf('days_site'), list };
});
check('existing site card is still in the tour', tour.site, JSON.stringify(tour));
check('follow card is last', tour.last === 'days_follow' && tour.followAt === tour.n - 1 && tour.followAt > tour.siteAt, JSON.stringify(tour));

await ev(() => __showroom.openCards && __showroom.cards.go(__showroom.cardsState().n - 1, false));
await page.waitForTimeout(400);
const card = await ev(() => {
  const el = document.querySelector('#daysCards .dcCard.follow, #daysCards .dcCard[data-id="days_follow"]');
  if (!el) return { missing: true };
  const links = Array.from(el.querySelectorAll('a.dcLink')).map((a) => ({
    id: a.dataset.follow, href: a.href, target: a.target, rel: a.rel, text: a.textContent.trim(),
  }));
  const title = (el.querySelector('h3, .dcFollowHead span, .dcHead span') || {}).textContent;
  return { title, links, className: el.className };
});
check('follow card title', /Follow the journey|Siga a jornada/.test(card.title || ''), JSON.stringify(card.title));
const want = {
  facebook: 'https://www.facebook.com/echoofcoherence',
  instagram: 'https://www.instagram.com/echoofcoherence',
  youtube: 'https://youtube.com/@echoofcoherence',
  website: 'https://echoofcoherence.world/365-days',
};
const hrefs = Object.fromEntries((card.links || []).map((L) => [L.id, L.href.replace(/\/$/, '')]));
// youtube.com/@ may be serialized with www by the browser
const ytOk = /youtube\.com\/@echoofcoherence/.test(hrefs.youtube || '');
check('four verified links', card.links && card.links.length === 4 && hrefs.facebook === want.facebook && hrefs.instagram === want.instagram && ytOk && hrefs.website === want.website, JSON.stringify(hrefs));
check('links open in a new tab with noopener', (card.links || []).every((L) => L.target === '_blank' && /\bnoopener\b/.test(L.rel)), JSON.stringify(card.links));

const man = await ev(async () => {
  const r = await fetch('assets/voice/manifest.json?v=0.6.6');
  const j = await r.json();
  const L = j.lines.find((x) => x.id === 'd365-card-20-follow');
  return { ok: r.ok, n: j.lines.length, ver: j.version, L };
});
check('manifest 0.6.6 includes d365-card-20-follow', man.ok && man.ver === '0.6.6' && man.n >= 113 && man.L && man.L.en && man.L.pt, JSON.stringify({ n: man.n, ver: man.ver, en: man.L && man.L.en }));
const mp3 = await ev(async () => {
  const out = {};
  for (const lang of ['en', 'pt']) {
    const r = await fetch(`assets/voice/${lang}/d365-card-20-follow.mp3?v=0.6.6`);
    out[lang] = { ok: r.ok, len: +(r.headers.get('content-length') || 0) };
  }
  return out;
});
check('interim follow MP3s served', mp3.en.ok && mp3.pt.ok && mp3.en.len > 1000 && mp3.pt.len > 1000, JSON.stringify(mp3));
const dirty = await ev(async () => {
  const r = await fetch('assets/voice/manifest.json?v=0.6.6');
  const j = await r.json();
  const re = /[\$\{\}<>]|`|\.c\b|\bpx\b|(?:class|style)\s*=|https?:\/\/|\$\{/;
  return j.lines.filter((L) => re.test(L.en) || re.test(L.pt)).map((L) => L.id);
});
check('manifest spoken text is still clean', dirty.length === 0, JSON.stringify(dirty));

console.log('\n' + ok.length + ' passed,', bad.length + ' failed');
if (bad.length) { console.log('FAILED:\n' + bad.join('\n')); process.exit(1); }
await b.close();
