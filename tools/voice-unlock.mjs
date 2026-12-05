// v0.7.9.3: autoplay needs a user gesture (simulated: headless Chrome ignores the flag, see tools/pw.mjs blockAutoplay).
// Narration is ON by default (opt-out). Asserts: default ON, stored OFF persists, landing tap starts a line,
// Start the process tap starts a line, the 'Tap to hear' pill works, PT and EN, tom/ 404 fallback.
import { launch, bootShowroom, blockAutoplay } from './pw.mjs';

const phone = { viewport: { width: 800, height: 1280 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const fail = [], pass = [];
const check = (name, cond, extra = '') => { (cond ? pass : fail).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };

async function open(storage) {
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  if (storage !== undefined) await ctx.addInitScript((v) => { if (!sessionStorage.getItem('__seeded')) { try { localStorage.setItem('ds-speak', v); sessionStorage.setItem('__seeded', '1'); } catch (e) {} } }, storage);
  const page = await ctx.newPage();
  return { b, ctx, page };
}
async function snapshot(page) {
  return page.evaluate(() => {
    const st = __showroom.speakState(), pill = document.getElementById('tapHear');
    return { ...st, ui: __showroom.S.ui, lang: __showroom.S.lang, pillHidden: !pill || pill.hidden || pill.classList.contains('hidden'), pillText: pill ? pill.textContent : '',
      setSpeak: document.getElementById('setSpeak')?.textContent || '', setPressed: document.getElementById('setSpeak')?.getAttribute('aria-pressed'), ap: window.__autoplay };
  });
}
async function waitUntil(page, pred, ms = 8000) { const t0 = Date.now(); let last = null; while (Date.now() - t0 < ms) { last = await snapshot(page); if (pred(last)) return last; await page.waitForTimeout(120); } return last; }
async function assertPlays(page, label) {
  const a = await waitUntil(page, (s) => s.currentTime > 0.05, 9000);
  check(label + ': currentTime started', a && a.currentTime > 0.05, JSON.stringify({ t: a && a.currentTime, src: a && a.src, blocked: a && a.blocked, muted: a && a.muted, id: a && a.id, ap: a && a.ap }));
  if (!(a && a.currentTime > 0.05)) return a;
  await page.waitForTimeout(500);
  const b = await snapshot(page);
  check(label + ': currentTime advances', b.currentTime > a.currentTime, `t0=${a.currentTime.toFixed(2)} t1=${b.currentTime.toFixed(2)}`);
  return b;
}
async function gotoHall(page) {
  await page.evaluate(() => { __showroom.teleportTo('hall'); });
  await page.waitForFunction(() => __showroom.S.preset === 'hall', null, { timeout: 60000 });
  await page.evaluate(() => { if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  for (let i = 0; i < 40; i++) { const s = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion()); if (s.startsWith('free|') && s.endsWith('|')) break; await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
}

// sanity: the simulated policy really blocks
{
  const { b, page } = await open();
  await page.goto(BASE + 'version.json');
  const r = await page.evaluate(async () => { try { await new Audio().play(); return 'played'; } catch (e) { return e.name; } });
  check('simulated autoplay policy blocks play() before a gesture', r === 'NotAllowedError', r);
  await b.close();
}

// --- 1. EN, nothing stored: ON by default; programmatic story start is blocked -> pill; tap plays ---
{
  const { b, page } = await open();
  const logs = await bootShowroom(page, 'lang=en&nocards');
  check('EN boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  let s = await snapshot(page);
  check('EN default (no storage): Read aloud is ON', s.muted === false, JSON.stringify({ muted: s.muted }));
  check('EN Settings shows "Sound on"', /Sound on/.test(s.setSpeak) && s.setPressed === 'true', s.setSpeak + ' / ' + s.setPressed);
  const t0 = Date.now();
  const urls = await page.evaluate(async () => ({ step: await __showroom.resolveVoiceUrl('rh-step-1-measure', 'en'), tom: await __showroom.resolveVoiceUrl('d365-card-03-overview', 'en') }));
  check('tom 404 on a hall line falls back to the interim file', /assets\/voice\/en\/rh-step-1-measure/.test(urls.step || '') && !/\/tom\//.test(urls.step || ''), urls.step);
  check('existing tom override still wins', /\/tom\/en\/d365-card-03-overview/.test(urls.tom || ''), urls.tom);
  check('tom 404 fallback is quick', Date.now() - t0 < 1500, (Date.now() - t0) + 'ms');
  await gotoHall(page);
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  s = await waitUntil(page, (x) => x.pillHidden === false || x.currentTime > 0.05, 6000);
  check('EN: story line is blocked without a gesture (policy active)', s.currentTime <= 0.05 && s.ap.blocked > 0 && s.ap.allowed === 0, JSON.stringify({ t: s.currentTime, ap: s.ap }));
  s = await waitUntil(page, (x) => x.pillHidden === false, 3000);
  check('EN: "Tap to hear" pill appears', s.pillHidden === false && /Tap to hear/i.test(s.pillText), s.pillText);
  await page.click('#tapHear');
  await assertPlays(page, 'EN pill tap');
  await b.close();
}

// --- 2. stored OFF is respected and persists across reload ---
{
  const { b, page } = await open('0');
  await bootShowroom(page, 'lang=en&nocards');
  let s = await snapshot(page);
  check('stored OFF: starts muted', s.muted === true, JSON.stringify({ muted: s.muted }));
  check('stored OFF: Settings shows "Sound off"', /Sound off/.test(s.setSpeak) && s.setPressed === 'false', s.setSpeak);
  await gotoHall(page);
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  s = await snapshot(page);
  check('stored OFF: nothing plays, no pill', s.currentTime <= 0.05 && s.ap.allowed === 0 && s.pillHidden === true && !/voice\//.test(s.src || ''), JSON.stringify({ t: s.currentTime, ap: s.ap, src: s.src, pill: s.pillHidden }));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
  s = await snapshot(page);
  check('stored OFF persists across reload', s.muted === true, JSON.stringify({ muted: s.muted }));
  // turn it ON from Settings, reload, stays ON
  await page.evaluate(() => document.getElementById('setSpeak').click());
  s = await snapshot(page);
  check('Settings toggle turns Sound on', s.muted === false && /Sound on/.test(s.setSpeak), s.setSpeak);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
  s = await snapshot(page);
  check('Sound on persists across reload', s.muted === false, JSON.stringify({ muted: s.muted }));
  await page.evaluate(() => document.getElementById('setSpeak').click());
  s = await snapshot(page);
  check('Settings toggle turns Sound off again (stored)', s.muted === true && /Sound off/.test(s.setSpeak), s.setSpeak);
  await b.close();
}

// --- 3. landing: first tap on a language button unlocks and starts a line right away (PT and EN) ---
for (const code of ['pt', 'en']) {
  const { b, page } = await open();
  await page.goto(BASE + 'index.html?_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => document.body.classList.contains('landing'), null, { timeout: 90000 });
  let s = await snapshot(page);
  check(`landing ${code}: Read aloud ON by default`, s.muted === false);
  const hint = await page.evaluate(() => document.querySelector('#landing .lhint')?.textContent || '');
  check(`landing ${code}: entry hint present`, /som|sound/i.test(hint), hint);
  await page.touchscreen.tap(400, 300);  // any first tap on the page (not a button) also unlocks
  await page.waitForTimeout(300);
  await page.click(`#landing button[data-l="${code}"]`);
  s = await assertPlays(page, `landing ${code} tap`);
  if (s && s.src) check(`landing ${code}: plays ${code} audio`, new RegExp('/voice/' + code + '/').test(s.src), s.src);
  await b.close();
}

// --- 4. PT, storage ON, Start the process is the gesture ---
{
  const { b, page } = await open('1');
  const logs = await bootShowroom(page, 'lang=pt&nocards');
  check('PT boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  await gotoHall(page);
  await page.waitForFunction(() => { const b = document.getElementById('btnStart'); return b && !b.classList.contains('hidden') && !b.classList.contains('disabled'); }, null, { timeout: 20000 });
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const st = await assertPlays(page, 'PT after Start the process');
  if (st && st.src) check('PT plays a Portuguese file', /\/voice\/pt\//.test(st.src), st.src);
  const url = await page.evaluate(() => __showroom.resolveVoiceUrl('rh-step-1-measure', 'pt'));
  check('PT tom 404 falls back to the interim file', /assets\/voice\/pt\/rh-step-1-measure/.test(url || '') && !/\/tom\//.test(url || ''), url);
  await b.close();
}

console.log(`\n${pass.length} passed, ${fail.length} failed`);
if (fail.length) process.exit(1);
