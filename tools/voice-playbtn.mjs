// v0.7.9.3: the always-visible round ▶ button plays the current caption line with autoplay blocked,
// even when Read aloud is OFF (stored '0'), without switching the global toggle on. ▶ → ❚❚ → ▶ (resume).
import { launch, bootShowroom, blockAutoplay } from './pw.mjs';

const phone = { viewport: { width: 800, height: 1280 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1366, height: 800 } };
const fail = [], pass = [];
const check = (name, cond, extra = '') => { (cond ? pass : fail).push(name); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const snap = (page) => page.evaluate(() => { const s = __showroom.speakState(); const b = document.getElementById('playCap'); const r = b && b.getBoundingClientRect(); const cap = document.getElementById('caption').getBoundingClientRect();
  return { ...s, ap: window.__autoplay, btn: b && { w: r.width, h: r.height, vis: r.width > 0, txt: b.textContent, label: b.getAttribute('aria-label'), state: b.dataset.state, left: r.left, top: r.top, capRight: cap.right, capBottom: cap.bottom, capVisible: cap.width > 0 } }; });
async function waitFor(page, pred, ms = 6000) { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(page); if (pred(s)) return s; await page.waitForTimeout(100); } return s; }

for (const [name, ctxOpts, lang, label] of [['phone', phone, 'en', 'Listen'], ['desktop', desk, 'pt', 'Ouvir']]) {
  const b = await launch();
  const ctx = await b.newContext(ctxOpts);
  await blockAutoplay(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('ds-speak', '0'); } catch (e) {} });
  const page = await ctx.newPage();
  await bootShowroom(page, `lang=${lang}&nocards`);
  await page.evaluate(() => { __showroom.teleportTo('hall'); });
  await page.waitForFunction(() => __showroom.S.preset === 'hall', null, { timeout: 60000 });
  for (let i = 0; i < 40; i++) { const r = await page.evaluate(() => __showroom.S.ui + '|' + __showroom.skipMotion()); if (r.startsWith('free|') && r.endsWith('|')) break; await page.waitForTimeout(80); }
  await page.evaluate(() => __showroom.startStory('hall'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  let s = await waitFor(page, (x) => x.btn && x.btn.capVisible, 20000);
  check(`${name}: Read aloud is OFF (stored), nothing playing`, s.muted === true && s.currentTime <= 0.05, JSON.stringify({ m: s.muted, t: s.currentTime }));
  check(`${name}: round ▶ button visible, ≥40px`, s.btn.vis && s.btn.w >= 40 && s.btn.h >= 40 && s.btn.txt === '▶', JSON.stringify(s.btn));
  check(`${name}: tooltip/aria-label ${label}`, s.btn.label === label, s.btn.label);
  check(`${name}: button sits beside the caption (right of it, top corner)`, s.btn.top < 200 && s.btn.left > s.btn.capRight - 12 && s.btn.left - s.btn.capRight < 24, `top=${s.btn.top} left=${s.btn.left}`);
  // tap ▶ (a real tap: trusted gesture)
  const box = await page.locator('#playCap').boundingBox();
  if (name === 'phone') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  s = await waitFor(page, (x) => x.currentTime > 0.05, 6000);
  check(`${name}: ▶ plays the line with autoplay blocked`, s.currentTime > 0.05 && /voice\//.test(s.src || ''), JSON.stringify({ t: s.currentTime, src: s.src, ap: s.ap }));
  check(`${name}: global Read aloud stays OFF`, s.muted === true);
  check(`${name}: button shows ❚❚ while playing`, s.btn.txt === '❚❚' && s.btn.state === 'playing', s.btn.txt);
  await page.waitForTimeout(400);
  const s2 = await snap(page);
  check(`${name}: time advances`, s2.currentTime > s.currentTime, `${s.currentTime.toFixed(2)}→${s2.currentTime.toFixed(2)}`);
  // tap = pause
  await page.evaluate(() => document.getElementById('playCap').click());
  await page.waitForTimeout(300);
  const p1 = await snap(page); await page.waitForTimeout(500); const p2 = await snap(page);
  check(`${name}: tap pauses (time stops, ▶ back)`, Math.abs(p2.currentTime - p1.currentTime) < 0.02 && p2.btn.txt === '▶' && p2.btn.label !== label, JSON.stringify({ a: p1.currentTime, b: p2.currentTime, txt: p2.btn.txt, label: p2.btn.label }));
  // tap again = resume
  await page.evaluate(() => document.getElementById('playCap').click());
  const r = await waitFor(page, (x) => x.currentTime > p2.currentTime + 0.1, 4000);
  check(`${name}: tap again resumes`, r.currentTime > p2.currentTime + 0.1 && r.btn.txt === '❚❚', JSON.stringify({ t: r.currentTime, txt: r.btn.txt }));
  check(`${name}: global Read aloud still OFF after resume`, r.muted === true);
  await b.close();
}

// hooks (landing/journey) and 365 cards get a button too
{
  const b = await launch();
  const ctx = await b.newContext(phone);
  await blockAutoplay(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('ds-speak', '0'); } catch (e) {} });
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en');
  await page.evaluate(() => __showroom.showJourneyPick());
  await page.waitForTimeout(600);
  const h = await page.evaluate(() => { const e = document.getElementById('playHook'); const r = e.getBoundingClientRect(); return { hidden: e.classList.contains('hidden') || getComputedStyle(e).display === 'none', w: r.width, h: r.height, ls: __showroom.speakState().line, hookLine: __showroom.speakState().hookLine }; });
  check('journey pick: muted visitor still gets a ▶ for the hook line', !h.hidden && h.w >= 40 && h.hookLine, JSON.stringify(h));
  { const bb = await page.locator('#playHook').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  const hs = await waitFor(page, (x) => x.currentTime > 0.05, 5000);
  check('journey pick: ▶ plays the hook line, global stays OFF', hs.currentTime > 0.05 && hs.muted === true, JSON.stringify({ t: hs.currentTime, id: hs.id }));
  await page.evaluate(() => __showroom.stopSpeak && 0);
  await page.evaluate(() => __showroom.openCards(0, true));
  await page.waitForTimeout(1500);
  const c = await page.evaluate(() => { const e = document.querySelector('.dcPlayLine'); const r = e.getBoundingClientRect(); const cap = document.querySelector('.dcCap').getBoundingClientRect(); return { w: r.width, h: r.height, txt: e.textContent, label: e.getAttribute('aria-label'), capTxt: document.querySelector('.dcCap').textContent.slice(0, 40), capW: cap.width, hookVisible: getComputedStyle(document.getElementById('playHook')).display }; });
  check('365 cards: ▶ button ≥40px next to caption, hook button hidden', c.w >= 40 && c.h >= 40 && c.hookVisible === 'none', JSON.stringify(c));
  { const bb = await page.locator('.dcPlayLine').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  const cs = await waitFor(page, (x) => x.currentTime > 0.05, 5000);
  check('365 cards: ▶ plays the card line, global stays OFF', cs.currentTime > 0.05 && cs.muted === true, JSON.stringify({ t: cs.currentTime, src: cs.src }));
  await b.close();
}

console.log(`\n${pass.length} passed, ${fail.length} failed`);
if (fail.length) process.exit(1);
