// v0.4 process stories: 365 Days (seasonal time-lapse), Workshop (mechanical unfolding), Digger work (ground morph).
import * as THREE from 'three';
import * as Art from './art.js?v=0.8.9';
import { clamp, sm, seg, V, lerp, stepT, back, mat, bxm, cvs, plane, show, figure, stage, keyPath, tight } from './storykit.js?v=0.8.9';
// =============== 365 DAYS: a year in half a minute ===============
export const DAYS_CAPS = [
  { t: 0.6, en: 'Most of what we need still comes through shops.', pt: 'A maior parte do que precisamos ainda vem das lojas.' },
  { t: 5.0, en: 'Day one begins on the eleventh of December.', pt: 'O dia um começa a onze de dezembro.' },
  { t: 10.5, en: 'Day by day, the dependence fades away.', pt: 'Dia após dia, a dependência desvanece-se.' },
  { t: 17.0, en: 'We grow food, keep animals, and tend this land.', pt: 'Cultivamos comida, criamos animais e cuidamos desta terra.' },
  { t: 23.0, en: 'Known food and simple living bring better health.', pt: 'Comida conhecida e vida simples trazem melhor saúde.' },
  { t: 28.5, en: 'Freedom is having choices. Abundance is creating possibilities.', pt: 'Liberdade é ter escolhas. Abundância é criar possibilidades.' },
];
export function createDaysStory(W) {
  const DUR = 34, root = new THREE.Group(); W.scene.add(root); root.visible = false; let L = 'pt';
  const cc = cvs(1024, 340), counter = plane(cc, 2.2, 0.73); counter.position.set(15.5, 3.3, -6.4); counter.rotation.y = -Math.PI / 2; root.add(counter);
  const DAY1 = Date.UTC(2026, 11, 11); // 11 December 2026, Day 1
  const MO_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MO_PT = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const dateOf = (d) => {
    const dt = new Date(DAY1 + (Math.max(1, d) - 1) * 86400000);
    const n = dt.getUTCDate(), m = dt.getUTCMonth(), y = dt.getUTCFullYear();
    return L === 'pt' ? (n + ' de ' + MO_PT[m] + ' de ' + y) : (n + ' ' + MO_EN[m] + ' ' + y);
  };
  let lastDay = -1;
  const drawCounter = (d) => { const k = L + d; if (k === lastDay) return; lastDay = k; const x = cc.x; x.clearRect(0, 0, 1024, 340); x.fillStyle = 'rgba(16,22,30,.82)'; x.beginPath(); x.roundRect(8, 8, 1008, 324, 40); x.fill(); x.strokeStyle = '#d9a35a'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#ffd38a'; x.font = '700 150px Georgia, serif'; x.textAlign = 'center'; x.fillText((L === 'pt' ? 'DIA ' : 'DAY ') + String(d).padStart(3, '0'), 512, 190); x.fillStyle = '#c9b79a'; x.font = '44px sans-serif'; x.fillText(dateOf(d), 512, 270); cc.t.needsUpdate = true; };
  // hanging weight (dependence)
  const wt = new THREE.Group(); root.add(wt); const wm = mat(0x2b2e31, { roughness: 0.5, metalness: 0.5 }); const wbody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.34, 6), wm); wt.add(wbody); const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 6), W.M.char); root.add(rope);
  // stations
  const ST = [[12.3, -8.75], [15.7, -8.75], [19.0, -8.75], [12.3, -4.35], [15.7, -4.35], [19.0, -4.35]], SC = [0x6fcf6a, 0x9be28a, 0x6fb4ff, 0xffd24a, 0xd9a35a, 0xff8aa8];
  const NAMES = { en: ['Food', 'Plants', 'Water', 'Energy', 'Skills', 'Community'], pt: ['Comida', 'Plantas', 'Água', 'Energia', 'Saberes', 'Comunidade'] };
  const orbs = ST.map(([x, z], i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: SC[i], transparent: true })); o.position.set(x, 1.45, z); root.add(o); const c = cvs(300, 90), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.t, transparent: true, depthTest: false })); s.scale.set(0.95, 0.285, 1); s.position.set(x, 1.85, z); s.renderOrder = 5; root.add(s); const l = new THREE.PointLight(SC[i], 0, 3.2, 1.6); l.position.set(x, 1.5, z); root.add(l); return { o, s, c, l }; });
  const drawStations = () => orbs.forEach(({ c }, i) => { const x = c.x; x.clearRect(0, 0, 300, 90); x.fillStyle = 'rgba(16,22,30,.85)'; x.beginPath(); x.roundRect(4, 6, 292, 78, 22); x.fill(); x.fillStyle = '#f4efe6'; x.font = '700 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(NAMES[L][i], 150, 48, 280); c.t.needsUpdate = true; });
  // ladder rung glow
  const rungs = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.98, 10), new THREE.MeshBasicMaterial({ color: 0x4a3a20 })); m.rotation.x = Math.PI / 2; m.position.set(20.76, 0.6 + i * 0.62, -6.0); root.add(m); const l = new THREE.PointLight(0xffc060, 0, 2.5, 1.6); l.position.set(20.3, 0.6 + i * 0.62, -6.0); root.add(l); return { m, l }; });
  // growing plants on the beds
  const pl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), W.M.leaf, 36), pd = new THREE.Object3D(), PP = []; for (let b = 0; b < 3; b++) for (let k = 0; k < 6; k++) [-8.75, -4.35].forEach((z, zi) => { if (PP.length < 36) PP.push([11.6 + b * 3.4 + k * 0.34, 0.66, z + ((k * 7 + b) % 3 - 1) * 0.15, 0.1 + (k % 3) * 0.04]); }); root.add(pl);
  // sun orb + season light + seeds
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe8a0).multiplyScalar(1.8) })); root.add(sun);
  const sl = new THREE.PointLight(0xffc87a, 0, 16, 1.2); sl.position.set(15.5, 3.7, -6.4); root.add(sl);
  const SEA = [[0, 0xffc87a], [8, 0xff9a4a], [14, 0x9fbfff], [20, 0xa8e08a], [26, 0xffd890], [34, 0xffc87a]]; const c1 = new THREE.Color(), c2 = new THREE.Color();
  const NS = 140, sp = new Float32Array(NS * 3), sph = Array.from({ length: NS }, (_, i) => [9.8 + (i * 37 % 100) * 0.105, ((i * 13) % 100) / 100, -9.6 + (i * 17 % 60) * 0.1]); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const seeds = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffe9a8, size: 0.07, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); seeds.frustumCulled = false; root.add(seeds);
  function setLang(l) { L = l; lastDay = -1; drawStations(); } setLang('pt');
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (!on) return;
    const day = T < 4 ? 1 : T < 28 ? 1 + Math.floor(364 * Math.pow(seg(T, 4, 28), 1.15)) : 365 + Math.floor((T - 28) * 2); drawCounter(day);
    // season light
    let i = 0; while (i < SEA.length - 2 && T > SEA[i + 1][0]) i++; c1.setHex(SEA[i][1]); c2.setHex(SEA[i + 1][1]); sl.color.copy(c1.lerp(c2, sm(seg(T, SEA[i][0], SEA[i + 1][0])))); sl.intensity = 16 * sm(seg(T, 0, 1.5));
    const sa = Math.PI * (1 - ((T * 0.55) % 1)); sun.visible = T > 2 && T < 30; sun.position.set(15.5 + Math.cos(sa) * 5, 1.5 + Math.sin(sa) * 2.5, -6.4); sun.material.color.copy(sl.color).multiplyScalar(1.8);
    // weight grows lighter
    const wk = sm(seg(T, 5, 16)), ropeLen = lerp(1.5, 0.5, wk), wsz = lerp(1, 0.38, wk); rope.scale.y = ropeLen; rope.position.set(13.2, 4.4 - ropeLen / 2, -6.4); wt.position.set(13.2, 4.4 - ropeLen - 0.17 * wsz, -6.4); wt.scale.setScalar(wsz); wbody.material.color.setHex(0x2b2e31).lerp(c2.setHex(0xe8dcc0), wk * 0.7);
    // stations glow in turn
    orbs.forEach(({ o, s, l }, k) => { const g = sm(seg(T, 10.5 + k * 0.9, 11.6 + k * 0.9)), f = g * (1 - 0.55 * sm(seg(T, 17, 18))); o.scale.setScalar(0.4 + 0.9 * g); o.material.opacity = 0.2 + 0.8 * g; s.visible = g > 0.05 && T < 24; s.material.opacity = g; l.intensity = 4 * f; });
    // ladder from the ground up
    rungs.forEach(({ m, l }, k) => { const g = sm(seg(T, 17.2 + k * 1.1, 18.2 + k * 1.1)); m.material.color.setHex(0x4a3a20).lerp(c2.setHex(0xffd36a).multiplyScalar(1.5), g); l.intensity = 3 * g; });
    // garden fills
    for (let k = 0; k < PP.length; k++) { const p = PP[k], g = sm(seg(T, 19 + (k % 6) * 0.5, 26 + (k % 6) * 0.4)); pd.position.set(p[0], p[1] + p[3] * g * 0.6, p[2]); pd.scale.setScalar(Math.max(0.001, p[3] * (0.3 + 1.2 * g))); pd.updateMatrix(); pl.setMatrixAt(k, pd.matrix); } pl.instanceMatrix.needsUpdate = true;
    // seeds of light
    seeds.visible = T > 8 && T < 30; for (let k = 0; k < NS; k++) { const q = sph[k], ph = ((T * 0.18 + q[1]) % 1); sp[k * 3] = q[0] + Math.sin(T * 0.5 + k) * 0.2; sp[k * 3 + 1] = 0.5 + ph * 3.4; sp[k * 3 + 2] = q[2]; } sg.attributes.position.needsUpdate = true;
  }
  const keys = [[0, [10.0, 1.7, -6.0], [15.5, 2.4, -6.5]], [5, [10.6, 1.7, -5.4], [14.2, 3.0, -6.4]], [10, [10.2, 1.9, -7.6], [16, 1.5, -8.2]], [16, [10.4, 1.7, -4.6], [17, 1.4, -4.4]], [18, [13.0, 1.8, -6.4], [20.8, 2.0, -6.0]], [24, [15.2, 1.9, -6.6], [20.8, 2.0, -6.0]], [29, [11.0, 2.0, -6.2], [16, 1.4, -6.4]], [34, [10.2, 1.8, -6.3], [15.5, 2, -6.4]]];
  return { dur: DUR, caps: DAYS_CAPS, apply, path: (T) => keyPath(keys, T), setLang, end() { root.visible = false; } };
}

const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
// =============== WORKSHOP: mechanical unfolding ===============
export const SHOP_CAPS = [
  { t: 0.6, en: 'Fire first. The metal begins to listen.', pt: 'Primeiro o fogo. O metal começa a ouvir.' },
  { t: 5.5, en: 'I heat it, hammer it, give it form.', pt: 'Aqueço, martelo, e dou-lhe forma.' },
  { t: 11.5, en: 'Copper, weld, or a piece from the forge.', pt: 'Cobre, solda, ou uma peça da forja.' },
  { t: 17.5, en: 'Separate parts fold into one thing.', pt: 'Peças soltas dobram-se numa só coisa.' },
  { t: 24.0, en: 'A detail made by hand, not only drawn.', pt: 'Um pormenor feito à mão, não só desenhado.' },
  { t: 29.5, en: 'What the office imagines, this workshop can make.', pt: 'O que o escritório imagina, a oficina faz.' },
];
export function createWorkshopStory(W) {
  const DUR = 35, { root, S } = stage(W, { x: 16.4, z: -24.0, rot: -Math.PI / 2, top: 0.9, color: 0x3a3f46 });
  const steel = new THREE.Color(0x8a9096), hotC = new THREE.Color(0xff8a2a); let L = 'pt';
  const glowT = new THREE.CanvasTexture(Art.glowTex()); glowT.colorSpace = THREE.SRGBColorSpace;
  const hot = (o) => new THREE.MeshStandardMaterial({ color: 0x8a9096, roughness: 0.45, metalness: 0.7, emissive: 0x000000, ...o });
  const setHeat = (m, h) => { m.emissive.setRGB(h * 1.3, h * 0.4, h * 0.05); m.color.copy(steel).lerp(hotC, h * 0.5); };
  // hearth + anvil
  const hearth = bxm(0.7, 0.14, 0.5, W.M.charInt); hearth.position.set(-0.85, 0.07, 0); S.add(hearth); const coals = bxm(0.5, 0.02, 0.3, new THREE.MeshBasicMaterial({ color: 0xff6a1a })); coals.position.set(-0.85, 0.15, 0); S.add(coals);
  const av = new THREE.Group(); av.position.set(-0.3, 0, 0); S.add(av); av.add(at(bxm(0.28, 0.22, 0.2, W.M.timberDark), 0, 0.11, 0)); av.add(at(bxm(0.38, 0.06, 0.14, W.M.steel), 0, 0.25, 0)); av.add(at(bxm(0.22, 0.04, 0.16, W.M.steel), 0, 0.3, 0));
  const hamm = new THREE.Group(); S.add(hamm); const hh = bxm(0.025, 0.4, 0.025, W.M.timberDark); hh.position.y = 0.2; hamm.add(hh); const hd = bxm(0.14, 0.06, 0.06, W.M.steel); hd.position.y = 0.4; hamm.add(hd);
  const billetM = hot(), billet = bxm(0.5, 0.07, 0.09, billetM); S.add(billet);
  const bglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff8a2a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); S.add(bglow);
  const bl = new THREE.PointLight(0xff8a2a, 0, 3.2, 1.6); S.add(bl);
  const sparks = new THREE.Group(); S.add(sparks); for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd070).multiplyScalar(2) })); sparks.add(s); }
  // beat 3: three paths
  const weld = new THREE.Group(); S.add(weld); weld.position.set(0.15, 0, 0.1); [-0.07, 0.07].forEach((x) => { const p = bxm(0.12, 0.012, 0.09, W.M.steel); p.position.set(x, 0.006, 0); weld.add(p); }); const arcS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0x9fd8ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); arcS.position.y = 0.04; arcS.scale.setScalar(0.3); weld.add(arcS);
  const cuf = new THREE.Group(); S.add(cuf); cuf.position.set(0.6, 0, 0.1); const cuH = new THREE.Group(); cuH.position.x = -0.06; cuf.add(cuH); const cuP = bxm(0.12, 0.012, 0.1, W.M.copper); cuP.position.set(0.06, 0.006, 0); cuH.add(cuP); const cuB = bxm(0.12, 0.012, 0.1, W.M.copper); cuB.position.set(-0.06, 0.006, 0); cuf.add(cuB);
  const lf = new THREE.Shape(); lf.moveTo(0, -0.12); lf.bezierCurveTo(0.1, -0.06, 0.1, 0.06, 0, 0.14); lf.bezierCurveTo(-0.1, 0.06, -0.1, -0.06, 0, -0.12); const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(lf, { depth: 0.012, bevelEnabled: false }), hot({ color: 0x4a4f55 })); leaf.rotation.x = -Math.PI / 2; leaf.position.set(0, 0.02, 0); const leafG = new THREE.Group(); S.add(leafG); leafG.add(leaf);
  // beat 4/5/6: the fitting (flat-pack -> bracket) + pin + bolts + outline
  const fitM = hot(), F = new THREE.Group(); S.add(F); const fp = (w, d, x, z) => { const m = bxm(w, 0.016, d, fitM); m.position.set(x, 0.008, z); return m; };
  const base = fp(0.26, 0.18, 0, 0); F.add(base); const hL = new THREE.Group(), hR = new THREE.Group(), hB = new THREE.Group(); hL.position.set(-0.13, 0.016, 0); hR.position.set(0.13, 0.016, 0); hB.position.set(0, 0.016, -0.09); F.add(hL, hR, hB);
  hL.add(fp(0.14, 0.18, -0.07, 0)); hR.add(fp(0.14, 0.18, 0.07, 0)); hB.add(fp(0.26, 0.12, 0, -0.06));
  const pinM = hot({ color: 0xb4693a, metalness: 0.9 }), pinC = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 10), W.M.copper); pinC.rotation.z = Math.PI / 2; F.add(pinC);
  const bolts = [[-0.09, -0.05], [0.09, -0.05], [-0.09, 0.05], [0.09, 0.05]].map(([x, z]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), W.M.steel); b.userData = { x, z }; F.add(b); return b; });
  const oc = cvs(420, 300), outline = plane(oc, 0.42, 0.3); outline.rotation.x = -Math.PI / 2; outline.position.set(0.25, 0.004, 0.42); S.add(outline);
  { const x = oc.x; x.fillStyle = 'rgba(16,40,70,.85)'; x.fillRect(0, 0, 420, 300); x.strokeStyle = '#cfe9ff'; x.lineWidth = 4; x.setLineDash([14, 8]); x.strokeRect(70, 70, 280, 160); x.beginPath(); x.moveTo(70, 150); x.lineTo(350, 150); x.stroke(); x.setLineDash([]); x.fillStyle = '#cfe9ff'; x.font = '700 26px sans-serif'; x.fillText('80 × 50', 150, 270); oc.t.needsUpdate = true; }
  function setLang(l) { L = l; } 
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (!on) return;
    const hRaw = sm(seg(T, 0.5, 5)); coals.material.color.setRGB(1, 0.3 + 0.3 * hRaw, 0.08); coals.scale.set(1, 1 + hRaw, 1);
    // billet life
    const move = sm(seg(T, 5, 6)); billet.position.set(lerp(-0.85, -0.3, move), 0.19 + (1 - 0) * 0 + 0.0 + move * 0.13 + Math.sin(move * Math.PI) * 0.15, 0); const hp = sm(seg(T, 6.4, 10.4)); billet.scale.set(1 + 0.5 * hp, 1 - 0.65 * hp, 1 + 1.4 * hp);
    let heat = hRaw * 0.95; if (T > 6) heat = lerp(0.95, 0.45, hp); setHeat(billetM, heat); billet.visible = T < 11.6; const bs = 1 - sm(seg(T, 10.6, 11.6)); billet.scale.multiplyScalar(Math.max(0.001, bs));
    bglow.visible = billet.visible; bglow.position.copy(billet.position); bglow.scale.setScalar(0.1 + heat * 0.7); bglow.material.opacity = heat; bl.position.copy(billet.position).add(V(0, 0.3, 0.2)); bl.intensity = heat * 3;
    // hammer: short stepped strikes
    const ph = ((T - 6.4) / 0.55) % 1, striking = T > 6.4 && T < 10.6; const ph2 = Math.floor(ph * 8) / 8; hamm.visible = T > 5.8 && T < 11; hamm.position.set(0.1, 0.3, 0.0); hamm.rotation.set(0, 0, striking ? lerp(1.45, 0.5, ph2 < 0.5 ? 1 - ph2 * 2 : (ph2 - 0.5) * 2) : 0.5);
    sparks.visible = striking && ph < 0.25; sparks.children.forEach((s, i) => { const a = i * 0.8 + Math.floor((T - 6.4) / 0.55) * 1.7; const r = ph * 0.9; s.position.set(-0.3 + Math.cos(a) * r * 0.5, 0.36 + Math.sin(ph * 12 + i) * 0.1 + r * 0.2, Math.sin(a) * r * 0.4); });
    // beat 3 three paths
    const q = (a) => back(seg(T, a, a + 0.7)) * (1 - sm(seg(T, 16.6, 17.3)));
    show(weld, q(11.6)); weld.visible = T > 11.6 && T < 17.4; weld.position.set(0.15, 0, 0.1); arcS.material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(T * 40)); arcS.scale.setScalar(0.15 + 0.15 * Math.abs(Math.sin(T * 31)));
    show(cuf, q(13.4)); cuf.visible = T > 13.4 && T < 17.4; cuH.rotation.z = -sm(seg(T, 13.8, 15.2)) * Math.PI * 0.55 * 1;
    show(leafG, q(15.2)); leafG.visible = T > 15.2 && T < 17.4; leafG.position.set(1.0, 0, 0.1);
    // beat 4: flat pack unfolds, pin locks
    F.visible = T > 17.2; F.position.set(0.25, 0.0, lerp(0.05, 0.38, sm(seg(T, 29.6, 31.8))));
    const pop = back(seg(T, 17.2, 18)); F.scale.setScalar(Math.max(0.001, pop)); hL.rotation.z = -sm(seg(T, 18.6, 20.4)) * Math.PI / 2; hR.rotation.z = sm(seg(T, 19.2, 21)) * Math.PI / 2; hB.rotation.x = sm(seg(T, 19.8, 21.6)) * Math.PI / 2;
    pinC.position.set(lerp(0.7, 0, sm(seg(T, 22, 23.8))), 0.1, 0.0); pinC.visible = T > 21.8;
    let fh = T < 24 ? 0.65 : lerp(0.65, 0, sm(seg(T, 24.5, 28.5))); setHeat(fitM, fh);
    bolts.forEach((b, i) => { const k = back(seg(T, 24.2 + i * 0.4, 25.2 + i * 0.4)); b.visible = T > 24.2 + i * 0.4; b.position.set(b.userData.x, 0.034 + (1 - clamp(k)) * 0.4, b.userData.z); b.rotation.y = (1 - clamp(k)) * 14; });
    outline.visible = T > 29.2; outline.material.opacity = sm(seg(T, 29.2, 30.2));
  }
  const keys = tight([[0, [0, 1.5, 3.0], [-0.4, 1.0, 0]], [5, [-0.3, 1.35, 1.9], [-0.3, 0.98, 0]], [11, [0.3, 1.3, 2.1], [0.4, 0.98, 0.1]], [17, [0.5, 1.4, 2.3], [0.4, 1.0, 0]], [24, [0.2, 1.3, 1.7], [0.25, 0.98, 0]], [29, [0.2, 1.3, 1.8], [0.25, 0.98, 0.1]], [35, [0, 1.6, 3.3], [0, 1.0, 0]]], 0.66, 0.1);
  return { dur: DUR, caps: SHOP_CAPS, apply, path: (T) => keyPath(keys, T, root), setLang, end() { root.visible = false; } };
}

// =============== DIGGER WORK: the ground is the animation ===============
export const WORK_CAPS = [
  { t: 0.6, en: 'I come to the land and I look.', pt: 'Venho à terra e olho.' },
  { t: 6.0, en: 'The machine comes with me, and I drive.', pt: 'A máquina vem comigo, e eu conduzo.' },
  { t: 13.5, en: 'We open a trench, or level a place.', pt: 'Abrimos uma vala, ou nivelamos um sítio.' },
  { t: 19.0, en: 'Soil, gravel and rubble move aside.', pt: 'Terra, gravilha e entulho saem do caminho.' },
  { t: 26.0, en: 'The plot is ready for what comes next.', pt: 'O terreno fica pronto para o que vem.' },
  { t: 32.0, en: 'This is the work, with me on the machine.', pt: 'Este é o trabalho, comigo à máquina.' },
];
export function createWorkStory(W) {
  const DUR = 39, root = new THREE.Group(); W.scene.add(root); root.visible = false;
  const CX = 40, CZ = -33.6, TZ0 = CZ, X0 = 38.9, DX0 = 42, RCH = 1.7, X1 = DX0 + RCH;
  const geo = new THREE.PlaneGeometry(12, 7, 60, 35); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position, N = pos.count; const colA = new Float32Array(N * 3); geo.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const plot = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false })); plot.position.set(CX, 0, CZ); root.add(plot);
  const soil = new THREE.Color(0x6b4d33), dark = new THREE.Color(0x3b2a1c), pale = new THREE.Color(0xb9ad96), cc = new THREE.Color();
  const BASE = 0.4;
  const edge = (x, z) => { const d = Math.max(Math.abs(x - CX) - 4.8, Math.abs(z - CZ) - 2.3, 0); return 1 - sm(d / 1.2); };
  const profile = (x, z, T) => {
    const w = edge(x, z), p = sm(seg(T, 14, 25)), xf = X1 - p * (X1 - (X0 + 0.0)), lev = sm(seg(T, 26, 31)), grow = sm(seg(T, 14, 25));
    let h = BASE + 0.2 * (x - 34) / 12 + 0.04 * Math.sin(x * 1.7) * Math.cos(z * 2.3); const flat = BASE + 0.1;
    const tz = Math.abs(z - TZ0), tProf = 1 - sm((tz - 0.5) / 0.25), tx = sm((x - xf) / 0.3) * (1 - sm((x - X1) / 0.3)); const cut = tProf * tx * (T > 14 ? 1 : 0);
    let pile = 0; [-1.45, 1.45].forEach((o) => { const dz = (z - (TZ0 + o)) / 0.55; pile += 0.5 * grow * Math.exp(-dz * dz) * sm((x - (xf - 0.6)) / 0.5) * (1 - sm((x - (X1 + 0.3)) / 0.5)); });
    h = h - cut * (h - 0.05) + pile; h = lerp(h, flat, lev * (w > 0.5 ? 1 : w));
    return { y: lerp(0.02, h, w), cut, pile, lev, w };
  };
  const hAt = (x, z, T) => profile(x, z, T).y;
  function morph(T) {
    for (let i = 0; i < N; i++) { const x = pos.getX(i) + CX, z = pos.getZ(i) + CZ, r = profile(x, z, T); pos.setY(i, r.y); cc.copy(soil).lerp(dark, clamp(r.cut * 1.2)).lerp(pale, r.lev * 0.9); colA[i * 3] = cc.r; colA[i * 3 + 1] = cc.g; colA[i * 3 + 2] = cc.b; }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  // machine, trailer, Tom, dirt chunks
  const dg = W.makeDigger(); root.add(dg); const bk = dg.children.find((c) => c.isGroup);
  const trl = new THREE.Group(); root.add(trl); { const d = bxm(3.4, 0.12, 1.4, W.M.char); d.position.y = 0.3; trl.add(d); [[-1.1, 0.8], [-1.1, -0.8], [1.0, 0.8], [1.0, -0.8]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), W.M.rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.28, z); trl.add(w); }); const bar = bxm(1.4, 0.08, 0.1, W.M.steel); bar.position.set(-2.3, 0.3, 0); trl.add(bar); }
  const tom = figure(W, 0x2f6a8f, 1.0); root.add(tom); const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 4, 10), mat(0xe0701c)); vest.position.y = 0.72; vest.scale.set(1.12, 0.7, 1.12); tom.add(vest);
  const NCH = 40, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ roughness: 1 }), NCH), cd = new THREE.Object3D(), ch = Array.from({ length: NCH }, (_, i) => ({ t0: 14.6 + i * 0.26, s: i % 2 ? 1 : -1, f: ((i * 37) % 100) / 100, c: [0x6b4d33, 0x8e8a80, 0x7a5a42, 0x9a8f7a][i % 4] })); ch.forEach((c, i) => chunks.setColorAt(i, new THREE.Color(c.c))); root.add(chunks);
  const orig = W.items.work.machine;
  const path1 = [[34.6, -31.4], [37.5, -35.6], [41.6, -31.8], [44, -35.2], [41, -35.6], [36, -33.6]];
  const poly = (pts, k) => { const n = pts.length - 1, f = clamp(k) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u), Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])]; };
  const REST = { x: 25.4, z: -36.6, ry: 0.6 };   // v0.8.4: where the blue digger is parked
  let wasHidden = false;
  function apply(T) {
    const on = T > 0 && T < DUR; root.visible = on; if (orig) orig.visible = !on; if (!on) return;
    morph(T);
    // trailer + digger path
    const trX = T < 6 ? 20 : lerp(20, 31.8, sm(seg(T, 6, 9.5))); trl.position.set(trX, 0, -33.6); trl.visible = T > 5.9 && T < 31;
    const dig = sm(seg(T, 14, 25)), drive = sm(seg(T, 10.2, 13.6));
    let dx, dz = CZ, dry = 0; const rest = sm(seg(T, 33.4, 37));
    if (T < 10.2) { dx = trX; } else if (T < 14) { dx = lerp(trX, DX0, drive); } else if (T < 25) { dx = DX0 - dig * (DX0 - (X0 - RCH)); } else if (T < 33.4) { dx = X0 - RCH; } else { dx = lerp(X0 - RCH, REST.x, rest); dz = lerp(CZ, REST.z, rest); dry = rest * REST.ry; }
    const onT = T < 10.2 ? 0.32 : 0; dg.visible = T > 5.9; const gy = T < 10.2 ? 0.36 : hAt(dx, dz, T); dg.position.set(dx, gy + onT * 0.0, dz); dg.rotation.set(0, dry, 0);
    const wake = seg(T, 9.4, 12), cyc = ((T - 14) / 1.6) % 1; let bz = -2.0; if (T > 9.4 && T < 14) bz = -2.0 + Math.sin(wake * 9) * 0.25 * wake; else if (T >= 14 && T < 25.5) bz = -2.0 + (cyc < 0.5 ? sm(cyc / 0.5) : 1 - sm((cyc - 0.5) / 0.5)) * 0.95; void bz; if (bk) bk.rotation.z = -2.0; dg.rotation.z = 0;   // v0.8.4: static machine, no digging animation
    // Tom
    tom.visible = true; let tp, ty = 0, tr = 0;
    if (T < 5.5) { const q = poly(path1, T / 5.5); tp = [q[0], q[1]]; ty = hAt(q[0], q[1], T) + Math.abs(Math.sin(T * 5)) * 0.04; tr = -q[2] + Math.PI / 2; }
    else if (T < 8.2) { const k = sm(seg(T, 5.5, 8.2)); tp = [lerp(36, 29.6, k), lerp(-33.6, -32.2, k)]; ty = hAt(tp[0], tp[1], T) + Math.abs(Math.sin(T * 5)) * 0.03; tr = -Math.PI / 2 * 0; tom.rotation.y = Math.PI / 2; }
    if (T < 5.5) tom.rotation.y = tr;
    if (T >= 8.2) { dg.updateMatrixWorld(); const seat = dg.localToWorld(V(-0.25, 0.62, 0)); if (T < 31.4) { const k = sm(seg(T, 8.2, 9.4)); tp = [lerp(29.6, seat.x, k), lerp(-32.2, seat.z, k)]; ty = lerp(0.0, seat.y, k) + Math.sin(k * Math.PI) * 0.4; tom.rotation.y = dg.rotation.y; tom.scale.setScalar(lerp(1, 0.8, k)); } else { const k = sm(seg(T, 31.4, 33.4)); const gx = REST.x - 1.4, gz = REST.z + 1.5; tp = [lerp(seat.x, gx, k), lerp(seat.z, gz, k)]; ty = lerp(seat.y, 0, k) + Math.sin(k * Math.PI) * 0.3; tom.scale.setScalar(lerp(0.8, 1, k)); tom.rotation.y = lerp(dg.rotation.y, Math.PI * 0.5, k); if (k >= 1) { tp = [gx, gz]; ty = 0; } } } else tom.scale.setScalar(1);
    tom.position.set(tp[0], ty, tp[1]);
    // chunks
    ch.forEach((c, i) => { const u = (T - c.t0) / 0.9; if (true || u < 0 || u > 1.05) { cd.scale.setScalar(0.001); cd.position.set(0, -9, 0); } else { const k = clamp(u), pr = clamp(seg(c.t0, 14, 25)); const xf = X1 - pr * (X1 - X0); const sx = xf + 0.1, sz = TZ0, ex = lerp(xf - 0.2, X1 - 0.2, c.f), ez = TZ0 + c.s * 1.45; cd.position.set(lerp(sx, ex, k), lerp(0.3, 0.55, k) + Math.sin(k * Math.PI) * 1.1, lerp(sz, ez, k)); cd.scale.setScalar(0.7 + c.f * 0.6); cd.rotation.set(k * 7, k * 5, 0); } cd.updateMatrix(); chunks.setMatrixAt(i, cd.matrix); }); chunks.instanceMatrix.needsUpdate = true;
  }
  const keys = [[0, [28, 3.4, -29.5], [38, 0.5, -34.2]], [6, [27, 2.6, -31], [32, 0.8, -33.4]], [11, [28, 3.0, -29.2], [37, 0.8, -34.4]], [17, [34, 3.8, -29.4], [40, 0.4, -34.2]], [25, [37, 5, -29.6], [39.5, 0.3, -34.4]], [31, [33, 4.2, -29], [38, 0.3, -34.2]], [39, [28, 3.4, -30], [34, 0.8, -34]]];
  return { dur: DUR, caps: WORK_CAPS, apply, path: (T) => keyPath(keys, T), setLang() {}, end() { root.visible = false; if (orig) orig.visible = true; } };
}
