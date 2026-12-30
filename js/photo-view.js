// v0.9.13: the four solar photos in the metal workshop come forward as a foreground viewer (not full screen).
// The viewer and each full-size image are created only when a visitor opens a picture.
export const SOLAR_PHOTOS = [
  { src: 'assets/metalwork/solar/photo-1.jpg', ar: 4 / 3, pt: 'Estruturas soldadas sobre as bases de betão', en: 'Welded frames on their concrete bases' },
  { src: 'assets/metalwork/solar/photo-2.jpg', ar: 4 / 3, pt: 'Vista lateral das estruturas triangulares', en: 'Side view of the triangular frames' },
  { src: 'assets/metalwork/solar/photo-3.jpg', ar: 16 / 9, pt: 'Estrutura terminada com os painéis solares', en: 'Finished frame with the solar panels' },
  { src: 'assets/metalwork/solar/photo-4.jpg', ar: 16 / 9, pt: 'Vista geral da instalação solar terminada', en: 'Overall view of the finished solar installation' },
];
const TEXT = {
  pt: { title: 'Estrutura solar soldada', close: 'Fechar', prev: 'Fotografia anterior', next: 'Fotografia seguinte' },
  en: { title: 'Welded solar frame', close: 'Close', prev: 'Previous photo', next: 'Next photo' },
};

export function createPhotoView({ getLang, onOpen, onClose }) {
  let root = null, card, img, title, closeBtn, prev, next, count, caption;
  let index = -1, gesture = null, downOutside = false, previousFocus = null;

  const isOpen = () => index >= 0;
  const lang = () => (getLang() === 'en' ? 'en' : 'pt');

  function build() {
    root = document.createElement('div');
    root.id = 'photoView';
    root.className = 'hidden';
    root.innerHTML = '<figure class="pvCard" role="dialog" aria-modal="true" aria-labelledby="pvTitle" aria-describedby="pvCaption">'
      + '<div class="pvHead"><h2 id="pvTitle"></h2><button type="button" class="pvClose" aria-label="">✕</button></div>'
      + '<div class="pvImage"><img alt="" draggable="false" decoding="async"></div>'
      + '<figcaption class="pvFoot"><button type="button" class="pvPrev" aria-label="">‹</button>'
      + '<div class="pvText" aria-live="polite"><span id="pvCaption"></span><small class="pvCount"></small></div>'
      + '<button type="button" class="pvNext" aria-label="">›</button></figcaption></figure>';
    document.body.appendChild(root);
    card = root.querySelector('.pvCard'); img = root.querySelector('img');
    title = root.querySelector('#pvTitle'); closeBtn = root.querySelector('.pvClose');
    prev = root.querySelector('.pvPrev'); next = root.querySelector('.pvNext');
    count = root.querySelector('.pvCount'); caption = root.querySelector('#pvCaption');

    closeBtn.addEventListener('click', close);
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    root.addEventListener('pointerdown', (e) => { downOutside = e.target === root; });
    root.addEventListener('click', (e) => { if (e.target === root && downOutside) close(); downOutside = false; });
    card.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) { gesture = null; return; }
      if (gesture) { gesture.multi = true; return; }
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, multi: false };
    });
    root.addEventListener('pointerup', (e) => {
      if (!gesture || gesture.id !== e.pointerId) return;
      const g = gesture; gesture = null;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.multi && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    });
    root.addEventListener('pointercancel', () => { gesture = null; downOutside = false; });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu']) {
      root.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    }
    img.addEventListener('dragstart', (e) => e.preventDefault());
  }

  function labels() {
    if (!isOpen()) return;
    const L = lang(), t = TEXT[L], p = SOLAR_PHOTOS[index];
    title.textContent = t.title;
    caption.textContent = p[L];
    img.alt = t.title + ' — ' + p[L];
    count.textContent = (index + 1) + ' / ' + SOLAR_PHOTOS.length;
    closeBtn.setAttribute('aria-label', t.close); closeBtn.title = t.close;
    prev.setAttribute('aria-label', t.prev); prev.title = t.prev;
    next.setAttribute('aria-label', t.next); next.title = t.next;
  }

  function show(i) {
    index = (i + SOLAR_PHOTOS.length) % SOLAR_PHOTOS.length;
    const p = SOLAR_PHOTOS[index];
    card.style.setProperty('--pv-ar', String(p.ar));
    img.src = new URL(p.src, document.baseURI).href;
    labels();
  }

  function step(d) { if (isOpen()) show(index + d); }

  function open(i, x, y) {
    if (!SOLAR_PHOTOS[i]) return;
    if (!root) build();
    if (!isOpen()) {
      previousFocus = document.activeElement;
      onOpen();
    }
    show(i);
    root.classList.remove('hidden');
    document.body.classList.add('photoViewOpen');
    setHoverCursor();
    if (card.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      card.getAnimations().forEach((a) => a.cancel());
      const dx = Number.isFinite(x) ? (x - innerWidth / 2) * 0.7 : 0;
      const dy = Number.isFinite(y) ? (y - innerHeight / 2) * 0.7 : 0;
      card.animate([
        { opacity: 0.35, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.32)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 320, easing: 'cubic-bezier(.2,.8,.25,1)' });
      // Slow devices may delay animation frames; make sure the picture ends up large.
      const anims = root.getAnimations({ subtree: true });
      setTimeout(() => anims.forEach((a) => { try { a.finish(); } catch (e) { /* already removed */ } }), 700);
    }
    closeBtn.focus({ preventScroll: true });
  }

  function setHoverCursor() { const c = document.getElementById('gl'); if (c) c.style.cursor = 'default'; }

  function close() {
    if (!isOpen()) return;
    index = -1; gesture = null; downOutside = false;
    root.classList.add('hidden');
    img.removeAttribute('src');
    document.body.classList.remove('photoViewOpen');
    if (previousFocus && previousFocus !== document.body && previousFocus.isConnected && previousFocus.focus) previousFocus.focus({ preventScroll: true });
    else closeBtn.blur();
    previousFocus = null;
    onClose();
  }

  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Tab') {
      const bs = [closeBtn, prev, next], at = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(at + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus({ preventScroll: true });
    }
    e.stopImmediatePropagation();
  }, true);
  // Keep keyboard releases inside the viewer too.
  window.addEventListener('keyup', (e) => { if (isOpen()) e.stopImmediatePropagation(); }, true);

  return { open, close, step, isOpen, labels };
}
