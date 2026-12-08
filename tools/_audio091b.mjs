// diagnostic: entry taps unlock? Platform story via board TOUR chip, EN+PT, phone, simulated autoplay policy
import { launch, blockAutoplay } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const lang = process.env.LANGX || 'en';
const entry = process.env.ENTRY || 'tile'; // tile | board | jstart | jfree
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await blockAutoplay(ctx);
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector(`#landing button[data-l="${lang}"]`, { timeout: 90000 });
// NOTE: do NOT tap landing; simulate the first gesture being the entry control, by skipping? Landing must be passed.
// We'll tap landing to choose language (normal), then test entry. Also a mode NO_LANDING_GESTURE isn't possible.
await page.tap(`#landing button[data-l="${lang}"]`);
await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.waitForTimeout(1200);
const snap = async () => page.evaluate(() => { const s = __showroom.speakState(); const a = __showroom.audioEl && __showroom.audioEl(); return { id: s.id, t: +(s.currentTime || 0).toFixed(2), paused: a ? a.paused : null, muted: a ? a.muted : null, vol: a ? +(a.volume).toFixed(2) : null, src: (a && a.currentSrc || '').split('/').pop(), blocked: s.blocked, unlocked: s.unlocked, ui: __showroom.S.ui, preset: __showroom.S.preset, ap: window.__autoplay }; });
console.log('after lang', JSON.stringify(await snap()));
if (entry === 'tile') await page.tap('#jGrid .jChip[data-k="platform"]');
else if (entry === 'board') {
  await page.tap('#brandBoard');
  await page.waitForSelector('#bdList .bdItem[data-k="platform"]', { timeout: 10000 });
  await page.tap('#bdList .bdItem[data-k="platform"]');
} else if (entry === 'jstart') await page.tap('#jStart');
else if (entry === 'jfree') await page.tap('#jFree');
await page.waitForTimeout(3500);
console.log('after entry', entry, JSON.stringify(await snap()));
if (entry === 'tile' || entry === 'board') {
  await page.waitForFunction(() => __showroom.S.preset === 'platform', null, { timeout: 20000 }).catch(() => console.log('not platform'));
  await page.tap('#btnStart').catch((e) => console.log('btnStart tap failed', e.message));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 }).catch(() => {});
  const seen = [];
  for (let i = 0; i < 45; i++) {
    const s = await snap();
    const key = `${s.id}|${s.t}|${s.paused ? 'P' : ''}${s.muted ? 'M' : ''}|v${s.vol}`;
    if (!seen.length || seen[seen.length - 1].split('|')[0] !== String(s.id)) seen.push(key);
    if (s.ui !== 'story' && i > 4) break;
    await page.waitForTimeout(1200);
  }
  console.log('STEPS', seen.join('\n'));
}
await b.close();
