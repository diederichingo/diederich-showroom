// v0.6.3 — 365 Days room: the wall plates fly off the wall toward the visitor and become
// readable, swipeable cards (DOM overlay synced to the 3D positions: crisp text, no extra draw calls).
// EN = source, PT = PT-DRAFT (native check). No prices.
import * as THREE from 'three';
import { SNAPSHOT, daysCard, dayPillText, stLabel, journeyByCategory, PILLAR_ORDER } from './days-data.js?v=0.9.12';
import { armSpeak, isArmed, isMuted, toggleSpeak, speak, stopSpeak, onSpeakChange, hasSpeech, state as speakState } from './speak.js?v=0.9.12';
import { CARD_BY_BOARD } from './voice-script.js?v=0.9.12';
import { FOLLOW_CARD, FOLLOW_LINKS, FOLLOW_ICONS } from './follow-links.js?v=0.9.12';
const L = (en, pt) => ({ en, pt });
const C = SNAPSHOT.counts, PCT = SNAPSHOT.journey.transformationPercent, NEEDS = SNAPSHOT.needs.length;
// Narration shown above the cards while they come in, in the "Start the process" caption style.
const NARR = {
  days_hero: () => L('365 Days: one household learning, day by day, to depend less and create more.', '365 Dias: uma casa a aprender, dia após dia, a depender menos e a criar mais.'),
  days_counter: () => L(dayPillText('en') + '. Day 1 is 11 December 2026.', dayPillText('pt') + '. O dia 1 é 11 de dezembro de 2026.'),
  days_overview: () => L(`${C.tracked} everyday things are tracked: ${C.dependent} still dependent, ${C.transforming} in transition, ${C.established} established.`, `${C.tracked} coisas do dia a dia são acompanhadas: ${C.dependent} ainda dependentes, ${C.transforming} em transição, ${C.established} estabelecidas.`),
  days_ladder: () => L(`${PCT}% is already in transformation. The climb starts with awareness: seeing clearly.`, `${PCT}% já está em transformação. A subida começa pela consciência: ver com clareza.`),
  days_week: () => L('This week: making animal-feed dependence visible — five feed purchases, logged one by one.', 'Esta semana: tornar visível a dependência da ração — cinco compras registadas, uma a uma.'),
  days_discovery: () => L('One restock made it visible: about 115 kg of animal feed still comes from the agricultural shop.', 'Uma reposição tornou-o visível: cerca de 115 kg de ração ainda vêm da loja agrícola.'),
  days_homestead: () => L('On the land, the small cultivator proved unsafe for loaded work. A stable four-wheel tractor is the next step.', 'No terreno, o motocultivador revelou-se instável com carga. O próximo passo é um tractor estável de quatro rodas.'),
  days_season: () => L('After a 35–40°C summer, rain brings a second spring: plums, pomegranates, then oranges.', 'Depois de um verão de 35–40°C, a chuva traz uma segunda primavera: ameixas, romãs e depois laranjas.'),
  days_journal: () => L('A journal follows the experiments and discoveries on the land, and shares what works.', 'Um diário acompanha as experiências e descobertas na terra, e partilha o que resulta.'),
  days_plan: () => L(`${NEEDS} practical needs are listed: machinery, haymaking, feed, water, seeds and know-how.`, `${NEEDS} necessidades práticas: máquinas, feno, ração, água, sementes e saber.`),
  days_pillar_Coffee: () => L('Eight journeys: coffee, herbs, food, water, energy, nature, skills and community.', 'Oito jornadas: café, ervas, comida, água, energia, natureza, saberes e comunidade.'),
  days_site: () => L('Every figure here comes from the public 365 Days site. Tap a card to go deeper.', 'Cada número aqui vem do sítio público 365 Days. Toque num cartão para ler mais.'),
};
const T = {
  close: L('Back to the room', 'Voltar à sala'), hint: L('Swipe · tap a card to read more', 'Deslize · toque num cartão para ler mais'),
  hintDesk: L('Drag, use ← → or the arrows · click a card to read more', 'Arraste, use ← → ou as setas · clique num cartão para ler mais'),
  prev: L('Previous card', 'Cartão anterior'), next: L('Next card', 'Cartão seguinte'), play: L('Play', 'Reproduzir'), pause: L('Pause', 'Pausa'),
  speakOn: L('Read aloud', 'Ler em voz alta'), speakOff: L('Mute', 'Silenciar'),   // PT-DRAFT
  soundOn: L('Sound on', 'Som ligado'), soundOffTap: L('Sound off, tap to turn on', 'Som desligado, toque para ligar'),   // v0.9.3 draft: state labels
  speakHint: L('Tap “Sound off” to hear the tour', 'Toque em “Som desligado” para ouvir a visita'),   // v0.9.3 draft: matches the new state label
};
const ORDER = ['days_hero', 'days_counter', 'days_overview', 'days_ladder', 'days_week', 'days_discovery', 'days_homestead', 'days_season', 'days_journal', 'days_plan', ...PILLAR_ORDER.map((k) => 'days_pillar_' + k), 'days_site'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createDaysCards({ W, camera, lang, isTouch, onDeep, onState }) {
  const root = document.createElement('div'); root.id = 'daysCards'; root.className = 'hidden'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<div class="dcDim"></div><div class="dcCapRow"><div class="dcCap" aria-live="polite"></div><button class="dcPlayLine playLine hidden" type="button" hidden></button></div><div class="dcStage"></div>
    <button class="dcArrow dcPrev" type="button">‹</button><button class="dcArrow dcNext" type="button">›</button>
    <div class="dcBar"><button class="dcSpeak pill" type="button"></button><button class="dcPlay pill" type="button"></button><div class="dcDots"></div><button class="dcClose pill" type="button"></button></div><div class="dcHint"></div>`;
  document.body.appendChild(root);
  const stage = root.querySelector('.dcStage'), cap = root.querySelector('.dcCap'), dots = root.querySelector('.dcDots');
  const st = { open: false, busy: false, f: 0, cur: 0, cards: [], auto: false, timer: 0, drag: null, hidden: [] };
  const tx = (o) => o[lang()] ?? o.en;

  // sources: canvas boards (first instance of an id) + pillar stations (text cards)
  function followLinksHTML() {
    return `<div class="dcLinks">${FOLLOW_LINKS.map((L) => {
      const lab = tx(L.label);
      const icon = FOLLOW_ICONS[L.icon] || '';
      return `<a class="dcLink" data-follow="${L.id}" href="${L.href}" target="_blank" rel="noopener noreferrer" aria-label="${lab}"><span class="dcIco">${icon}</span><span>${lab}</span></a>`;
    }).join('')}</div>`;
  }
  function sources() {
    const list = [];
    for (const id of ORDER) {
      const b = (W.days.list || []).find((e) => e.id === id);
      const it = W.items[id]; const v = it && it.views && it.views[0];
      if (!b && !v) continue;
      list.push({ id, b, v });
    }
    // Final card is data-driven and has no wall plate; always last.
    list.push({ id: FOLLOW_CARD.id, b: null, v: null, follow: true });
    return list;
  }
  function build() {
    stage.innerHTML = ''; st.cards = [];
    for (const s of sources()) {
      const c = daysCard(s.id, lang());
      const el = document.createElement('div'); el.className = 'dcCard'; el.dataset.id = s.id;
      let media = '';
      if (s.b) {
        const ar = s.b.c.height / s.b.c.width;
        media = `<div class="dcImg${ar < 0.42 ? ' wide' : ''}"></div>`;
      } else {
        const pk = s.id.replace('days_pillar_', ''); const j = journeyByCategory(pk);
        media = `<div class="dcHead"><span>${esc(c.title)}</span>${j ? `<small>${esc(stLabel(j.status, lang()))}</small>` : ''}</div>`;
      }
      if (s.follow) {
        el.classList.add('follow');
        el.innerHTML = `<div class="dcHead dcFollowHead"><span>${esc(c.title)}</span></div><div class="dcBody"><p>${esc(c.short)}</p>${followLinksHTML()}</div>`;
      } else {
        el.innerHTML = `${media}<div class="dcBody"><h3>${esc(c.title)}</h3><p>${esc(c.short)}</p><button type="button" class="dcMore">${esc(c.openLabel)}  ›</button></div>`;
      }
      if (s.b) { const cv = document.createElement('canvas'); cv.width = s.b.c.width; cv.height = s.b.c.height; cv.getContext('2d').drawImage(s.b.c, 0, 0); el.querySelector('.dcImg').appendChild(cv); }
      stage.appendChild(el);
      st.cards.push({ ...s, el });
    }
    dots.innerHTML = st.cards.map((_, i) => `<i data-i="${i}"></i>`).join('');
    labels();
  }
  function labels() {
    root.querySelector('.dcClose').textContent = '✕  ' + tx(T.close);
    root.querySelector('.dcPrev').setAttribute('aria-label', tx(T.prev)); root.querySelector('.dcNext').setAttribute('aria-label', tx(T.next));
    const invite = hasSpeech() && isMuted();
    root.querySelector('.dcHint').textContent = invite ? tx(T.speakHint) + ' · ' + tx(isTouch ? T.hint : T.hintDesk) : tx(isTouch ? T.hint : T.hintDesk);
    root.querySelector('.dcPlay').textContent = st.auto ? '❚❚' : '▶'; root.querySelector('.dcPlay').setAttribute('aria-label', tx(st.auto ? T.pause : T.play));
    const sp = root.querySelector('.dcSpeak'); const on = !isMuted() && hasSpeech();
    sp.textContent = (on ? '🔊  ' : '🔇  ') + tx(on ? T.soundOn : T.soundOffTap);   // v0.9.3 draft: state, not action
    sp.setAttribute('aria-label', tx(on ? T.soundOn : T.soundOffTap));
    sp.setAttribute('aria-pressed', on ? 'true' : 'false');
    sp.classList.toggle('on', on);
    sp.title = tx(on ? T.soundOn : T.soundOffTap);
  }
  function cardLine() { const k = st.cards[st.cur]; return k ? (CARD_BY_BOARD[k.id] || null) : null; }
  function narrText() {
    const line = cardLine();
    if (line) return lang() === 'en' ? line.en : line.pt;
    const k = st.cards[st.cur]; if (!k) return '';
    const n = NARR[k.id]; return n ? tx(n()) : (daysCard(k.id, lang()).short.split('. ')[0] || '');
  }
  function filePlaying() {
    const s = speakState();
    return !!(s && s.source === 'file' && (s.speaking || s.paused || (s.src && !s.ended)));
  }
  function scheduleAuto() {
    clearTimeout(st.timer); st.timer = 0;
    if (!st.auto || !st.open) return;
    // A Tom recording (or any file) advances only on the audio 'ended' event — never on a text-length timer.
    if (filePlaying()) return;
    st.timer = setTimeout(() => {
      if (!st.open || !st.auto || st.busy || document.body.classList.contains('panel')) return;
      if (filePlaying()) return;
      if (st.cur >= st.cards.length - 1) { stopAuto(); return; }
      go(st.cur + 1, false);
    }, 5600);
  }
  function speakCard() {
    const txt = narrText();
    clearTimeout(st.timer); st.timer = 0;   // drop any leftover fallback so a long Tom file is not cut short
    const started = speak(txt, lang(), { id: (cardLine() || {}).id, onend: () => { if (st.auto && st.open) { if (st.cur >= st.cards.length - 1) { stopAuto(); return; } go(st.cur + 1, false); } } });
    if (st.auto && !started) scheduleAuto();
  }
  const cardW = () => Math.round(Math.min(innerWidth * 0.8, 380, (innerHeight - 190) * 0.78));
  const center = () => ({ x: innerWidth / 2, y: Math.round(innerHeight * (innerWidth < 600 ? 0.5 : 0.52)) });
  function slot(d) {
    const w = cardW(), a = Math.abs(d), sg = Math.sign(d);
    const x = a <= 1 ? d * w * 0.8 : sg * (w * 0.8 + (a - 1) * w * 0.32);
    const rot = -THREE.MathUtils.clamp(d * 16, -38, 38), sc = 1 - Math.min(a, 2.2) * 0.11;
    const op = a <= 1 ? 1 - a * 0.25 : Math.max(0, 0.75 - (a - 1) * 0.75);
    return { t: `translate3d(${x.toFixed(1)}px,0,${(-a * 40).toFixed(0)}px) rotateY(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`, op, z: 100 - Math.round(a * 10), vis: a < 2.4 };
  }
  function place(w, c) { stage.style.setProperty('--cw', w + 'px'); stage.style.setProperty('--chh', Math.round(Math.min(w * 1.2, innerHeight - (innerWidth < 600 ? 230 : 190))) + 'px'); stage.style.left = c.x + 'px'; stage.style.top = c.y + 'px'; }
  function layout(trans = true) {
    const w = cardW(), c = center();
    place(w, c);
    st.cards.forEach((k, i) => {
      const s = slot(i - st.f), el = k.el;
      el.style.transition = trans ? '' : 'none';
      el.style.transform = s.t; el.style.opacity = s.op; el.style.zIndex = s.z; el.style.visibility = s.vis ? 'visible' : 'hidden';
      el.classList.toggle('on', i === st.cur);
    });
    dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === st.cur));
    root.querySelector('.dcPrev').disabled = st.cur <= 0; root.querySelector('.dcNext').disabled = st.cur >= st.cards.length - 1;
  }
  function narr() {
    const txt = narrText();
    if (cap.textContent !== txt) { cap.classList.remove('in'); void cap.offsetWidth; cap.textContent = txt; cap.classList.add('in'); }
  }
  function go(i, user = true) {
    if (!st.open) return; if (user) { armSpeak(); stopAuto(); }
    st.cur = THREE.MathUtils.clamp(Math.round(i), 0, st.cards.length - 1); st.f = st.cur; layout(true); narr(); speakCard();
  }
  // the 3D plate's on-screen rectangle (start / end of the fly)
  function screenRect(k) {
    let cen, nrm, w, h;
    if (k.b) { const g = k.b.g; g.updateMatrixWorld(true); cen = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld); nrm = V(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())); w = k.b.w; h = k.b.h; }
    else if (k.v) { cen = k.v.center.clone(); nrm = k.v.normal.clone(); nrm.y = 0; nrm.normalize(); w = k.v.size.w; h = k.v.size.h; }
    else return null;
    const toCam = camera.position.clone().sub(cen); if (toCam.dot(nrm) < 0) return null;
    const right = new THREE.Vector3().crossVectors(V(0, 1, 0), nrm).normalize();
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cen.clone().addScaledVector(right, a * w / 2).addScaledVector(V(0, 1, 0), b * h / 2).project(camera));
    if (pts.some((p) => p.z > 1 || p.z < -1)) return null;
    const xs = pts.map((p) => (p.x + 1) / 2 * innerWidth), ys = pts.map((p) => (1 - p.y) / 2 * innerHeight);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (x1 < -40 || x0 > innerWidth + 40 || y1 < -40 || y0 > innerHeight + 40) return null;
    const tc = toCam.clone(); tc.y = 0; tc.normalize();
    const ang = Math.atan2(nrm.x * tc.z - nrm.z * tc.x, nrm.x * tc.x + nrm.z * tc.z);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.max(8, x1 - x0), rot: THREE.MathUtils.radToDeg(-ang) * 0.9 };
  }
  function wallT(k) {
    const r = screenRect(k), c = center(), w = cardW();
    if (!r) return { t: `translate3d(0,${Math.round(innerHeight * 0.35)}px,-300px) scale(0.35)`, op: 0 };
    return { t: `translate3d(${(r.x - c.x).toFixed(1)}px,${(r.y - c.y).toFixed(1)}px,0) rotateY(${THREE.MathUtils.clamp(r.rot, -70, 70).toFixed(1)}deg) scale(${(r.w / w).toFixed(3)})`, op: 1 };
  }
  function setPlates(vis) { for (const k of st.cards) if (k.b) for (const e of W.days.list) if (e.id === k.id) e.g.visible = vis; }

  function open(startAt = 0) {
    if (st.open || st.busy) return false;
    build(); st.open = true; st.busy = true; st.cur = startAt; st.f = startAt;
    root.classList.remove('hidden', 'out'); document.body.classList.add('cards'); onState && onState(true);
    // start every card on its plate, then let them fly into the fan (staggered from the centre out)
    st.cards.forEach((k) => { const s = wallT(k); k.el.style.transition = 'none'; k.el.style.transform = s.t; k.el.style.opacity = s.op; k.el.style.visibility = 'visible'; k.el.classList.add('fly'); });
    place(cardW(), center());
    void stage.offsetWidth;
    requestAnimationFrame(() => {
      setPlates(false);
      root.classList.add('in');
      st.cards.forEach((k, i) => { const s = slot(i - st.f); const dl = Math.min(Math.abs(i - st.cur), 6) * 70; k.el.style.transition = `transform .95s cubic-bezier(.16,.84,.24,1) ${dl}ms, opacity .6s ease ${dl}ms`; k.el.style.transform = s.t; k.el.style.opacity = s.op; k.el.style.zIndex = s.z; });
      setTimeout(() => { st.busy = false; st.cards.forEach((k) => k.el.classList.remove('fly')); layout(false); requestAnimationFrame(() => layout(true)); }, 1450);
    });
    narr(); layout0(); startAuto();
    return true;
  }
  function layout0() { dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === st.cur)); }
  function close() {
    if (!st.open || st.busy) return false;
    stopAuto(); stopSpeak(); st.busy = true; root.classList.remove('in'); root.classList.add('out');
    st.cards.forEach((k, i) => { const s = wallT(k); const dl = Math.min(Math.abs(i - st.cur), 6) * 45; k.el.classList.add('fly'); k.el.style.visibility = 'visible'; k.el.style.transition = `transform .8s cubic-bezier(.5,0,.3,1) ${dl}ms, opacity .5s ease ${dl + 300}ms`; k.el.style.transform = s.t; k.el.style.opacity = s.op ? 1 : 0; });
    setTimeout(() => { setPlates(true); }, 1050);
    setTimeout(() => { root.classList.add('hidden'); root.classList.remove('out'); stage.innerHTML = ''; st.open = false; st.busy = false; document.body.classList.remove('cards'); onState && onState(false); }, 1150);
    return true;
  }
  // narration auto-play: a gentle tour through the cards until the visitor takes over
  function startAuto() { stopAuto(); st.auto = true; labels(); speakCard(); }
  function stopAuto() { st.auto = false; clearTimeout(st.timer); st.timer = 0; labels(); }

  // input: swipe / mouse drag / tap
  stage.addEventListener('pointerdown', (e) => {
    if (!st.open || st.busy) return;
    if (e.target.closest('a.dcLink')) return; // let the link open in a new tab
    e.preventDefault(); armSpeak();
    st.drag = { card: e.target.closest('.dcCard'), id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, t: performance.now(), f0: st.f, moved: 0, vx: 0, lt: performance.now(), lx: e.clientX };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  stage.addEventListener('pointermove', (e) => {
    const d = st.drag; if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0; d.moved = Math.max(d.moved, Math.abs(dx), Math.abs(e.clientY - d.y));
    const now = performance.now(); if (now > d.lt) { d.vx = (e.clientX - d.lx) / (now - d.lt); d.lt = now; d.lx = e.clientX; }
    if (d.moved > 6) { stopAuto(); st.f = THREE.MathUtils.clamp(d.f0 - dx / (cardW() * 0.8), -0.35, st.cards.length - 0.65); layout(false); }
  });
  const endDrag = (e, cancel) => {
    const d = st.drag; if (!d || d.id !== e.pointerId) return; st.drag = null;
    if (!cancel && d.moved <= 6) {
      const el = d.card; if (!el) return;
      const i = st.cards.findIndex((k) => k.el === el);
      if (i === st.cur) deep(); else if (i >= 0) go(i);
      return;
    }
    const fling = Math.abs(d.vx) > 0.35 ? -Math.sign(d.vx) * 0.6 : 0;
    go(Math.round(st.f + fling));
  };
  stage.addEventListener('pointerup', (e) => endDrag(e, false)); stage.addEventListener('pointercancel', (e) => endDrag(e, true));
  root.querySelector('.dcPrev').addEventListener('click', () => { armSpeak(); go(st.cur - 1); });
  root.querySelector('.dcNext').addEventListener('click', () => { armSpeak(); go(st.cur + 1); });
  root.querySelector('.dcClose').addEventListener('click', () => close());
  root.querySelector('.dcPlay').addEventListener('click', () => { armSpeak(); if (st.auto) { stopAuto(); stopSpeak(); } else { if (st.cur >= st.cards.length - 1) go(0, false); startAuto(); } });
  root.querySelector('.dcSpeak').addEventListener('click', (e) => { e.stopPropagation(); const on = toggleSpeak(); labels(); if (on) speakCard(); });
  root.querySelector('.dcDim').addEventListener('click', () => close());
  dots.addEventListener('click', (e) => { const i = e.target.closest('i'); if (i) go(+i.dataset.i); });
  function deep() { const k = st.cards[st.cur]; if (!k || k.follow || k.id === FOLLOW_CARD.id) return; armSpeak(); stopAuto(); stopSpeak(); onDeep && onDeep(k.id); }
  function key(e) {
    if (!st.open) return false;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { armSpeak(); go(st.cur + 1); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { armSpeak(); go(st.cur - 1); return true; }
    if (e.key === 'Enter' || e.key === ' ') { deep(); return true; }
    if (e.key === 'Escape') { close(); return true; }
    return false;
  }
  addEventListener('resize', () => { if (st.open && !st.busy) layout(false); });
  onSpeakChange(() => { if (st.open) labels(); });
  return {
    open, close, go, key, deep, isOpen: () => st.open, narrText, speakCard,
    state: () => ({ open: st.open, busy: st.busy, cur: st.cur, n: st.cards.length, id: st.cards[st.cur] && st.cards[st.cur].id, auto: st.auto, narr: narrText() }),
    setLang() { if (!st.open) return; stopSpeak(); const cur = st.cur; build(); st.cur = cur; st.f = cur; layout(false); narr(); labels(); speakCard(); },
  };
}
