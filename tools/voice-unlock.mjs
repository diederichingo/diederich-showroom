// v0.7.9.2: Chromium mobile + autoplay requires a user gesture.
// Asserts that hall narration actually plays (currentTime advances) in PT and EN,
// including when Read aloud was left ON in localStorage.
import { launch, bootShowroom } from './pw.mjs';

const phone = {
  viewport: { width: 800, height: 1280 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};

const fail = [];
const pass = [];
const check = (name, cond, extra = '') => {
  (cond ? pass : fail).push(name + (extra ? ' ' + extra : ''));
  console.log(cond ? 'PASS' : 'FAIL', name, extra);
};

async function boot(lang, storageOn) {
  const b = await launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const ctx = await b.newContext(phone);
  if (storageOn) {
    await ctx.addInitScript(() => { try { localStorage.setItem('ds-speak', '1'); } catch (e) {} });
  }
  const page = await ctx.newPage();
  const logs = await bootShowroom(page, `lang=${lang}&nocards`);
  return { b, page, logs };
}

async function gotoHall(page) {
  await page.evaluate(() => { __showroom.setMuted(false); __showroom.teleportTo('hall'); });
  await page.waitForFunction(() => __showroom.S.preset === 'hall', null, { timeout: 60000 });
  await page.evaluate(() => { if (__showroom.S.ui === 'story') __showroom.endStory(true); });
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => { const r = __showroom.skipMotion(); return __showroom.S.ui + '|' + r; });
    if (s.startsWith('free|') && s.endsWith('|')) break;
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(400);
}

async function startStoryNoGesture(page) {
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
}

async function snapshot(page) {
  return page.evaluate(() => {
    const st = __showroom.speakState();
    const pill = document.getElementById('tapHear');
    return {
      ...st,
      ui: __showroom.S.ui,
      lang: __showroom.S.lang,
      pillHidden: !pill || pill.hidden || pill.classList.contains('hidden'),
      pillText: pill ? pill.textContent : '',
      btnOn: document.getElementById('sSpeak')?.classList.contains('on') || false,
    };
  });
}

async function waitUntil(page, pred, ms = 8000) {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < ms) {
    last = await snapshot(page);
    if (pred(last)) return last;
    await page.waitForTimeout(120);
  }
  return last;
}

async function assertPlays(page, label) {
  const a = await waitUntil(page, (s) => s.currentTime > 0.05, 9000);
  check(label + ': currentTime started', a && a.currentTime > 0.05, JSON.stringify({ t: a && a.currentTime, src: a && a.src, blocked: a && a.blocked, muted: a && a.muted, id: a && a.id }));
  if (!(a && a.currentTime > 0.05)) return a;
  await page.waitForTimeout(500);
  const b = await snapshot(page);
  check(label + ': currentTime advances', b.currentTime > a.currentTime, `t0=${a.currentTime.toFixed(2)} t1=${b.currentTime.toFixed(2)} src=${b.src || ''}`);
  return b;
}

// --- EN, Read aloud restored ON from storage ---
{
  const { b, page, logs } = await boot('en', true);
  check('EN boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  const pref = await snapshot(page);
  check('EN storage restores Read aloud ON', pref.muted === false && pref.btnOn === true, JSON.stringify({ muted: pref.muted, btnOn: pref.btnOn }));

  const t0 = Date.now();
  const urls = await page.evaluate(async () => ({
    step: await __showroom.resolveVoiceUrl('rh-step-1-measure', 'en'),
    tom: await __showroom.resolveVoiceUrl('d365-card-03-overview', 'en'),
  }));
  const dt = Date.now() - t0;
  check('tom 404 on a hall line falls back to the interim file', typeof urls.step === 'string' && /assets\/voice\/en\/rh-step-1-measure/.test(urls.step) && !/\/tom\//.test(urls.step), urls.step);
  check('existing tom override still wins', typeof urls.tom === 'string' && /\/tom\/en\/d365-card-03-overview/.test(urls.tom), urls.tom);
  check('tom 404 fallback is quick', dt < 1500, dt + 'ms');

  await gotoHall(page);
  await startStoryNoGesture(page);
  let ev = await waitUntil(page, (s) => s.blocked || s.currentTime > 0.05 || s.pillHidden === false, 6000);
  // Chromium often allows autoplay on localhost even with --autoplay-policy=user-gesture-required.
  // If the engine did block, the pill must appear and a tap must start playback.
  if (ev && ev.currentTime <= 0.05) {
    ev = await waitUntil(page, (s) => s.pillHidden === false || s.currentTime > 0.05, 4000);
    check('EN pill appears when play is blocked', ev.pillHidden === false || ev.currentTime > 0.05, JSON.stringify(ev));
    if (ev.pillHidden === false) {
      check('EN pill uses the English label', /Tap to hear/i.test(ev.pillText), ev.pillText);
      await page.click('#tapHear');
    } else if (ev.currentTime <= 0.05) {
      await page.locator('canvas').first().click({ position: { x: 200, y: 400 } });
    }
  } else {
    check('EN storage-ON story can play (localhost may allow autoplay)', !!(ev && ev.currentTime > 0.05), JSON.stringify({ t: ev && ev.currentTime, blocked: ev && ev.blocked, src: ev && ev.src }));
  }
  await assertPlays(page, 'EN with Read aloud restored ON');
  await b.close();
}

// --- PT, storage ON, Start the process is the gesture ---
{
  const { b, page, logs } = await boot('pt', true);
  check('PT boot without page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
  await gotoHall(page);
  await page.waitForFunction(() => {
    const b = document.getElementById('btnStart');
    return b && !b.classList.contains('hidden') && !b.classList.contains('disabled');
  }, null, { timeout: 20000 });
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const st = await assertPlays(page, 'PT after Start the process');
  if (st && st.src) check('PT plays a Portuguese file', /\/voice\/pt\//.test(st.src), st.src);
  const urls = await page.evaluate(() => __showroom.resolveVoiceUrl('rh-step-1-measure', 'pt'));
  check('PT tom 404 falls back to the interim file', typeof urls === 'string' && /assets\/voice\/pt\/rh-step-1-measure/.test(urls) && !/\/tom\//.test(urls), urls);
  await b.close();
}

console.log(`\n${pass.length} passed, ${fail.length} failed`);
if (fail.length) process.exit(1);
