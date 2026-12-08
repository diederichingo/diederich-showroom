// v0.8.4 (AP-14): full screen on the landing tap, a ⛶ button by Settings (only when not full screen and supported),
// PWA service worker registration, and a one-time iPhone "Share → Add to Home Screen" hint.
const doc = document;
const el = () => doc.documentElement;
const isIPhone = () => /iPhone|iPod/.test(navigator.userAgent);
export const fsSupported = () => !isIPhone() && ((!!el().requestFullscreen && doc.fullscreenEnabled !== false) || (!!el().webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false));
export const isFull = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
const standalone = () => (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// v0.9.2 (Android app): Tom wants full screen, but when he swipes up for the system navigation bar it must STAY until he
// taps back into the scene. In full screen Android only shows the bars for a moment, so: a swipe up from the bottom
// gesture zone (or the viewport/full-screen state changing under us) leaves full screen on purpose, which keeps the
// bars; the next tap in the 3D scene goes full screen again. `wantFull` remembers that the visitor chose full screen.
let wantFull = false, keptBars = false, lastExit = 0, freshTouch = false;
export const fsState = () => ({ wantFull, keptBars, full: isFull() });
export const GESTURE_ZONE = 28;   // px at the bottom edge that belong to the system gesture (no preventDefault there)
export const inGestureZone = (y) => y > (window.innerHeight || 0) - GESTURE_ZONE;
function exitForBars(why) {
  if (!isFull() || Date.now() - lastExit < 600) return false;
  lastExit = Date.now(); keptBars = true; freshTouch = false;
  try { const r = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen && doc.webkitExitFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* */ }
  doc.documentElement.dataset.bars = why || 'kept'; return true;
}
// call from a tap/click in the 3D scene (a user activation): back to full screen if we left it for the bars
export function resumeFull(e) {
  if (!wantFull || isFull() || Date.now() - lastExit < 400) return false;
  if (keptBars && !freshTouch && e && e.pointerType === 'touch') return false;   // the finger that swiped the bars up is not a tap
  keptBars = false; freshTouch = false; delete doc.documentElement.dataset.bars; return goFull(true);
}

// Must be called synchronously inside a user tap.
export function goFull(resume) {
  if (!fsSupported() || isFull()) return false;
  if (!resume) wantFull = true;
  try {
    const r = el().requestFullscreen ? el().requestFullscreen({ navigationUI: 'hide' }) : el().webkitRequestFullscreen();
    if (r && r.catch) r.catch(() => {});
    return true;
  } catch (e) { return false; }
}

let btn = null, lang = () => 'pt';
const L = { pt: { fs: 'Ecrã inteiro', ios: 'Dica: toque em Partilhar → Adicionar ao ecrã principal para abrir como app.', ok: 'OK' }, en: { fs: 'Full screen', ios: 'Tip: tap Share → Add to Home Screen to open it like an app.', ok: 'OK' } };
const t = () => L[lang()] || L.en;
export function syncFsButton() {
  if (!btn) return;
  const show = fsSupported() && !isFull() && !standalone();
  btn.classList.toggle('hidden', !show); btn.hidden = !show;
  btn.textContent = '⛶  ' + t().fs; btn.setAttribute('aria-label', t().fs);
}
export function initFullscreen(getLang) {
  lang = getLang || lang;
  btn = doc.getElementById('btnFull');
  if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); goFull(); });
  doc.addEventListener('fullscreenchange', syncFsButton);
  doc.addEventListener('webkitfullscreenchange', syncFsButton);
  syncFsButton();
  // swipe up from the bottom edge: leave full screen so the system bars stay (capture, passive: never blocks the gesture)
  let edge = null;
  addEventListener('touchstart', (e) => { const t = e.touches[0]; if (keptBars && t && !inGestureZone(t.clientY)) freshTouch = true; edge = (wantFull && isFull() && t && inGestureZone(t.clientY)) ? { y: t.clientY, t: Date.now() } : null; }, { capture: true, passive: true });
  addEventListener('touchmove', (e) => { if (!edge) return; const t = e.touches[0]; if (t && edge.y - t.clientY > 12) { edge = null; exitForBars('swipe'); } }, { capture: true, passive: true });
  addEventListener('touchcancel', () => { if (edge && Date.now() - edge.t < 800) exitForBars('edge'); edge = null; }, { capture: true, passive: true });   // the system took the swipe
  addEventListener('touchend', () => { edge = null; }, { capture: true, passive: true });
  // the bars showing can also shrink the viewport while still "full screen": treat it the same way
  let h0 = innerHeight; const onResize = () => { const h = innerHeight; if (wantFull && isFull() && h < h0 - 30 && Math.abs(innerWidth - (onResize.w || innerWidth)) < 2) exitForBars('resize'); h0 = h; onResize.w = innerWidth; };
  addEventListener('resize', onResize);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {});
    if (doc.readyState === 'complete') reg(); else addEventListener('load', reg);
  }
}
export function iosHint() {
  if (!isIOS() || standalone() || fsSupported()) return;
  try { if (localStorage.getItem('ds-ios-hint')) return; localStorage.setItem('ds-ios-hint', '1'); } catch (e) { return; }
  const d = doc.createElement('div'); d.id = 'iosHint'; d.className = 'iosHint';
  d.innerHTML = `<span></span><button type="button" class="pill small"></button>`;
  d.querySelector('span').textContent = t().ios; d.querySelector('button').textContent = t().ok;
  d.querySelector('button').addEventListener('click', () => d.remove());
  doc.body.appendChild(d); setTimeout(() => d.remove(), 12000);
}
