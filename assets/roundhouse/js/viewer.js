// Aperto Plaza: 3D viewer of the Roundhouse project. Geometry and cards come from tools/sync-roundhouse.mjs.
// Tap a part once: zoom + short card. Tap it (or the card) again: full details.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Geo, partText } from '../../../js/rooms/roundhouse-geo.js?v=0.9.12';
import { RH_INFO, RH_FACTS as F } from '../../../js/rooms/roundhouse-info.js?v=0.9.12';

const $ = (id) => document.getElementById(id);
const qs = new URLSearchParams(location.search);
let lang = qs.get('lang') === 'en' ? 'en' : 'pt';
const V = qs.get('v') || '0.9.12', FAST = qs.get('quality') === 'fast';
const num = (v, L) => (L === 'pt' ? String(v).replace('.', ',') : String(v));
const T = {
  en: {
    title: 'Roundhouse project', sub: 'A model for presentation, not for construction', loading: 'Loading the roundhouse…', fail: 'The roundhouse could not be loaded.',
    play: '▶ Play animation', stop: '■ Stop', replay: '↻ Play again', how: 'How it’s done', orbit: 'Orbit', walk: 'Walk inside', roof: 'Roof off', struct: 'Structure', found: 'Foundation', sun: 'Sun', reset: 'Reset',
    season: 'Season', day: 'Time of day', summer: 'Summer', winter: 'Winter', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', night: 'Night',
    leg: ['Posts', 'Beams', 'Purlins', 'Braces', 'Rafters', 'Wall frame', 'Steel joints'],
    help: 'Drag to turn · pinch to zoom · tap a beam, a steel joint or the foundation', helpWalk: 'Use the joystick (or W A S D) and drag to look · tap a beam or a joint',
    helpFound: 'Tap any part of the foundation', helpStruct: 'Tap a beam or a steel joint',
    cap: ['On site: the foundation and the floor.', 'The posts go up on their steel bases.', 'Beams, braces and steel joints.', 'The walls, windows and doors close the circle.', 'Furniture and fittings.', 'The green roof and the solar panels go on.', 'The sun crosses the house during the day.', 'The doors open. Ready to walk through.'],
    step: 'Step', of: 'of', prev: '‹ Back', next: 'Next ›', done: 'Done', close: '✕ Close', more: 'More details ›', less: 'Less',
    steps: [['Measured', 'It starts on the land. I measure the place and agree the main sizes with the client. Here: a round wall 10 m across and a ' + F.roofW + ' × ' + F.roofD + ' m roof on its own posts.'],
      ['Designed', 'The sizes become a design. A timber frame with steel joints carries the roof by itself, so the round wall only closes the space. Tap any beam or joint to see what it is.'],
      ['Modelled', 'Then I build the full 3D model to scale: walls, windows, doors, kitchen and furniture. With the roof off you can look straight into the rooms.'],
      ['Brought to life', 'Last, the model comes alive: see it go up piece by piece, watch the sun cross the house, and walk inside before anything is built.']],
    dim: ['⌀ 10 m wall', F.roofW + ' m roof', F.roofD + ' m', F.pitch + '° slope'],
  },
  pt: {
    title: 'Projeto casa redonda', sub: 'Um modelo para apresentação, não para construção', loading: 'A carregar a casa redonda…', fail: 'Não foi possível carregar a casa redonda.',
    play: '▶ Ver animação', stop: '■ Parar', replay: '↻ Ver outra vez', how: 'Como é feito', orbit: 'Orbitar', walk: 'Entrar', roof: 'Sem telhado', struct: 'Estrutura', found: 'Fundação', sun: 'Sol', reset: 'Repor',
    season: 'Estação', day: 'Hora do dia', summer: 'Verão', winter: 'Inverno', morning: 'Manhã', midday: 'Meio-dia', afternoon: 'Tarde', night: 'Noite',
    leg: ['Pilares', 'Vigas', 'Madres', 'Escoras', 'Barrotes', 'Paredes', 'Ligações de aço'],
    help: 'Arraste para rodar · belisque para ampliar · toque numa viga, numa ligação de aço ou na fundação', helpWalk: 'Use o manípulo (ou W A S D) e arraste para olhar · toque numa viga ou ligação',
    helpFound: 'Toque em qualquer parte da fundação', helpStruct: 'Toque numa viga ou numa ligação de aço',
    cap: ['No terreno: a fundação e o chão.', 'Erguem-se os pilares nas suas bases de aço.', 'Vigas, escoras e ligações de aço.', 'Paredes, janelas e portas fecham o círculo.', 'Móveis e equipamento.', 'Põem-se o telhado verde e os painéis solares.', 'O sol atravessa a casa ao longo do dia.', 'As portas abrem-se. Pronta a percorrer.'],
    step: 'Passo', of: 'de', prev: '‹ Voltar', next: 'Seguinte ›', done: 'Concluir', close: '✕ Fechar', more: 'Mais detalhes ›', less: 'Menos',
    steps: [['Medido', 'Começa no terreno. Meço o local e combino as medidas principais com o cliente. Aqui: uma parede redonda com 10 m de diâmetro e um telhado de ' + num(F.roofW, 'pt') + ' × ' + num(F.roofD, 'pt') + ' m sobre pilares próprios.'],
      ['Desenhado', 'As medidas tornam-se um desenho. Uma estrutura de madeira com ligações de aço segura o telhado sozinha, e a parede redonda só fecha o espaço. Toque numa viga ou ligação para ver o que é.'],
      ['Modelado', 'Depois construo o modelo 3D completo, à escala: paredes, janelas, portas, cozinha e móveis. Sem o telhado vê-se diretamente para dentro das divisões.'],
      ['Posto a viver', 'Por fim, o modelo ganha vida: veja-o crescer peça a peça, observe o sol a atravessar a casa e entre antes de ela ser construída.']],
    dim: ['parede ⌀ 10 m', 'telhado ' + num(F.roofW, 'pt') + ' m', num(F.roofD, 'pt') + ' m', 'inclinação ' + F.pitch + '°'],
  },
};
const tx = () => T[lang];
$('loading').textContent = tx().loading;

async function load() {
  const [a, b] = await Promise.all([fetch('data/model.json?v=' + V), fetch('data/model.bin?v=' + V)]);
  if (!a.ok || !b.ok) throw new Error('load');
  let buf = await b.arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return [await a.json(), buf];
}
load().then(([M, buf]) => start(M, buf)).catch((e) => { console.error(e); $('loading').textContent = tx().fail; });

function start(M, buf) {
  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, FAST ? 1 : 1.5));
  renderer.shadowMap.enabled = !FAST; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0xffffff, 60, 110);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.08, 160);
  const orbit = new OrbitControls(camera, canvas); orbit.enableDamping = true; orbit.dampingFactor = 0.12; orbit.minDistance = 0.6; orbit.maxDistance = 60; orbit.maxPolarAngle = Math.PI * 0.495;
  const amb = new THREE.AmbientLight(0xfff1e0, 0.7), hemi = new THREE.HemisphereLight(0xd6e6f6, 0x7a6a52, 1.0), fill = new THREE.DirectionalLight(0xfff2e0, 0.6), sun = new THREE.DirectionalLight(0xfff5e8, 1.6);
  fill.position.set(-6, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 5, far: 80, left: -14, right: 14, top: 14, bottom: -14 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const lamp = new THREE.PointLight(0xffc27a, 0, 11, 1.2); lamp.position.set(-1.5, 2.4, 0);
  scene.add(amb, hemi, fill, sun, lamp);

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let dirty = true; const redraw = (sh) => { dirty = true; if (sh) renderer.shadowMap.needsUpdate = true; };
  orbit.addEventListener('change', () => redraw());

  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), new THREE.MeshStandardMaterial({ color: 0x8a9a68, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; ground.receiveShadow = true; scene.add(ground);

  // ---------- materials ----------
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
  const mBase = std(), mDbl = std({ side: THREE.DoubleSide }), mSteel = std({ roughness: 0.38, metalness: 0.35 }), mSolar = std({ roughness: 0.3, metalness: 0.3 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0x7fb4c8, transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const mXray = new THREE.MeshStandardMaterial({ color: 0xcfd6de, transparent: true, opacity: 0.24, depthWrite: false, roughness: 0.4 });
  const mEdge = new THREE.LineBasicMaterial({ color: 0x2d3748, transparent: true, opacity: 0.6 });
  const mHi = new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff6a00, emissiveIntensity: 0.55, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mGhost = std({ transparent: true, opacity: 0.3, depthWrite: false });
  const mHiX = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.3, depthWrite: false });

  const items = [];   // { mesh, layer, stage, geo, part, glass, alt }
  const addItem = (mesh, o) => { mesh.castShadow = !o.glass && o.layer !== 'found' && o.layer !== 'floor'; mesh.receiveShadow = !o.glass; const it = { mesh, base: mesh.material, ...o }; mesh.userData.it = it; items.push(it); (o.parent || scene).add(mesh); return it; };

  // ---------- doors ----------
  const doors = M.doors.map((d) => { const D = { open: false, t: 0, leaves: [] };
    d.leaves.forEach((l) => { const g = new THREE.Group(), s = new THREE.Group(); g.position.fromArray(l.pos); g.quaternion.fromArray(l.q); g.add(s); (l.parent >= 0 ? D.leaves[l.parent].s : scene).add(g); D.leaves.push({ g, s, swing: l.swing }); });
    return D; });

  // ---------- baked shell ----------
  const LUT = new Float32Array(256); { const c = new THREE.Color(); for (let i = 0; i < 256; i++) LUT[i] = c.setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r; }
  const STAGE = { found: 0, plinth: 0, floor: 0, timber: 3, steel: 3, wall: 3, opening: 3, door: 3, furniture: 4, ceiling: 5, roof: 5, solar: 5 };
  for (const c of M.chunks) {
    const p = new Int16Array(buf, c.p, c.nv * 3), n = new Int8Array(buf, c.n, c.nv * 3), col = new Uint8Array(buf, c.c, c.nv * 3);
    const P = new Float32Array(p.length), C = new Float32Array(p.length); for (let i = 0; i < p.length; i++) { P[i] = p[i] / M.q; C[i] = LUT[col[i]]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(c.big ? new Uint32Array(buf, c.i, c.ni) : new Uint16Array(buf, c.i, c.ni), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, c.glass ? mGlass : c.layer === 'solar' ? mSolar : c.dbl ? mDbl : mBase);
    const o = { layer: c.layer, stage: STAGE[c.layer], glass: c.glass };
    if (c.layer === 'door') { o.door = doors[c.door]; o.parent = o.door.leaves[c.leaf].s; }
    if (c.part) { o.part = { k: c.part }; o.edge = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), mEdge); o.edge.visible = false; mesh.add(o.edge); }
    if (c.layer === 'roof' || c.layer === 'solar') o.part = { k: c.layer };
    addItem(mesh, o);
  }
  // rebar
  const rb = new Geo();
  for (const r of M.rebar) { rb.color(new THREE.Color().setRGB(r.c[0] / 255, r.c[1] / 255, r.c[2] / 255, THREE.SRGBColorSpace).toArray()); const a = new Int16Array(buf, r.o, r.n * 6);
    for (let i = 0; i < a.length; i += 6) rb.cyl([a[i] / M.q, a[i + 1] / M.q, a[i + 2] / M.q], [a[i + 3] / M.q, a[i + 4] / M.q, a[i + 5] / M.q], Math.max(r.r, 0.012), 4, false); }
  const rebar = new THREE.Mesh(rb.geometry(), std({ roughness: 0.5 })); rebar.visible = false; scene.add(rebar);

  // ---------- timber frame ----------
  const WOOD = [0xe6c48c, 0xa8653a, 0x7c4a2c];
  const LEG = [0xc56a2d, 0xe8b63a, 0x2a9d8f, 0xe76f27, 0xd85a8a, 0x5b86c7, 0xd0d5d8];
  const legOf = (k) => ({ post: 0, beam: 1, purlin: 2, brace: 3, rafter: 4 })[k] ?? 5;
  const groups = new Map();
  for (const p of M.pieces) {
    const layer = p.k === 'fascia' ? 'edge' : p.h ? 'hidden' : 'frame';
    const stage = p.k === 'post' ? 1 : ['beam', 'purlin', 'brace', 'rafter'].includes(p.k) ? 2 : p.k === 'fascia' ? 5 : 3;
    const key = layer + stage; if (!groups.has(key)) groups.set(key, { layer, stage, g: new Geo(), alt: new Geo() });
    const G = groups.get(key); G.g.color(WOOD[p.m]); G.alt.color(LEG[legOf(p.k)]); G.g.begin();
    for (const s of p.s) { G.g.solid(s, { grow: -0.001 }); G.alt.solid(s, { grow: -0.001 }); } G.g.end(p);
  }
  for (const G of groups.values()) { const g = G.g.geometry(); const c0 = g.attributes.color, c1 = new THREE.Float32BufferAttribute(G.alt.C, 3);
    addItem(new THREE.Mesh(g, mBase), { layer: G.layer, stage: G.stage, geo: G.g, cols: [c0, c1] }); }
  const jg = [new Geo(), new Geo(), new Geo(), new Geo()];
  for (const j of M.joints) { const st = j.k === 'jBase' ? 1 : ['jAnchor', 'jStrap', 'jShed'].includes(j.k) ? 3 : 2; const g = jg[st]; g.color(0xb9c0c6); g.begin(); for (const s of j.s) g.solid(s, { seg: 6 }); g.end(j); j.v = V3(...j.c); }
  jg.forEach((g, st) => { if (g.count) addItem(new THREE.Mesh(g.geometry(), mSteel), { layer: 'joint', stage: st, geo: g }); });

  // ---------- view state ----------
  const S = { mode: 'orbit', roofOff: false, struct: false, found: false, build: -1 };
  const shown = (it) => { const L = it.layer;
    if (S.found) return L === 'found';
    if (S.struct) return ['frame', 'hidden', 'joint', 'found', 'timber', 'steel'].includes(L) || (L === 'edge' && !S.roofOff);
    if (L === 'hidden' || L === 'found') return false;
    if (S.roofOff && ['roof', 'solar', 'ceiling', 'edge'].includes(L)) return false;
    return true; };
  const DROP = [0.4, 1.6, 1.6, 0.8, 0.8, 2.2];
  function applyView() {
    for (const it of items) {
      let vis = shown(it), dy = 0;
      if (S.build >= 0) { const k = Math.min(1, Math.max(0, S.build - it.stage)); vis = vis && k > 0; dy = (1 - k) ** 3 * DROP[it.stage]; if (S.measure && it.layer === 'found') vis = true; }
      it.mesh.visible = vis; if (!it.door) it.mesh.position.y = dy;
      if (it.cols) { it.mesh.geometry.setAttribute('color', it.cols[S.struct ? 1 : 0]); it.mesh.material = S.struct && S.ghost ? mGhost : mBase; }
      if (it.edge) { it.mesh.material = S.found ? mXray : it.base; it.edge.visible = S.found; it.mesh.renderOrder = S.found ? 5 : 0; }
    }
    rebar.visible = S.found; ground.visible = !S.struct && !S.found;
    orbit.maxPolarAngle = S.struct || S.found ? Math.PI * 0.85 : Math.PI * 0.495;
    $('btnRoof').setAttribute('aria-pressed', S.roofOff); $('btnStruct').setAttribute('aria-pressed', S.struct); $('btnFound').setAttribute('aria-pressed', S.found);
    $('legend').hidden = !S.struct; redraw(true);
  }

  // ---------- sun ----------
  const TM = { season: 'summer', period: 'midday' };
  const cA = new THREE.Color(), cB = new THREE.Color();
  function setSun(u, season, night) {   // u: 0 sunrise .. 1 sunset
    const maxEl = season === 'winter' ? 0.47 : 1.25, el = Math.sin(Math.PI * u) * maxEl, span = season === 'winter' ? 1.05 : 2.0, az = (u - 0.5) * 2 * span;
    const day = night ? 0 : Math.min(1, Math.max(0.15, el / 0.4));
    if (night) sun.position.set(-14, 22, 12); else sun.position.set(-Math.sin(az) * Math.cos(el) * 40, Math.sin(Math.max(el, 0.08)) * 40, Math.cos(az) * Math.cos(el) * 40);
    sun.intensity = night ? 0.35 : 0.9 + 0.9 * day; sun.color.set(night ? 0xb8c8e8 : cA.set(0xffb070).lerp(cB.set(0xfff4e4), day));
    hemi.intensity = night ? 0.45 : 0.8 + 0.3 * day; amb.intensity = night ? 0.3 : 0.7; fill.intensity = night ? 0.15 : 0.6;
    lamp.intensity = night ? 14 : 0; mGlass.emissive.set(night ? 0x8a5a20 : 0x000000);
    if (night) cA.set(0x141c30); else cA.set(0xe8b48c).lerp(cB.set(0xbccde6), day);
    scene.background.copy(cA); scene.fog.color.copy(cA); redraw(true);
  }
  function setTime(season, period) { TM.season = season; TM.period = period; setSun({ morning: 0.2, midday: 0.5, afternoon: 0.8, night: 0.5 }[period], season, period === 'night');
    document.querySelectorAll('#timeMenu button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === season || b.dataset.k === period)); }

  // ---------- camera ----------
  let fly = null;
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  function flyTo(pos, tgt, dur = 0.9) { if (dur <= 0) { fly = null; camera.position.copy(pos); orbit.target.copy(tgt); orbit.enabled = S.mode === 'orbit'; orbit.update(); redraw(); return; }
    fly = { p0: camera.position.clone(), t0: orbit.target.clone(), p1: pos.clone(), t1: tgt.clone(), t: 0, dur }; orbit.enabled = false; }
  const portrait = () => camera.aspect < 1;
  function camFor(dir, tgt, ext) { const d = V3(dir[0], dir[1] * (portrait() ? 1.35 : 1), dir[2]).normalize(); const th = Math.tan(camera.fov * Math.PI / 360) * Math.min(camera.aspect, 1.5);
    return [tgt.clone().addScaledVector(d, Math.max(12, ext / 2 / th)), tgt]; }
  const cx = (M.roof.x0 + M.roof.x1) / 2;
  const VIEWS = { home: () => camFor([0.55, 0.62, 0.85], V3(cx, 1.4, 0.2), portrait() ? 20.5 : 19), measured: () => camFor([0.12, 1.0, 0.5], V3(cx, 0.4, 0), portrait() ? 21 : 18),
    designed: () => camFor([0.7, 0.45, 1.0], V3(cx, 1.8, 0), portrait() ? 20.5 : 17.5), modelled: () => camFor([0.45, 0.95, 0.8], V3(0.5, 0.8, 0.2), 14), found: () => camFor([0.5, 0.75, 0.9], V3(cx, -0.2, 0), portrait() ? 20 : 16.5) };
  const goView = (n, dur = 0.9) => { if (S.mode !== 'orbit') setMode('orbit'); const [p, t] = VIEWS[n](); flyTo(p, t, dur); };

  // ---------- walking ----------
  const G = M.walk, bits = Uint8Array.from(atob(G.bits), (c) => c.charCodeAt(0));
  const free = (x, z) => { const i = Math.round((x - G.x0) / G.step), j = Math.round((z - G.z0) / G.step); if (i < 0 || j < 0 || i >= G.nx || j >= G.nz) return false; const k = j * G.nx + i; return !!(bits[k >> 3] & (1 << (k & 7))); };
  const WALK0 = free(-3.2, 1.5) ? [-3.2, 1.5, 0.9] : G.start;
  const Wk = { x: 0, z: 0, yaw: 0, pitch: 0 }; const keys = {}; const joy = { x: 0, y: 0, id: null };
  function placeWalk() { camera.position.set(Wk.x, 1.65, Wk.z); camera.lookAt(Wk.x + Math.sin(Wk.yaw) * Math.cos(Wk.pitch), 1.65 + Math.sin(Wk.pitch), Wk.z - Math.cos(Wk.yaw) * Math.cos(Wk.pitch)); redraw(); }
  function setMode(m) {
    S.mode = m; document.body.classList.toggle('walk', m === 'walk'); $('btnOrbit').setAttribute('aria-pressed', m === 'orbit'); $('btnWalk').setAttribute('aria-pressed', m === 'walk');
    fly = null; orbit.enabled = m === 'orbit';
    if (m === 'walk') { Object.assign(Wk, { x: WALK0[0], z: WALK0[1], yaw: WALK0[2], pitch: -0.05 }); doors.forEach((d) => { d.open = true; }); placeWalk(); }
    measureDock(); redraw();
  }

  // ---------- selection ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let sel = null, hi = null, back = null;
  const foundAt = (p) => {   // which foundation part lies under a point on the visible plinth
    let best = null, bd = 1e9; const r = new THREE.Raycaster(V3(p.x, 3, p.z), V3(0, -1, 0));
    for (const it of items) { if (it.layer !== 'found') continue; const h = ray.intersectObject(it.mesh, false)[0] || r.intersectObject(it.mesh, false)[0]; if (h && h.distance < bd) { bd = h.distance; best = it; } }
    if (!best) { for (const it of items) { if (it.layer !== 'found') continue; const d = it.mesh.geometry.boundingBox.distanceToPoint(p); if (d < bd) { bd = d; best = it; } } }
    return best;
  };
  function pick(x, y) {
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const list = items.filter((it) => it.mesh.visible && !it.glass).map((it) => it.mesh);
    const h = ray.intersectObjects(list, false)[0];
    // small joints are hard to hit with a finger: accept a near miss
    if (!h || h.object.userData.it.geo) {
      let best = null, bs = 1e9; const tol = Math.max(0.1, Math.min(0.3, (h ? h.distance : 10) * 0.018));
      for (const j of M.joints) { if (!h && !S.struct) break; if (j.k === 'jAnchor' && !S.struct) continue; const d = ray.ray.distanceToPoint(j.v); if (d > tol) continue;
        const along = j.v.distanceTo(ray.ray.origin); if (h && along > h.distance + 0.25) continue; if (d + along * 0.01 < bs) { bs = d + along * 0.01; best = j; } }
      if (best && !(h && h.object.userData.it.layer === 'joint')) { const it = items.find((i) => i.layer === 'joint' && i.mesh.visible && i.geo.parts.some((q) => q.part === best)); if (it) return { it, ref: it.geo.parts.find((q) => q.part === best), part: best, point: best.v.clone() }; }
    }
    if (!h) return null; const it = h.object.userData.it;
    if (it.door) return { door: it.door };
    if (it.geo) { const ref = it.geo.partAt(h.faceIndex); return ref && { it, ref, part: ref.part, point: h.point.clone() }; }
    if (it.part) return { it, part: it.part, point: h.point.clone() };
    if (it.layer === 'plinth') { const f = foundAt(h.point); return f && { it: f, part: f.part, point: h.point.clone(), plinth: true }; }
    return null;
  }
  const same = (a, b) => a && b && a.part === b.part;
  function clearSel(restore) {
    if (!sel) return; sel = null; if (S.ghost) { S.ghost = false; applyView(); } if (hi) { scene.remove(hi); if (hi.userData.own) hi.geometry.dispose(); hi = null; }
    $('partCard').hidden = true; document.body.classList.remove('sel');
    if (restore && back && S.mode === 'orbit') flyTo(back[0], back[1], 0.7); back = null; redraw();
  }
  function renderSel() {
    if (!sel) return; const t = partText(RH_INFO, sel.part, lang), u = tx();
    $('pcK').textContent = t.cat; $('pcT').textContent = t.title; $('pcP').textContent = t.short;
    const more = $('pcMore'); more.hidden = !sel.full; more.textContent = '';
    if (sel.full) { const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
      if (t.facts.length) { const f = el('div', '', 'facts'); t.facts.forEach((x) => f.appendChild(el('div', x))); more.appendChild(f); }
      more.appendChild(el('h3', t.head)); const ul = el('ul'); t.list.forEach((x) => ul.appendChild(el('li', x))); more.appendChild(ul); }
    $('pcOpen').textContent = sel.full ? u.less : u.more; $('pcClose').textContent = u.close;
  }
  function select(h, instant) {
    const keep = back || (S.mode === 'orbit' ? [camera.position.clone(), orbit.target.clone()] : null);
    clearSel(false); closeMenu(); help(''); sel = h; sel.full = false; back = keep;
    const cat = RH_INFO[h.part.k].cat;
    if (cat === 'joint' && S.struct) { S.ghost = true; applyView(); }   // see the joint through the timber
    if (!h.plinth && cat !== 'roof') { const g = h.ref ? h.it.geo.slice(h.ref) : h.it.mesh.geometry; hi = new THREE.Mesh(g, cat === 'found' ? mHiX : mHi); hi.userData.own = !!h.ref; hi.renderOrder = 6; scene.add(hi); }
    $('partCard').hidden = false; document.body.classList.add('sel'); renderSel(); redraw();
    if (S.mode !== 'orbit') return;
    let tgt = h.point.clone(), dist = 3.2;
    if (cat === 'joint') { tgt = h.part.v.clone(); dist = h.part.k === 'jSaddle' ? 2.3 : 1.7; }
    else if (cat === 'beam') { const b = hi.geometry.boundingBox, c = b.getCenter(V3()), sz = b.getSize(V3()).length(); tgt.lerp(c, sz < 4 ? 0.8 : 0.3); dist = Math.min(6, Math.max(2.4, sz * 1.1)); }
    else if (cat === 'found') dist = h.part.k === 'F1' ? 7 : 4.5; else dist = 9;
    if (portrait()) dist *= 1.35;
    const dir = camera.position.clone().sub(tgt).normalize();
    if (cat === 'joint' && tgt.y > 1.5 && !S.struct) dir.y = Math.min(dir.y, 0.05);   // stay under the roof edge
    if (!S.struct && !S.found) dir.y = Math.max(dir.y, cat === 'joint' && tgt.y > 1.5 ? -0.25 : 0.12);
    dir.normalize();
    const pos = tgt.clone().addScaledVector(dir, dist); if (!S.struct && !S.found) pos.y = Math.max(pos.y, 0.5);
    if (portrait()) { const up = V3(0, 1, 0).cross(dir).cross(dir).normalize().multiplyScalar(-dist * 0.16); pos.add(up); tgt.add(up); }   // keep the part above the card
    flyTo(pos, tgt, instant ? 0 : 0.8);
  }
  function tap(x, y) {
    if (play.on) return; closeMenu();
    const h = pick(x, y);
    if (h && h.door) { if (S.mode === 'orbit') h.door.open = !h.door.open; clearSel(false); return; }
    if (h && step >= 0) { step = -1; $('rhCard').hidden = true; document.body.classList.remove('steps'); S.build = -1; S.measure = false; setDims(false); applyView(); }
    if (h) { if (same(h, sel)) { sel.full = true; renderSel(); } else select(h); }
    else clearSel(true);
  }
  $('pcOpen').onclick = () => { if (sel) { sel.full = !sel.full; renderSel(); } };
  $('pcClose').onclick = () => clearSel(true);
  $('partCard').onclick = (e) => { if (sel && !sel.full && !e.target.closest('button')) { sel.full = true; renderSel(); } };

  // ---------- input ----------
  let down = null, nPtr = 0;
  canvas.addEventListener('pointerdown', (e) => { nPtr++; orbit.autoRotate = false; down = nPtr === 1 ? { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false } : null; if (S.mode === 'walk') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!down) return; if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    if (S.mode === 'walk' && down.moved) { Wk.yaw -= (e.clientX - down.lx) * 0.005; Wk.pitch = Math.max(-1.2, Math.min(1.2, Wk.pitch + (e.clientY - down.ly) * 0.005)); placeWalk(); } down.lx = e.clientX; down.ly = e.clientY; });
  const up = (e) => { nPtr = Math.max(0, nPtr - 1); if (e.type === 'pointerup' && down && !down.moved && performance.now() - down.t < 700) tap(e.clientX, e.clientY); down = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const J = $('joy'), knob = J.firstElementChild;
  const jm = (e) => { const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 45, y = (e.clientY - r.top - r.height / 2) / 45; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; knob.style.transform = 'translate(' + x * 36 + 'px,' + y * 36 + 'px)'; };
  J.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; J.setPointerCapture(e.pointerId); jm(e); });
  J.addEventListener('pointermove', (e) => { if (joy.id === e.pointerId) jm(e); });
  const je = () => { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; }; J.addEventListener('pointerup', je); J.addEventListener('pointercancel', je);
  addEventListener('keydown', (e) => { keys[e.code] = true; if (e.key === 'Escape') { if (sel) clearSel(true); else if (parent !== window) parent.postMessage({ rh: 'close' }, location.origin); } });
  addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // ---------- dimensions ----------
  const dims = new THREE.Group(); dims.visible = false; scene.add(dims);
  const lm = new THREE.LineBasicMaterial({ color: 0xffd27a, depthTest: false, transparent: true });
  const line = (pts, loop) => { const g = new THREE.BufferGeometry().setFromPoints(pts); const l = loop ? new THREE.LineLoop(g, lm) : new THREE.Line(g, lm); l.renderOrder = 20; dims.add(l); };
  line([...Array(96)].map((_, i) => V3(Math.cos(i / 48 * Math.PI) * 5, 0.5, Math.sin(i / 48 * Math.PI) * 5)), true); line([V3(-5, 0.5, 0), V3(5, 0.5, 0)]);
  const R = M.roof, ry = (z) => M.cover0 - z * M.tan;
  line([V3(R.x0, ry(R.z1), R.z1), V3(R.x1, ry(R.z1), R.z1), V3(R.x1, ry(R.z0), R.z0), V3(R.x0, ry(R.z0), R.z0)], true);
  const dimEls = [V3(0, 0.5, 0), V3(cx, ry(R.z1), R.z1), V3(R.x1, ry(0), 0), V3(R.x0, ry(0), 0)].map((p) => { const e = document.createElement('div'); e.className = 'rh-dim'; $('rhDims').appendChild(e); return [e, p]; });
  $('rhDims').hidden = true;
  function setDims(on) { dims.visible = on; $('rhDims').hidden = !on; redraw(); }
  const _p = V3();
  function placeDims() { if (!dims.visible) return; for (const [e, p] of dimEls) { _p.copy(p).project(camera); const w = e.offsetWidth / 2 + 4; e.style.transform = 'translate(' + Math.max(w, Math.min(innerWidth - w, (_p.x * 0.5 + 0.5) * innerWidth)) + 'px,' + (-_p.y * 0.5 + 0.5) * innerHeight + 'px) translate(-50%,-50%)'; } }

  // ---------- animation + steps ----------
  const LEN = [2.2, 2.4, 3.0, 2.8, 1.8, 2.6], END = LEN.reduce((a, b) => a + b), SUN = END + 8;
  const play = { on: false, t: 0, done: false }; let cap = -1, step = -1, helpT = 0;
  const caption = (i) => { cap = i; $('rhCaption').hidden = i < 0; if (i >= 0) $('rhCaption').textContent = tx().cap[i]; };
  const playLbl = () => { $('rhPlay').textContent = play.on ? tx().stop : play.done ? tx().replay : tx().play; };
  function help(k) { clearTimeout(helpT); const e = $('rhHelp'); if (!k) { e.classList.remove('on'); return; } e.textContent = tx()[k]; e.style.top = S.struct ? 'auto' : ''; e.style.bottom = S.struct ? 'calc(var(--dock) + 18px)' : ''; e.classList.add('on'); helpT = setTimeout(() => e.classList.remove('on'), 6000); }
  function closeMenu() { $('timeMenu').hidden = true; $('btnSun').setAttribute('aria-pressed', false); }
  function resetState() { clearSel(false); closeMenu(); play.on = false; orbit.autoRotate = false; step = -1; $('rhCard').hidden = true; document.body.classList.remove('steps'); Object.assign(S, { roofOff: false, struct: false, found: false, build: -1, measure: false }); setDims(false); caption(-1); playLbl(); }
  function startPlay() { resetState(); doors.forEach((d) => { d.open = false; }); setTime('summer', 'midday'); goView('home'); play.on = true; play.done = false; play.t = 0; S.build = 0; orbit.autoRotate = true; orbit.autoRotateSpeed = 1.1; help(''); applyView(); caption(0); playLbl(); }
  function stopPlay(ok) { resetState(); play.done = ok; setTime('summer', 'midday'); if (!ok) doors.forEach((d) => { d.open = false; }); applyView(); playLbl(); if (ok) { caption(7); setTimeout(() => { if (!play.on && cap === 7) caption(-1); }, 4500); } }
  function tickPlay(dt) { play.t += dt; const t = play.t;
    if (t < END) { let a = 0, i = 0; while (t > a + LEN[i]) a += LEN[i++]; S.build = i + (t - a) / LEN[i]; if (cap !== i) caption(i); applyView(); return; }
    if (S.build >= 0) { S.build = -1; applyView(); }
    if (t < SUN) { if (cap !== 6) caption(6); setSun(0.06 + 0.88 * (t - END) / (SUN - END), 'summer'); return; }
    if (cap !== 7) { caption(7); setTime('summer', 'midday'); doors.forEach((d) => { d.open = true; }); }
    if (t > SUN + 4) stopPlay(true); }
  function renderStep() { if (step < 0) return; const u = tx(); $('rhStepN').textContent = u.step + ' ' + (step + 1) + ' ' + u.of + ' 4'; $('rhStepT').textContent = u.steps[step][0]; $('rhStepP').textContent = u.steps[step][1]; $('rhNext').textContent = step === 3 ? u.done : u.next; $('rhPrev').style.visibility = step ? 'visible' : 'hidden'; }
  function openStep(n) { resetState(); help(''); step = n; $('rhCard').hidden = false; document.body.classList.add('steps');
    if (n === 0) { S.build = 1; S.measure = true; setDims(true); } if (n === 1) S.struct = true; if (n === 2) S.roofOff = true;
    applyView(); goView(['measured', 'designed', 'modelled', 'home'][n]); renderStep(); }
  const closeSteps = () => { resetState(); applyView(); goView('home'); };

  // ---------- buttons ----------
  $('rhPlay').onclick = () => (play.on ? stopPlay(false) : startPlay());
  $('rhHow').onclick = () => openStep(0); $('rhPrev').onclick = () => openStep(Math.max(0, step - 1)); $('rhNext').onclick = () => (step >= 3 ? closeSteps() : openStep(step + 1)); $('rhClose').onclick = closeSteps;
  $('btnOrbit').onclick = () => { if (S.mode === 'walk') { clearSel(false); goView('home', 0); } };
  $('btnWalk').onclick = () => { if (S.mode === 'walk') return; resetState(); applyView(); setMode('walk'); help('helpWalk'); };
  $('btnRoof').onclick = () => { if (play.on) stopPlay(false); if (S.found) { S.found = false; goView('home'); } S.roofOff = !S.roofOff; applyView(); };
  $('btnStruct').onclick = () => { if (play.on) stopPlay(false); const was = S.found; S.found = false; S.struct = !S.struct; applyView(); if (was) goView('home'); help(S.struct ? 'helpStruct' : ''); };
  $('btnFound').onclick = () => { if (play.on) stopPlay(false); S.struct = false; S.roofOff = false; S.found = !S.found; applyView(); goView(S.found ? 'found' : 'home'); help(S.found ? 'helpFound' : ''); };
  $('btnSun').onclick = () => { if (play.on) stopPlay(false); const on = $('timeMenu').hidden; $('timeMenu').hidden = !on; $('btnSun').setAttribute('aria-pressed', on); };
  $('rhReset').onclick = () => { resetState(); doors.forEach((d) => { d.open = false; }); setTime('summer', 'midday'); applyView(); goView('home'); };
  for (const [id, ks] of [['segSeason', ['summer', 'winter']], ['segDay', ['morning', 'midday', 'afternoon', 'night']]]) for (const k of ks) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.onclick = () => (id === 'segSeason' ? setTime(k, TM.period) : setTime(TM.season, k)); $(id).appendChild(b); }

  function measureDock() { const h = $('rhDock').offsetHeight; if (h) document.documentElement.style.setProperty('--dock', h + 'px'); }
  function applyLang() { const u = tx(); document.documentElement.lang = lang; document.title = u.title + ' · Aperto Plaza';
    const set = { rhT1: u.title, rhT2: u.sub, rhHow: u.how, btnOrbit: u.orbit, btnWalk: u.walk, btnRoof: u.roof, btnStruct: u.struct, btnFound: u.found, btnSun: u.sun, rhReset: u.reset, lSeason: u.season, lDay: u.day, rhPrev: u.prev, rhClose: u.close };
    for (const k in set) $(k).textContent = set[k];
    document.querySelectorAll('#timeMenu button').forEach((b) => { b.textContent = u[b.dataset.k]; });
    $('legend').innerHTML = u.leg.map((l, i) => '<div><i style="background:#' + LEG[i].toString(16).padStart(6, '0') + '"></i>' + l + '</div>').join('');
    dimEls.forEach(([e], i) => { e.textContent = u.dim[i]; }); playLbl(); caption(cap); renderStep(); renderSel(); measureDock(); redraw(); }
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.rh === 'lang') { lang = e.data.lang === 'en' ? 'en' : 'pt'; applyLang(); } });
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); measureDock(); redraw(); }
  addEventListener('resize', resize);

  // ---------- loop ----------
  const Y = V3(0, 1, 0); let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (play.on) tickPlay(dt);
    for (const d of doors) { const g = d.open ? 1 : 0; if (d.t !== g) { d.t = g > d.t ? Math.min(1, d.t + dt * 1.6) : Math.max(0, d.t - dt * 1.6); for (const l of d.leaves) l.s.quaternion.setFromAxisAngle(Y, l.swing * ease(d.t)); redraw(true); } }
    if (S.mode === 'walk') {
      const f = -joy.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = joy.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), r = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
      if (f || s || r) { Wk.yaw += r * dt * 1.8; const sp = 2.2 * dt, dx = (Math.sin(Wk.yaw) * f + Math.cos(Wk.yaw) * s) * sp, dz = (-Math.cos(Wk.yaw) * f + Math.sin(Wk.yaw) * s) * sp;
        if (free(Wk.x + dx, Wk.z)) Wk.x += dx; if (free(Wk.x, Wk.z + dz)) Wk.z += dz; placeWalk(); }
    } else if (fly) { fly.t = Math.min(1, fly.t + dt / fly.dur); const k = ease(fly.t); camera.position.lerpVectors(fly.p0, fly.p1, k); orbit.target.lerpVectors(fly.t0, fly.t1, k); camera.lookAt(orbit.target); if (fly.t >= 1) { fly = null; orbit.enabled = true; orbit.update(); } dirty = true; }
    else orbit.update(dt);
    if (dirty) { dirty = false; renderer.render(scene, camera); placeDims(); }
  }
  resize(); applyLang(); setTime('summer', 'midday'); applyView(); goView('home', 0);
  document.body.classList.add('ready'); measureDock(); help('help'); requestAnimationFrame(frame);

  // test hooks
  const screen = (p) => { camera.updateMatrixWorld(); const q = p.clone().project(camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; };
  window.__rh = { S, camera, orbit, items, M, pick, tap, select, clearSel, setTime, setMode, startPlay, stopPlay, openStep, closeSteps, applyView,
    view: (n) => goView(n, 0), cam: (p, t) => flyTo(V3(...p), V3(...t), 0), settle: () => { if (fly) flyTo(fly.p1, fly.t1, 0); },
    sel: () => sel && { k: sel.part.k, full: sel.full, title: $('pcT').textContent }, screen: (p) => screen(V3(...p)),
    find(k) {   // a screen point where part kind k can be tapped
      for (let r = 0; r < 1; r += 0.04) for (let a = 0; a < 6.28; a += 0.3) { const x = innerWidth * (0.5 + 0.48 * r * Math.cos(a)), y = innerHeight * (0.5 + 0.4 * r * Math.sin(a)); const h = pick(x, y); if (h && h.part && h.part.k === k) return [x, y]; if (!r) break; } return null; },
    walk: (x, z, yaw, pitch = 0) => { Object.assign(Wk, { x, z, yaw, pitch }); placeWalk(); }, free, calls: () => renderer.info.render.calls, seek: (t) => { if (!play.on) startPlay(); play.t = t; } };
}
