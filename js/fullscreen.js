// v0.8.4 (AP-14): full screen on the landing tap, a ⛶ button by Settings (only when not full screen and supported),
// PWA service worker registration, and a one-time iPhone "Share → Add to Home Screen" hint.
const doc = document;
const el = () => doc.documentElement;
const isIPhone = () => /iPhone|iPod/.test(navigator.userAgent);
export const fsSupported = () => !isIPhone() && ((!!el().requestFullscreen && doc.fullscreenEnabled !== false) || (!!el().webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false));
export const isFull = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
const standalone = () => (window.matchMedia && (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches)) || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Must be called synchronously inside a user tap.
export function goFull() {
  if (!fsSupported() || isFull()) return false;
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
