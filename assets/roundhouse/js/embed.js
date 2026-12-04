// Aperto Plaza showroom: guided layer on top of the copied roundhouse walkthrough model.
// - "Play animation": the real model goes up piece by piece, then the sun crosses the house and the doors open.
// - "How it's done": four short steps (measured, designed, modelled, brought to life).
// - EN + PT-DRAFT texts. Language comes from ?lang= or a postMessage from the showroom.
// No names, addresses or prices anywhere in this layer.

const T = {
  en: {
    title: 'Roundhouse project', sub: 'Beira Baixa · a model for presentation, not for construction',
    play: '▶ Play animation', stop: '■ Stop', replay: '↻ Play again', how: 'How it’s done', orbit: 'Orbit', walk: 'Walk inside', roofOff: 'Roof off', structure: 'Structure', sun: 'Sun', reset: 'Reset view',
    season: 'Season', summer: 'Summer', winter: 'Winter', day: 'Time of day', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', night: 'Night',
    legT: 'Structure', leg: ['Posts', 'Beams', 'Purlins', 'Braces', 'Joists', 'Studs', 'Plates', 'Steel'],
    help: 'Drag to turn · pinch or scroll to zoom · two fingers to move · tap a door to open it',
    helpWalk: 'Walk: use the joystick (or W A S D) and drag to look · tap a door to open it',
    loading: 'Loading the roundhouse…',
    cap: ['On site: the plinth and the floor.', 'The posts go up.', 'Beams and braces carry the roof.', 'The roof goes on.', 'Earth walls, windows and doors close the circle.', 'Furniture and fittings.', 'The sun crosses the house during the day.', 'The doors open. Ready to walk through.'],
    stepWord: 'Step', of: 'of', prev: '‹ Back', next: 'Next ›', done: 'Done', close: '✕ Close',
    steps: [
      { t: 'Measured', p: 'It starts on the land. I measure the place and agree the main sizes with the client. Here: a round wall 10 m across, a roof of about 16.5 × 12.4 m on its own posts, and a raised plinth.' },
      { t: 'Designed', p: 'The sizes become a design. A timber frame carries the roof by itself, so the round earth wall only has to close the space. The colours show every kind of timber: posts, beams, braces and the rest.' },
      { t: 'Modelled', p: 'Then I build the full 3D model to scale: walls, windows, doors, kitchen and furniture. With the roof off you can look straight into the rooms, and turn the house to check it from every side.' },
      { t: 'Brought to life', p: 'Last, the model comes alive: see it go up piece by piece, watch the sun cross the house, and open the doors. The client can walk inside before anything is built.' },
    ],
    dim: { wall: '⌀ 10 m wall', roofL: '16.5 m roof', roofW: '12.4 m', slope: '7° slope' },
  },
  pt: {
    title: 'Projeto casa redonda', sub: 'Beira Baixa · um modelo para apresentação, não para construção',
    play: '▶ Ver a animação', stop: '■ Parar', replay: '↻ Ver outra vez', how: 'Como é feito', orbit: 'Orbitar', walk: 'Entrar', roofOff: 'Sem telhado', structure: 'Estrutura', sun: 'Sol', reset: 'Vista inicial',
    season: 'Estação', summer: 'Verão', winter: 'Inverno', day: 'Hora do dia', morning: 'Manhã', midday: 'Meio-dia', afternoon: 'Tarde', night: 'Noite',
    legT: 'Estrutura', leg: ['Pilares', 'Vigas', 'Madres', 'Escoras', 'Barrotes', 'Prumos', 'Travessas', 'Aço'],
    help: 'Arraste para rodar · belisque ou use a roda para ampliar · dois dedos para mover · toque numa porta para a abrir',
    helpWalk: 'A pé: use o manípulo (ou W A S D) e arraste para olhar · toque numa porta para a abrir',
    loading: 'A carregar a casa redonda…',
    cap: ['No terreno: o soco e o chão.', 'Erguem-se os pilares.', 'Vigas e escoras seguram o telhado.', 'Põe-se o telhado.', 'Paredes de terra, janelas e portas fecham o círculo.', 'Móveis e equipamento.', 'O sol atravessa a casa ao longo do dia.', 'As portas abrem-se. Pronta a percorrer.'],
    stepWord: 'Passo', of: 'de', prev: '‹ Voltar', next: 'Seguinte ›', done: 'Concluir', close: '✕ Fechar',
    steps: [
      { t: 'Medido', p: 'Começa no terreno. Meço o local e combino as medidas principais com o cliente. Aqui: uma parede redonda com 10 m de diâmetro, um telhado de cerca de 16,5 × 12,4 m sobre pilares próprios e um soco elevado.' },
      { t: 'Desenhado', p: 'As medidas tornam-se um desenho. Uma estrutura de madeira segura o telhado sozinha, por isso a parede redonda de terra só tem de fechar o espaço. As cores mostram cada tipo de madeira: pilares, vigas, escoras e o resto.' },
      { t: 'Modelado', p: 'Depois construo o modelo 3D completo, à escala: paredes, janelas, portas, cozinha e móveis. Sem o telhado vê-se diretamente para dentro das divisões, e pode-se rodar a casa para a ver de todos os lados.' },
      { t: 'Posto a viver', p: 'Por fim, o modelo ganha vida: vê-se a casa a crescer peça a peça, o sol a atravessá-la e as portas a abrir. O cliente pode entrar na casa antes de ela ser construída.' },
    ],
    dim: { wall: 'parede ⌀ 10 m', roofL: 'telhado 16,5 m', roofW: '12,4 m', slope: 'inclinação 7°' },
  },
};

const STAGE_LEN = [2.2, 2.6, 2.6, 2.6, 3.6, 2.2];
const STAGE_START = STAGE_LEN.map((_, i) => STAGE_LEN.slice(0, i).reduce((a, b) => a + b, 0));
const BUILD_END = STAGE_LEN.reduce((a, b) => a + b, 0);       // 15.8 s
const SUN_END = BUILD_END + 9;                                // 24.8 s
const DOORS_AT = SUN_END + 0.3;
const PLAY_END = DOORS_AT + 4;
const DROP = [0.0, 1.6, 1.6, 2.4, 0.6, 0.8];
const SUN_DATE = '2026-06-21';

export function start(api) {
  const { THREE } = api;
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  let lang = qs.get('lang') === 'pt' ? 'pt' : 'en';
  const tx = () => T[lang];

  // ---------- texts ----------
  function applyLang() {
    const t = tx();
    document.documentElement.lang = lang;
    $('rhT1').textContent = t.title; $('rhT2').textContent = t.sub;
    $('btnOrbit').textContent = t.orbit; $('btnWalk').textContent = t.walk;
    $('btnRoofOff').textContent = t.roofOff; $('btnStructure').textContent = t.structure; $('btnTime').textContent = t.sun; $('rhReset').textContent = t.reset;
    $('rhHow').textContent = t.how;
    $('rhSeasonL').textContent = t.season; $('rhSummer').textContent = t.summer; $('rhWinter').textContent = t.winter; $('rhDayL').textContent = t.day;
    $('rhMorning').textContent = t.morning; $('rhMidday').textContent = t.midday; $('rhAfternoon').textContent = t.afternoon; $('rhNight').textContent = t.night;
    $('rhLegT').textContent = t.legT; t.leg.forEach((s, i) => { $('rhL' + (i + 1)).textContent = s; });
    $('rhPrev').textContent = t.prev; $('rhClose').textContent = t.close;
    $('loading').textContent = t.loading;
    syncPlayLabel(); renderStep(); showHelp(false);
    if (captionIdx >= 0) setCaption(captionIdx);
    positionDims(true);
  }

  // ---------- camera fit ----------
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function fitDist(extent) {
    const a = Math.max(0.3, api.camera.aspect || 1.6);
    return Math.max(15, (extent / 2) / (Math.tan((api.camera.fov * Math.PI) / 360) * a));
  }
  function camFor(dir, target, extent) {
    const portrait = (api.camera.aspect || 1.6) < 1;
    const d = V3(dir[0], dir[1] * (portrait ? 1.5 : 1), dir[2]).normalize();
    const dist = fitDist(portrait ? extent * 1.12 : extent);
    const p = target.clone().addScaledVector(d, dist);
    return { x: p.x, y: p.y, z: p.z, tx: target.x, ty: target.y, tz: target.z };
  }
  const VIEWS = {
    home: () => camFor([0.58, 0.5, 0.82], V3(2.4, 1.2, 0.3), 19),
    measured: () => camFor([0.12, 1.0, 0.5], V3(2.3, 0.4, 0), 19.5),
    designed: () => camFor([0.7, 0.42, 1.0], V3(2.3, 1.8, 0), 19),
    modelled: () => camFor([0.45, 0.95, 0.8], V3(0.2, 0.8, 0.2), 14),
    alive: () => camFor([0.58, 0.5, 0.82], V3(2.4, 1.2, 0.3), 19),
  };
  api.orbit.maxDistance = 48; api.orbit.minDistance = 1.5; api.orbit.zoomSpeed = 1.15;
  function goView(name, dur = 0.9, instant = false) {
    if (api.mode !== 'orbit') api.setMode('orbit', { keepCamera: true });
    const v = VIEWS[name]();
    if (instant) {
      api.camera.position.set(v.x, v.y, v.z); api.orbit.target.set(v.tx, v.ty, v.tz); api.orbit.update();
    } else api.flyToView(v, dur);
  }
  // first view: fitted to the screen (phone portrait gets a wider framing)
  goView('home', 0, true);

  // ---------- build-up animation (real model parts, in construction order) ----------
  let prepared = false;
  const stages = [[], [], [], [], [], []];
  const box = new THREE.Box3(), ctr = new THREE.Vector3();
  function stageOf(m) {
    const L = m.userData.viewLayer, M = m.userData.member;
    if (L === 'overlay') return -2;
    if (L === 'site') return (M === 'ground' || M === 'compass') ? -1 : 0;
    if (L === 'steel') return box.min.y > 2.0 ? 2 : 1;
    if (L === 'timber') {
      if (M === 'post' || M === 'pole') return 1;
      if (M === 'beam' || M === 'brace') return 2;
      if (M === 'plate') return box.min.y > 2.4 ? 2 : 4;
      return 4;
    }
    if (L === 'roofCover' || L === 'rainwater' || L === 'ceiling') return 3;
    if (L === 'furniture') return 5;
    return 4;
  }
  function prepare() {
    if (prepared) return; prepared = true;
    api.houseGroup.updateMatrixWorld(true);
    api.houseGroup.traverse((m) => {
      if (!m.isMesh) return;
      box.setFromObject(m);
      const s = stageOf(m);
      const u = m.userData;
      u._rhStage = s; u._rhBy = m.position.y; u._rhP = 1;
      if (s >= 0) {
        box.getCenter(ctr);
        const s_ = s === 4 ? (Math.atan2(ctr.z, ctr.x) / (Math.PI * 2) + 0.5) : Math.min(1, Math.max(0, (ctr.x + 6) / 17));
        u._rhOrd = s_;
        stages[s].push(m);
      }
    });
  }
  const build = { active: false, v: 0, last: [-1, -1, -1, -1, -1, -1] };
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  window.__rhGate = (m) => !build.active || m.userData._rhStage === undefined || m.userData._rhStage < 0 || m.userData._rhP > 0;
  function applyBuild(v, force) {
    // v = number of stages completed (0..6); stage s is growing while s < v < s+1
    for (let s = 0; s < 6; s++) {
      const ps = Math.min(1, Math.max(0, v - s));
      if (!force && build.last[s] === ps && (ps === 0 || ps === 1)) continue;
      build.last[s] = ps;
      const list = stages[s], S = 0.55;
      for (let i = 0; i < list.length; i++) {
        const m = list[i], u = m.userData;
        const lp = Math.min(1, Math.max(0, ps * (1 + S) - u._rhOrd * S));
        u._rhP = lp;
        m.position.y = u._rhBy + (1 - ease(lp)) * DROP[s];
        m.visible = lp > 0 && api.meshShownInView(m);
      }
    }
  }
  function beginBuild(v = 0) {
    prepare();
    if (api.roofOff) api.setRoofOff(false);
    if (api.structureOnly) api.setStructureOnly(false);
    build.active = true; build.last.fill(-1); build.v = v;
    applyBuild(v, true);
  }
  function endBuild() {
    if (!build.active) return;
    build.active = false;
    for (let s = 0; s < 6; s++) for (const m of stages[s]) { m.userData._rhP = 1; m.position.y = m.userData._rhBy; }
    api.applyViewModes();
  }

  // ---------- dimension overlay (step "Measured") ----------
  const dimGroup = new THREE.Group(); dimGroup.visible = false; api.scene.add(dimGroup);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffd27a, depthTest: false, transparent: true });
  function addLine(pts, loop) {
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const l = loop ? new THREE.LineLoop(g, lineMat) : new THREE.Line(g, lineMat);
    l.renderOrder = 20; dimGroup.add(l); return l;
  }
  const ringPts = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; ringPts.push(V3(Math.cos(a) * 5, 0.62, Math.sin(a) * 5)); }
  addLine(ringPts, true);
  addLine([V3(-5, 0.62, 0), V3(5, 0.62, 0)]);
  addLine([V3(-5, 0.62, -0.3), V3(-5, 0.62, 0.3)]); addLine([V3(5, 0.62, -0.3), V3(5, 0.62, 0.3)]);
  const RX0 = -6.0, RX1 = 10.5, RY = 6.2;                                  // roof outline in plan (m)
  const rz = (yN) => api.coverFFL(yN);
  const roofPts = [V3(RX0, rz(-RY), RY), V3(RX1, rz(-RY), RY), V3(RX1, rz(RY), -RY), V3(RX0, rz(RY), -RY)];
  addLine(roofPts, true);
  const dimEls = {};
  const dimDefs = [
    ['wall', V3(0, 0.62, 0)],
    ['roofL', V3((RX0 + RX1) / 2, rz(-RY), RY)],
    ['roofW', V3(RX1, (rz(-RY) + rz(RY)) / 2, 0)],
    ['slope', V3(RX0, (rz(-RY) + rz(RY)) / 2, 0)],
  ];
  dimDefs.forEach(([k]) => { const el = document.createElement('div'); el.className = 'rh-dim'; $('rhDims').appendChild(el); dimEls[k] = el; });
  let dimsOn = false;
  function setDims(on) { dimsOn = on; dimGroup.visible = on; $('rhDims').style.display = on ? 'block' : 'none'; positionDims(true); }
  const _p = new THREE.Vector3(), _d = new THREE.Vector3();
  function positionDims(force) {
    if (!dimsOn && !force) return;
    const w = window.innerWidth, h = window.innerHeight;
    api.camera.getWorldDirection(_d);
    dimDefs.forEach(([k, pos]) => {
      const el = dimEls[k]; el.textContent = tx().dim[k];
      _p.copy(pos).sub(api.camera.position);
      if (!dimsOn || _p.dot(_d) < 0.2) { el.style.visibility = 'hidden'; return; }
      _p.copy(pos).project(api.camera);
      if (_p.z > 1) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      const cx = Math.max(46, Math.min(w - 46, (_p.x * 0.5 + 0.5) * w)), cy = Math.max(70, Math.min(h - 70, (-_p.y * 0.5 + 0.5) * h));
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    });
  }

  // ---------- play (the animation) ----------
  const play = { on: false, t: 0, done: false };
  let captionIdx = -1;
  function setCaption(i) {
    captionIdx = i; const el = $('rhCaption');
    if (i < 0) { el.hidden = true; return; }
    el.hidden = false; el.textContent = tx().cap[i];
  }
  function closeDoors() { api.doors.forEach((d) => { if (d.open) api.toggleDoor(d); }); }
  function openDoors() { api.doors.forEach((d) => { if (!d.open) api.toggleDoor(d); }); }
  function hhmm(min) { const h = Math.floor(min / 60), m = Math.floor(min % 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
  let lastSunTick = -1;
  function startPlay() {
    closeSteps(true);
    setDims(false);
    api.setMode && api.mode !== 'orbit' && api.setMode('orbit', { keepCamera: true });
    closeDoors(); api.setTimePreset('summer', 'midday');
    goView('home', 0.9);
    beginBuild(0);
    play.on = true; play.done = false; play.t = 0; lastSunTick = -1;
    api.orbit.autoRotate = true; api.orbit.autoRotateSpeed = 1.1;
    document.body.classList.add('playing'); setCaption(0); syncPlayLabel(); showHelp(false);
  }
  function finishPlay(completed) {
    play.on = false; play.done = completed;
    api.orbit.autoRotate = false;
    endBuild();
    api.setTimePreset('summer', 'midday');
    if (!completed) closeDoors();
    document.body.classList.remove('playing');
    setCaption(completed ? 7 : -1);
    if (completed) setTimeout(() => { if (!play.on && captionIdx === 7) setCaption(-1); }, 4500);
    syncPlayLabel();
  }
  function syncPlayLabel() { const t = tx(); $('rhPlay').textContent = play.on ? t.stop : (play.done ? t.replay : t.play); }
  $('rhPlay').addEventListener('click', () => { if (play.on) finishPlay(false); else startPlay(); });
  api.canvas.addEventListener('pointerdown', () => { if (api.orbit.autoRotate) api.orbit.autoRotate = false; });

  function tickPlay(dt) {
    play.t += dt; const t = play.t;
    if (t < BUILD_END) {
      let v = 0;
      for (let s = 0; s < 6; s++) v = t >= STAGE_START[s] ? s + Math.min(1, (t - STAGE_START[s]) / STAGE_LEN[s]) : v;
      build.v = v; applyBuild(v);
      const idx = Math.min(5, Math.floor(STAGE_START.findIndex((st, i) => t < (STAGE_START[i + 1] ?? 1e9))));
      if (captionIdx !== idx) setCaption(idx);
    } else {
      if (build.active) { applyBuild(6); endBuild(); }
      if (t < SUN_END) {
        if (captionIdx !== 6) setCaption(6);
        const k = (t - BUILD_END) / (SUN_END - BUILD_END);
        const mins = 6.5 * 60 + k * 14 * 60;
        if (Math.floor(mins / 6) !== lastSunTick) { lastSunTick = Math.floor(mins / 6); api.applySun(SUN_DATE, hhmm(mins)); }
      } else {
        if (lastSunTick !== -99) { lastSunTick = -99; api.setTimePreset('summer', 'midday'); }
        if (captionIdx !== 7) setCaption(7);
        if (t >= DOORS_AT && !play._doors) { play._doors = true; openDoors(); }
        if (t >= PLAY_END) { play._doors = false; finishPlay(true); }
      }
    }
  }
  window.__rhTick = (dt) => { if (play.on) tickPlay(dt); positionDims(false); };

  // ---------- "How it's done" steps ----------
  let step = -1;
  function closeSteps(silent) {
    if (step < 0) return;
    step = -1; $('rhCard').hidden = true; document.body.classList.remove('steps');
    setDims(false); endBuild();
    if (api.structureOnly) api.setStructureOnly(false);
    if (api.roofOff) api.setRoofOff(false);
    if (!silent) goView('home', 0.9);
  }
  function renderStep() {
    if (step < 0) return;
    const t = tx(), s = t.steps[step];
    $('rhStepN').textContent = `${t.stepWord} ${step + 1} ${t.of} ${t.steps.length}`;
    $('rhStepT').textContent = s.t; $('rhStepP').textContent = s.p;
    $('rhNext').textContent = step === t.steps.length - 1 ? t.done : t.next;
    $('rhPrev').style.visibility = step === 0 ? 'hidden' : 'visible';
  }
  function openStep(n) {
    if (play.on) finishPlay(false);
    const first = step < 0; step = Math.max(0, Math.min(3, n));
    if (api.mode !== 'orbit') api.setMode('orbit', { keepCamera: true });
    $('rhCard').hidden = false; document.body.classList.add('steps'); setCaption(-1); showHelp(false);
    // scene state for the step
    if (api.roofOff) api.setRoofOff(false);
    if (api.structureOnly) api.setStructureOnly(false);
    if (step === 0) { beginBuild(1); setDims(true); goView('measured'); }
    else {
      setDims(false); endBuild();
      if (step === 1) { api.setStructureOnly(true); goView('designed'); }
      if (step === 2) { api.setRoofOff(true); goView('modelled'); }
      if (step === 3) { goView('alive'); }
    }
    renderStep(); void first;
  }
  $('rhHow').addEventListener('click', () => openStep(0));
  $('rhPrev').addEventListener('click', () => openStep(step - 1));
  $('rhNext').addEventListener('click', () => { if (step >= 3) closeSteps(false); else openStep(step + 1); });
  $('rhClose').addEventListener('click', () => closeSteps(false));

  // ---------- other controls ----------
  $('rhReset').addEventListener('click', () => {
    if (play.on) finishPlay(false);
    closeSteps(true); api.setRoofOff(false); api.setStructureOnly(false); api.setTimePreset('summer', 'midday'); closeDoors(); goView('home');
  });
  $('btnOrbit').addEventListener('click', () => { goView('home', 0, true); });
  $('btnWalk').addEventListener('click', () => { if (play.on) finishPlay(false); closeSteps(true); showHelp(true); });
  // manual layer buttons end the guided states
  ['btnRoofOff', 'btnStructure'].forEach((id) => $(id).addEventListener('click', () => { if (play.on) finishPlay(false); }));

  // ---------- help line ----------
  let helpTimer = 0;
  function showHelp(show) {
    const el = $('rhHelp'); clearTimeout(helpTimer);
    if (!show) { el.classList.remove('on'); return; }
    el.textContent = api.mode === 'walk' ? tx().helpWalk : tx().help; el.classList.add('on');
    helpTimer = setTimeout(() => el.classList.remove('on'), 7000);
  }

  // ---------- language from the showroom ----------
  window.addEventListener('message', (e) => {
    const d = e.data; if (!d || d.rh !== 'lang') return;
    lang = d.lang === 'pt' ? 'pt' : 'en'; applyLang();
  });
  window.addEventListener('resize', () => positionDims(true));

  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && window.parent !== window) window.parent.postMessage({ rh: 'close' }, location.origin); });
  applyLang(); showHelp(true);
  setDims(false);
  window.__rhEmbed = {
    play: startPlay, stop: () => finishPlay(false), state: () => ({ play: { ...play }, step, build: { ...build }, lang, caption: captionIdx }),
    openStep, closeSteps, goView, setLang: (l) => { lang = l === 'pt' ? 'pt' : 'en'; applyLang(); },
    cam: () => ({ d: api.camera.position.distanceTo(api.orbit.target), az: Math.atan2(api.camera.position.x - api.orbit.target.x, api.camera.position.z - api.orbit.target.z), mode: api.mode }),
    seek(t) { if (!play.on) startPlay(); play.t = t; }, stages: () => stages.map((a) => a.length),
  };
  document.body.classList.add('rh-ready');
}
