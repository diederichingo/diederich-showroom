// v0.8.3: the ▶ / "Tap to hear" control is recovery only. When Sound is off, nothing plays and
// no button is shown. When play() is rejected with Sound on, the pill appears and a tap resumes.
import { launch, bootShowroom, blockAutoplay } from './pw.mjs';

const phone = { viewport: { width: 800, height: 1280 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1366, height: 800 } };
const fail = [], pass = [];
const check = (name, cond, extra = '') => { (cond ? pass : fail).push(name); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const snap = (page) => page.evaluate(() => {
  const s = __showroom.speakState();
  const pill = document.getElementById('tapHear');
  const cap = document.getElementById('playCap');
  const capR = cap && cap.getBoundingClientRect();
  const hook = document.getElementById('playHook');
  const hookR = hook && hook.getBoundingClientRect();
  const dc = document.querySelector('.dcPlayLine');
  const dcR = dc && dc.getBoundingClientRect();
  return { ...s, ap: window.__autoplay,
    pillHidden: !pill || pill.hidden || pill.classList.contains('hidden'),
    playCapVisible: !!(cap && !cap.hidden && !cap.classList.contains('hidden') && capR && capR.width > 0),
    playHookVisible: !!(hook && !hook.hidden && !hook.classList.contains('hidden') && hookR && hookR.width > 0 && getComputedStyle(hook).display !== 'none'),
    dcVisible: !!(dc && !dc.hidden && !dc.classList.contains('hidden') && dcR && dcR.width > 0) };
});
async function waitFor(page, pred, ms = 6000) { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(page); if (pred(s)) return s; await page.waitForTimeout(100); } return s; }

for (const [name, ctxOpts, lang] of [['phone', phone, 'en'], ['desktop', desk, 'pt']]) {
  const b = await launch();
  const ctx = await b.newContext(ctxOpts);
  await blockAutoplay(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('ds-speak', '0'); localStorage.setItem('ds-speak-v', '2'); } catch (e) {} });
  const page = await ctx.newPage();
  await bootShowroom(page, `lang=${lang}&nocards`);
  await page.evaluate(() => { __showroom.teleportTo('hall'); });
  await page.waitForFunction(() => __showroom.S.preset === 'hall', null, { timeout: 60000 });
  for (let i = 0; i < 40; i++) { const r = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion()); if (r.startsWith('free|') && r.endsWith('|')) break; await page.waitForTimeout(80); }
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const s = await snap(page);
  check(`${name}: Sound off (stored) — nothing plays`, s.muted === true && s.currentTime <= 0.05, JSON.stringify({ m: s.muted, t: s.currentTime }));
  check(`${name}: Sound off — no ▶ and no "Tap to hear" pill`, s.pillHidden === true && !s.playCapVisible && !s.playHookVisible, JSON.stringify({ pill: s.pillHidden, cap: s.playCapVisible, hook: s.playHookVisible }));
  await b.close();
}

// Sound on + rejected play() => recovery pill (not an always-on ▶)
{
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en&nocards');
  await page.evaluate(() => { __showroom.teleportTo('hall'); });
  await page.waitForFunction(() => __showroom.S.preset === 'hall', null, { timeout: 60000 });
  for (let i = 0; i < 40; i++) { const r = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion()); if (r.startsWith('free|') && r.endsWith('|')) break; await page.waitForTimeout(80); }
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const blocked = await waitFor(page, (s) => s.blocked === true || s.pillHidden === false, 6000);
  check('programmatic story start is blocked without a gesture', blocked.blocked === true && blocked.currentTime <= 0.05, JSON.stringify({ t: blocked.currentTime, blocked: blocked.blocked, ap: blocked.ap }));
  check('recovery pill is shown when play is blocked', blocked.pillHidden === false, JSON.stringify({ pill: blocked.pillHidden, blocked: blocked.blocked }));
  const txt = await page.evaluate(() => document.getElementById('tapHear')?.textContent || '');
  check('pill text is Tap to hear', /Tap to hear/i.test(txt), txt);
  await page.click('#tapHear');
  const played = await waitFor(page, (s) => s.currentTime > 0.05, 8000);
  check('pill tap starts the line', played.currentTime > 0.05 && /voice\//.test(played.src || ''), JSON.stringify({ t: played.currentTime, src: played.src }));
  check('pill hides once audio is rolling', played.pillHidden === true && !played.playCapVisible, JSON.stringify({ pill: played.pillHidden, cap: played.playCapVisible }));
  await b.close();
}

// muted journey / 365 cards: no always-visible ▶
{
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('ds-speak', '0'); localStorage.setItem('ds-speak-v', '2'); } catch (e) {} });
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en');
  await page.evaluate(() => __showroom.showJourneyPick());
  await page.waitForTimeout(800);
  const h = await snap(page);
  check('journey pick with Sound off: no hook ▶ and no pill', h.muted === true && h.pillHidden === true && !h.playHookVisible, JSON.stringify({ pill: h.pillHidden, hook: h.playHookVisible, muted: h.muted }));
  await page.evaluate(() => __showroom.openCards(0, true));
  await page.waitForTimeout(1200);
  const c = await snap(page);
  check('365 cards with Sound off: no ▶ next to the caption, no pill', c.muted === true && c.pillHidden === true && !c.dcVisible && !c.playHookVisible, JSON.stringify({ pill: c.pillHidden, dc: c.dcVisible, hook: c.playHookVisible }));
  await b.close();
}

console.log(`\n${pass.length} passed, ${fail.length} failed`);
if (fail.length) process.exit(1);
