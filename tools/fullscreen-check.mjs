// v0.8.4 AP-14: landing tap enters full screen; ⛶ button only when not full screen; hidden when unsupported; PWA files present.
import { launch } from './pw.mjs';
import fs from 'fs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SH = process.env.SHOTS || 'screens/v084'; fs.mkdirSync(SH, { recursive: true });
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n, d); };
const b = await launch();
{
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(BASE + 'index.html?_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector('#landing button[data-l="en"]', { timeout: 90000 });
  const man = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const r = await fetch(l.href); const j = await r.json(); return { name: j.name, display: j.display, icons: j.icons.map((i) => i.sizes + ':' + (i.purpose || '')), start: j.start_url, robots: document.querySelector('meta[name=robots]').content, apple: !!document.querySelector('meta[name=apple-mobile-web-app-capable]'), ati: !!document.querySelector('link[rel=apple-touch-icon]') }; });
  check('manifest: name, standalone display (v0.9.2: full screen comes from the landing tap, so the system bars can be kept), 192/512/maskable icons, start ./', man.name === 'Aperto Plaza' && man.display === 'standalone' && man.icons.includes('192x192:any') && man.icons.includes('512x512:maskable') && man.start === './', JSON.stringify(man));
  check('noindex kept, apple metas present', /noindex/.test(man.robots) && man.apple && man.ati);
  await page.tap('#landing button[data-l="en"]');
  await page.waitForTimeout(800);
  const s1 = await page.evaluate(() => ({ full: !!document.fullscreenElement, btn: !document.getElementById('btnFull').hidden }));
  check('landing EN tap enters full screen', s1.full, JSON.stringify(s1));
  check('⛶ button hidden while in full screen', !s1.btn, JSON.stringify(s1));
  const sw = await page.evaluate(async () => { for (let i = 0; i < 30; i++) { const r = await navigator.serviceWorker.getRegistration(); if (r) return true; await new Promise((x) => setTimeout(x, 200)); } return false; });
  check('service worker registered', sw);
  await page.evaluate(() => document.exitFullscreen());
  await page.waitForFunction(() => __showroom && __showroom.S.ui === 'free', null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(600);
  if (await page.isVisible('#jFree')) await page.tap('#jFree');
  await page.waitForTimeout(600);
  const s2 = await page.evaluate(() => ({ full: !!document.fullscreenElement, btn: !document.getElementById('btnFull').hidden, txt: document.getElementById('btnFull').textContent }));
  check('⛶ button visible again after leaving full screen', !s2.full && s2.btn, JSON.stringify(s2));
  await page.screenshot({ path: SH + '/fullscreen-button-visible-p.png' });
  await page.tap('#btnFull'); await page.waitForTimeout(600);
  const s3 = await page.evaluate(() => ({ full: !!document.fullscreenElement, btn: !document.getElementById('btnFull').hidden }));
  check('⛶ tap enters full screen and hides itself', s3.full && !s3.btn, JSON.stringify(s3));
  await page.screenshot({ path: SH + '/fullscreen-button-hidden-p.png' });
  // v0.9.2: swipe up from the bottom gesture zone leaves full screen so the system bars STAY; the next tap in the scene goes back
  const cdp = await ctx.newCDPSession(page); const H = 860, X = 206;
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y }] });
  await touch('touchStart', H - 6); await page.waitForTimeout(40); await touch('touchMove', H - 40); await page.waitForTimeout(40); await touch('touchMove', H - 120); await touch('touchEnd', H - 120);
  await page.waitForTimeout(700);
  const s4 = await page.evaluate(() => ({ full: !!document.fullscreenElement, bars: document.documentElement.dataset.bars || null, fs: __showroom.fs() }));
  check('swipe up from the bottom edge leaves full screen (system bars stay)', !s4.full && !!s4.bars, JSON.stringify(s4));
  await page.waitForTimeout(1500);
  const s5 = await page.evaluate(() => ({ full: !!document.fullscreenElement }));
  check('the bars stay: still out of full screen 1.5 s later', !s5.full, JSON.stringify(s5));
  await page.touchscreen.tap(206, 300); await page.waitForTimeout(700);
  const s6 = await page.evaluate(() => ({ full: !!document.fullscreenElement, bars: document.documentElement.dataset.bars || null }));
  check('next tap in the scene goes back to full screen', s6.full && !s6.bars, JSON.stringify(s6));
  // the canvas leaves the gesture zone alone (no preventDefault there), but still prevents it elsewhere
  const probe = (y) => page.evaluate((y) => { const c = document.getElementById('gl'); const e = new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 206, clientY: y, bubbles: true, cancelable: true, pointerId: 77 }); c.dispatchEvent(e); c.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', clientX: 206, clientY: y, bubbles: true, pointerId: 77 })); return e.defaultPrevented; }, y);
  const zoneP = await probe(H - 8), midP = await probe(400);
  check('no preventDefault in the bottom gesture zone; scene still handles touches elsewhere', zoneP === false && midP === true, JSON.stringify({ zoneP, midP }));
  await ctx.close();
}
{ // iPhone: no Fullscreen API on elements → button never shows
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  await ctx.addInitScript(() => { delete Element.prototype.requestFullscreen; Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined }); Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); });
  const page = await ctx.newPage();
  await page.goto(BASE + 'index.html?lang=en&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free', null, { timeout: 90000 });
  const s = await page.evaluate(() => __showroom.fs());
  check('iPhone (unsupported): ⛶ button hidden', !s.supported && !s.btnVisible, JSON.stringify(s));
  await ctx.close();
}
await b.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
