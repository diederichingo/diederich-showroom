// diagnostic: Platform story audio on phone, via start tile, with simulated autoplay policy
import { launch, blockAutoplay } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const lang = process.env.LANGX || 'en';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await blockAutoplay(ctx);
const page = await ctx.newPage();
const media = [];
page.on('response', (r) => { const u = r.url(); if (/voice\//.test(u)) media.push(r.status() + ' ' + u.replace(BASE, '')); });
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForSelector(`#landing button[data-l="${lang}"]`, { timeout: 90000 });
await page.tap(`#landing button[data-l="${lang}"]`);
await page.waitForFunction(() => document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.waitForTimeout(1500);
const snap = async () => page.evaluate(() => { const s = __showroom.speakState(); const a = __showroom.audioEl && __showroom.audioEl(); return { id: s.id, t: +(s.currentTime || 0).toFixed(2), paused: a ? a.paused : null, muted: a ? a.muted : null, vol: a ? a.volume : null, src: (a && a.currentSrc || '').replace(location.origin + '/', ''), blocked: s.blocked, unlocked: s.unlocked, ui: __showroom.S.ui, story: __showroom.SP && __showroom.SP.cur, T: __showroom.SP && +(__showroom.SP.T || 0).toFixed(1), ap: window.__autoplay, standalone: matchMedia('(display-mode: standalone)').matches }; });
console.log('after lang', JSON.stringify(await snap()));
await page.tap('#jGrid .jChip[data-k="platform"]');
await page.waitForFunction(() => __showroom.S.preset === 'platform', null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(3000);
console.log('in platform', JSON.stringify(await snap()));
const btn = await page.evaluate(() => { const b = document.getElementById('btnStart'); return { id: b.dataset.id, hidden: b.classList.contains('hidden'), t: b.textContent }; });
console.log('btnStart', JSON.stringify(btn));
await page.tap('#btnStart');
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 }).catch(() => {});
const seen = new Map();
for (let i = 0; i < 60; i++) {
  const s = await snap();
  const k = s.id || '-';
  if (!seen.has(k)) seen.set(k, []);
  seen.get(k).push(s.t + (s.paused ? 'p' : '') + (s.muted ? 'm' : ''));
  if (i % 5 === 0) console.log(i, JSON.stringify(s));
  if (s.ui !== 'story' && i > 5) break;
  await page.waitForTimeout(1500);
}
for (const [k, v] of seen) console.log('LINE', k, v.join(' '));
console.log('MEDIA', [...new Set(media)].join('\n'));
await b.close();
