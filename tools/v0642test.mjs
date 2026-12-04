// v0.6.4.2: Tom's temporary 23.6 s overview song plays in full; cards wait for 'ended'.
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
check('version is 0.6.4.2 or later', /^0\.6\.(4\.2|5)/.test(ver.version), JSON.stringify(ver));

const files = await ev(async () => {
  const out = {};
  for (const lang of ['en', 'pt']) {
    const url = `assets/voice/tom/${lang}/d365-card-03-overview.mp3?v=0.6.5`;
    const r = await fetch(url);
    out[lang] = { ok: r.ok, status: r.status, len: +(r.headers.get('content-length') || 0) };
  }
  return out;
});
check('tom PT overview 200 and ~283 KB', files.pt.ok && files.pt.status === 200 && files.pt.len > 280000, JSON.stringify(files.pt));
check('tom EN overview 200 and ~283 KB', files.en.ok && files.en.status === 200 && files.en.len > 280000, JSON.stringify(files.en));

await ev(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {} });
await teleport(page, 'days', 400);
// user gesture so playback is allowed
await page.mouse.click(20, 20);
await ev(() => { __showroom.setMuted(false); __showroom.armSpeak(); });

const idx = await ev(() => {
  // open on the overview card (third in ORDER: hero, counter, overview)
  __showroom.S.ui = 'free';
  const opened = __showroom.openCards(2);
  return { opened, ui: __showroom.S.ui };
});
check('cards open on overview', idx.opened, JSON.stringify(idx));
await page.waitForFunction(() => __showroom.cardsState().open && !__showroom.cardsState().busy, null, { timeout: 20000 });
await ev(() => { if (!__showroom.cardsState().auto) __showroom.cards.speakCard(); });

const started = await page.waitForFunction(() => {
  const s = __showroom.speakState();
  return s && s.source === 'file' && s.speaking && s.src && /tom\/en\/d365-card-03-overview/.test(s.src);
}, null, { timeout: 15000 }).then(() => true).catch(() => false);
const st0 = await ev(() => {
  const s = __showroom.speakState();
  const c = __showroom.cardsState();
  return { src: s.src, duration: s.duration, currentTime: s.currentTime, id: s.id, speaking: s.speaking, card: c.id, auto: c.auto };
});
check('Tom EN overview file is the source', started && /tom\/en\/d365-card-03-overview/.test(st0.src || ''), JSON.stringify(st0));

// duration may arrive a beat after play()
const durOk = await page.waitForFunction(() => {
  const d = __showroom.speakState().duration;
  return d != null && d >= 23.2 && d <= 24.0;
}, null, { timeout: 8000 }).then(() => true).catch(() => false);
const st1 = await ev(() => __showroom.speakState());
check('audio duration is the full 23.6 s (not the short interim)', durOk, JSON.stringify({ duration: st1.duration, src: st1.src }));

// well past the old 5.6 s text-length fallback
await page.waitForTimeout(8000);
const mid = await ev(() => {
  const s = __showroom.speakState();
  const c = __showroom.cardsState();
  return { card: c.id, auto: c.auto, speaking: s.speaking, t: s.currentTime, duration: s.duration, ended: s.ended, src: s.src };
});
check('still on overview after 8 s (no 5.6 s auto-advance)', mid.card === 'days_overview' && mid.speaking && mid.t >= 5 && mid.t < 23, JSON.stringify(mid));

const finished = await page.waitForFunction(() => {
  const s = __showroom.speakState();
  const c = __showroom.cardsState();
  if (c.id !== 'days_overview') return true;          // advanced after ended
  if (s.ended) return true;
  if (s.duration && s.currentTime >= s.duration - 0.15) return true;
  return false;
}, null, { timeout: 25000 }).then(() => true).catch(() => false);
const end = await ev(() => {
  const s = __showroom.speakState();
  const c = __showroom.cardsState();
  return { card: c.id, t: s.currentTime, duration: s.duration, ended: s.ended, speaking: s.speaking, src: s.src };
});
check('overview plays through to the end (~23.6 s)', finished && (end.card !== 'days_overview' || end.ended || (end.duration && end.t >= end.duration - 0.2)), JSON.stringify(end));

// if auto was on, the tour should advance only after ended (+ 700 ms)
if (mid.auto) {
  const advanced = await page.waitForFunction(() => __showroom.cardsState().id !== 'days_overview', null, { timeout: 5000 }).then(() => true).catch(() => false);
  const after = await ev(() => __showroom.cardsState().id);
  check('auto-advance happens after ended, not during the song', advanced && after !== 'days_overview', String(after));
}

console.log('\n' + ok.length + ' passed,', bad.length + ' failed');
if (bad.length) { console.log('FAILED:\n' + bad.join('\n')); process.exit(1); }
await b.close();
