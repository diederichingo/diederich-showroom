// v0.7 stage-0 regression suite: presets (+draw calls), journey, 365 cards, voice, roundhouse, basket, PT/EN, journey pick.
// Usage: [BASE=url] [PHONE=1] [TAG=v070] [SHOTS=screens/v070] [BASELINE=tools/baseline/regress-v070-phone.json] node tools/regress.mjs
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const phone = !!process.env.PHONE, vpn = phone ? 'phone' : 'desktop', TAG = process.env.TAG || 'dev';
const VP = phone ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } };
const b = await launch(); const ctx = await b.newContext(VP);
await ctx.addInitScript(() => {
  const st = { calls: 0 }; window.__perf = st;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype;
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[fn]; if (o) P[fn] = function (...a) { st.calls++; return o.apply(this, a); }; }
  }
});
const page = await ctx.newPage();
const ok = [], bad = [];
const check = (name, cond, extra = '') => { (cond ? ok : bad).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const ev = (f, a) => page.evaluate(f, a);
const shots = process.env.SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${TAG}_${vpn}_${n}.png`, timeout: 60000, animations: 'disabled' }); };
const calls = (ms = 1500) => ev((ms) => new Promise((ok) => { const p = window.__perf; let f = 0; const c0 = p.calls, s = performance.now(); const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else ok(Math.round((p.calls - c0) / f)); }; requestAnimationFrame(step); }), ms);
const settle = async () => { for (let i = 0; i < 60; i++) { const s = await ev(() => { const r = __showroom.skipMotion(); return __showroom.S.ui + '|' + r; }); if (s.startsWith('free|') || s.startsWith('zoom|') || s.startsWith('story|')) { if (s.endsWith('|')) return s; } await page.waitForTimeout(120); } return 'timeout'; };

const logs = await bootShowroom(page, process.env.QS || 'lang=en&nocards');
check('boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
const ver = await ev(async () => (await fetch('version.json?_=' + Date.now())).json());
console.log('version', ver.version);
check('robots noindex,nofollow', await ev(() => (document.querySelector('meta[name=robots]') || {}).content === 'noindex,nofollow'));
await page.waitForTimeout(1500);

// presets + draw calls
const res = { tag: TAG, vp: vpn, version: ver.version, tier: await ev(() => __showroom.tier()), calls: {}, journey: [] };
const presets = await ev(() => Object.keys(__showroom.PRESETS).filter((k) => __showroom.PRESETS[k]));
res.presets = presets;
for (const k of presets) {
  await ev((k) => __showroom.teleportTo(k), k);
  await page.waitForFunction((k) => __showroom.S.preset === k && __showroom.S.ui === 'free', k, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(600);
  const st = await ev(() => ({ p: __showroom.S.preset, x: __showroom.camera.position.x, z: __showroom.camera.position.z }));
  check('preset ' + k, st.p === k, JSON.stringify(st));
  res.calls[k] = await calls(); await shot('preset_' + k);
}
console.log('draw calls', JSON.stringify(res.calls));
if (process.env.ONLY_PRESETS) { const B = process.env.BASELINE && JSON.parse(fs.readFileSync(process.env.BASELINE, 'utf8')); if (B) for (const k of Object.keys(res.calls)) console.log(k, res.calls[k], 'base', B.calls[k]); await b.close(); process.exit(0); }

// journey start -> finish
await ev(() => __showroom.teleportTo('reception'));
await page.waitForTimeout(800);
await ev(() => { __showroom.closeInfoUi && __showroom.closeInfoUi(); __showroom.exitZoom && __showroom.exitZoom(); });
await page.waitForTimeout(300);
await ev(() => __showroom.startJourney()); await settle();
await ev(() => { if (__showroom.S.ui === 'zoom') __showroom.exitZoom(); }); await page.waitForTimeout(500);
for (let i = 0; i < 24; i++) {
  const nk = await ev(() => document.getElementById('jNext').dataset.k || '');
  if (!nk) break;
  await ev(() => { if (__showroom.S.ui === 'zoom') __showroom.exitZoom(); if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 20000 }).catch(() => {});
  await ev(() => __showroom.journeyNext()); await settle();
  await page.waitForTimeout(250);
  const z = await ev(() => { const c = __showroom.camera.position; const q = __showroom.W.zones.find((q) => c.x >= q.x0 && c.x <= q.x1 && c.z >= q.z0 && c.z <= q.z1); return q ? q.id : '(none)'; });
  const sto = nk === 'hall' ? await ev(() => ({ ui: __showroom.S.ui, cur: __showroom.SP && __showroom.SP.cur })) : null; if (sto) check('hall arrival plays the roundhouse story', sto.ui === 'story' && sto.cur === 'hall', JSON.stringify(sto));
  const fin = nk === 'finale' ? await ev(() => ({ ui: __showroom.S.ui, item: __showroom.S.item })) : null;
  res.journey.push({ want: nk, at: nk === 'finale' && z === 'reception' ? 'finale' : z, ...(fin ? { fin } : {}) });
}
console.log('journey', res.journey.map((j) => j.want + (j.want === j.at ? '' : '!' + j.at)).join(' > '));
{ const f = res.journey.find((j) => j.want === 'finale'); if (f) check('journey ends at the finale card', f.at === 'finale' && f.fin && f.fin.item === 'finale', JSON.stringify(f)); }
check('journey reached every stop', res.journey.length > 3 && res.journey.every((j) => j.want === j.at || j.at === '(none)'), JSON.stringify(res.journey));
await ev(() => __showroom.endJourney());

// 365 cards: open, swipe, deep, site tab
await ev(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {}
  if (__showroom.S.ui === 'zoom') __showroom.exitZoom();
  if (__showroom.S.ui === 'story') __showroom.endStory(true);
  if (__showroom.cancelEnter) __showroom.cancelEnter();
  if (__showroom.closeRoundhouse) __showroom.closeRoundhouse();
});
await page.waitForTimeout(500);
await ev(() => __showroom.teleportTo('days'));
await page.waitForFunction(() => __showroom.S.preset === 'days' && __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(async () => {
  const st = await ev(() => ({ ui: __showroom.S.ui, preset: __showroom.S.preset, item: __showroom.S.item, rh: document.body.classList.contains('rhOpen') }));
  console.log('days teleport state', JSON.stringify(st));
});
await ev(() => __showroom.openCards(0));
await page.waitForFunction(() => __showroom.cardsState().open && !__showroom.cardsState().busy, null, { timeout: 20000 });
const c0 = await ev(() => __showroom.cardsState());
await ev(() => __showroom.cardsGo(1)); await page.waitForTimeout(700);
const c1 = await ev(() => __showroom.cardsState());
check('365 cards open and swipe', c0.open && c1.cur === c0.cur + 1 && c0.n >= 20, JSON.stringify({ n: c0.n, a: c0.cur, b: c1.cur }));
const follow = await ev(() => { const l = Array.from(document.querySelectorAll('#daysCards .dcCard')).map((e) => e.dataset.id); return l[l.length - 1]; });
check('follow card is last', follow === 'days_follow', follow);
await shot('cards');
await ev(() => __showroom.cardsOpenDeep()); await page.waitForTimeout(700);
check('card deep opens panel', await ev(() => __showroom.S.ui === 'panel' || !!__showroom.S.panel));
await ev(() => { __showroom.closePanel(); }); await page.waitForTimeout(300);
await ev(() => { if (__showroom.cardsState().open) __showroom.closeCards(); }); await page.waitForTimeout(400);
await ev(() => __showroom.openDaysSite('days_site')); await page.waitForTimeout(800);
const site = await ev(() => { const el = document.getElementById('daysSite'); return !!el && !el.classList.contains('hidden'); });
check('in-plaza site opens', site);
if (site) { await ev(() => __showroom.daysSiteTab && __showroom.daysSiteTab('journey')); await page.waitForTimeout(300); await shot('site'); }
await ev(() => __showroom.closeDaysSite()); await page.waitForTimeout(300);

// voice toggle
const v0 = await ev(() => __showroom.speakState());
await ev(() => __showroom.toggleSpeak()); const v1 = await ev(() => __showroom.speakState());
await ev(() => __showroom.toggleSpeak()); const v2 = await ev(() => __showroom.speakState());
check('voice is ON by default and toggles', v0.muted === false && v1.muted === true && v2.muted === false, JSON.stringify([v0.muted, v1.muted, v2.muted]));

// roundhouse
await ev(() => __showroom.openRoundhouse()); await page.waitForTimeout(1500);
const rh = await ev(() => { const el = document.querySelector('#rhWrap, #roundhouse, .rhWrap, iframe[src*="roundhouse"]'); return !!el && getComputedStyle(el).display !== 'none'; });
check('roundhouse viewer opens', rh); await shot('roundhouse');
await ev(() => __showroom.closeRoundhouse()); await page.waitForTimeout(400);

// basket persists across reload
await ev(() => { __showroom.clearBasket(); __showroom.addToBasket(Object.keys(__showroom.W.items).find((k) => /^plant|^p_|nursery_/.test(k)) || 'plant_0'); });
const nb = await ev(() => __showroom.bCount());
// PT/EN
await ev(() => { __showroom.S.lang = 'pt'; __showroom.applyLang(); });
const pt = await ev(() => document.getElementById('jStart').textContent);
await ev(() => { __showroom.S.lang = 'en'; __showroom.applyLang(); });
const en = await ev(() => document.getElementById('jStart').textContent);
check('PT/EN switch', /Começar/.test(pt) && /Start/.test(en), pt + ' / ' + en);
// journey pick box ("question box")
await ev(() => __showroom.showJourneyPick()); await page.waitForTimeout(500);
const jp = await ev(() => { const el = document.getElementById('journeyPick'); const r = el.getBoundingClientRect(); return { vis: !el.classList.contains('hidden') && el.classList.contains('show') && r.width > 50, q: el.querySelector('.jq').textContent }; });
check('journey pick question box shows', jp.vis, JSON.stringify(jp)); await shot('journeypick');
await ev(() => document.getElementById('jFree').click());

await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
const nb2 = await ev(() => __showroom.bCount());
check('basket persists across reload', nb > 0 && nb2 === nb, nb + ' -> ' + nb2);
await ev(() => __showroom.clearBasket());

// text dump (for identical-text diffs between stages)
const dump = await ev(async (v) => {
  const C = await import('./js/content.js?v=' + v); const VD = await import('./js/voice-data.js?v=' + v).catch(() => ({}));
  return { UI: C.UI, ROOMS: C.ROOMS, ROOM_TAG: C.ROOM_TAG, ROOM_LINE: C.ROOM_LINE, ITEMS: C.ITEMS, HOOK_LINES: VD.HOOK_LINES || null };
}, ver.version);
fs.writeFileSync(`tools/baseline/text-${TAG}.json`, JSON.stringify(dump, null, 1));
res.ok = ok.length; res.bad = bad;
fs.writeFileSync(`tools/baseline/regress-${TAG}-${vpn}.json`, JSON.stringify(res, null, 1));
if (process.env.BASELINE && fs.existsSync(process.env.BASELINE)) {
  const B = JSON.parse(fs.readFileSync(process.env.BASELINE, 'utf8'));
  // budget: no view may exceed the v0.7.0 worst view (the real phone risk); +5 % per view is reported as a warning
  const worst = Math.max(...Object.values(B.calls)); res.warn = [];
  for (const k of Object.keys(res.calls)) { const v = res.calls[k]; check(`draw calls ${k} under the baseline worst view`, v <= worst, `${v} (worst ${worst})`); if (B.calls[k] != null && v > Math.ceil(B.calls[k] * 1.05) + 2) { res.warn.push(`${k} ${B.calls[k]}->${v}`); console.log('WARN draw calls', k, B.calls[k], '->', v); } }
}
console.log('\n' + ok.length + ' passed,', bad.length + ' failed');
if (bad.length) console.log('FAILED:\n' + bad.join('\n'));
await b.close(); process.exit(bad.length ? 1 : 0);
