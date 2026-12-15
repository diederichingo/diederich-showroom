import * as THREE from 'three';
import { zoneOf, ROOM_XF, DATA_ROOMS } from './engine/adapter-legacy.js?v=0.9.10';
import { buildPieces } from './rooms/builders.js?v=0.9.10';
import { isXf, xfObject, xfBox, xfVec, xfDir } from './engine/xf.js?v=0.9.10';
import * as Art from './art.js?v=0.9.10';
import * as Look from './look.js?v=0.9.10';
import { buildNursery } from './nursery.js?v=0.9.10';
import { buildMiniPlaza } from './mini.js?v=0.9.10';
import { makeDeskDigger } from './rooms/rental-sim.js?v=0.9.10';
import { installDoors } from './doors.js?v=0.9.10';
import { buildDaysRoom } from './days-room.js?v=0.9.10';
import { createRoundhouseHall, createRoundhouseMaquette } from './rooms/roundhouse-build.js?v=0.9.10';
import { createSolarExhibit, createAnvilOnStump } from './rooms/solar-frame.js?v=0.9.10';
import { createForge } from './rooms/forge.js?v=0.9.10';
import { createHouseScreen } from './rooms/house-screen.js?v=0.9.10';
import { createAnimScreen } from './rooms/anim-screen.js?v=0.9.10';
import { createWebScreen } from './rooms/web-story.js?v=0.9.10';
const isPhoneish = () => (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) || Math.min(innerWidth, innerHeight) < 600;
import { createPlatformWall } from './rooms/platform-wall.js?v=0.9.10';
import { batchStatic } from './perf.js?v=0.9.10';
import { BUILDING_NAME, FACADE_SUB, SLOGAN, contactLine, DOOR_H_LOBBY, DOOR_H_WING } from './config.js?v=0.9.10';
const HW = 4.4, HL = 5.4, T = 0.25, TZ = 0.24, R = 2.5;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AMBER = 0xffb36b;


function buildPoolGarden(scene, Look, Art, tex, tickers) {
  const yW = -0.06;
  const FNT = [
    { x: 0.58, z: -16.7 },
    { x: -0.62, z: -20.5 },
    { x: 0.22, z: -24.0 },
    { x: -0.52, z: -27.6 },
    { x: 0.48, z: -31.3 },
  ];
  // red, green, blue, yellow, purple — one per bubbler, then the colours flow north
  const FLOW_PAL = [0xff5a5a, 0x54e07a, 0x5aa8ff, 0xffe566, 0xc070ff].map((c) => new THREE.Color(c));
  const FLOW_PERIOD = 6, FLOW_BLEND = 1.35;
  const flowTmp = new THREE.Color();
  const flowCol = (time, index, out) => {
    const n = FLOW_PAL.length;
    const u = Math.max(0, time) / FLOW_PERIOD, step = Math.floor(u), frac = u - step;
    const start = 1 - FLOW_BLEND / FLOW_PERIOD;
    const k = frac <= start ? 0 : (frac - start) / (1 - start);
    const s = k * k * (3 - 2 * k);
    const from = FLOW_PAL[(((index - step) % n) + n) % n];
    const to = FLOW_PAL[(((index - step - 1) % n) + n) % n];
    out.copy(from).lerp(to, s);
  };
  const lights = [], discs = [];
  const nozIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.04, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x5a6066, metalness: 0.6, roughness: 0.35 }), FNT.length); scene.add(nozIM);
  FNT.forEach((f, i) => {
    const col = FLOW_PAL[i].clone();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2, toneMapped: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(f.x, yW + 0.04, f.z); disc.renderOrder = 2; scene.add(disc); discs.push(disc);
    const l = new THREE.PointLight(col, 1.7, 2.3, 1.8); l.position.set(f.x, yW - 0.04, f.z); scene.add(l); lights.push(l);
    // modest nozzle just under the surface
    nozIM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(f.x, yW + 0.01, f.z));   // v0.6.1: one instanced draw for all nozzles
  });
  // particles
  const ring = 7, per = 20, plume = 52, n = FNT.length * (ring * per + plume);
  const aId = new Float32Array(n), aOff = new Float32Array(n), aKind = new Float32Array(n), aX = new Float32Array(n), aZ = new Float32Array(n);
  let i = 0;
  FNT.forEach((f, id) => {
    for (let j = 0; j < ring; j++) for (let k = 0; k < per; k++) {
      aId[i] = id; aOff[i] = (k + j * 0.11) / per; aKind[i] = (j + 0.5) / ring; aX[i] = f.x; aZ[i] = f.z; i++;
    }
    for (let k = 0; k < plume; k++) { aId[i] = id; aOff[i] = k / plume; aKind[i] = 0; aX[i] = f.x; aZ[i] = f.z; i++; }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aId', new THREE.BufferAttribute(aId, 1));
  g.setAttribute('aOff', new THREE.BufferAttribute(aOff, 1));
  g.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  g.setAttribute('aX', new THREE.BufferAttribute(aX, 1));
  g.setAttribute('aZ', new THREE.BufferAttribute(aZ, 1));
  const bubMat = Look.bubblerMaterial();
  const pts = new THREE.Points(g, bubMat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);

  // ---- water lilies: instanced pads + white/pink flowers ----
  const padTex = tex(Art.lilyPadTex());
  const padMat = new THREE.MeshStandardMaterial({ map: padTex, alphaTest: 0.5, roughness: 0.45, metalness: 0, side: THREE.DoubleSide, emissive: 0x1a3a18, emissiveIntensity: 0.12 });   // v0.6.1: crisp pads, no sort flicker
  const padGeo = new THREE.CircleGeometry(1, 22);
  { const pos = padGeo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), r = Math.hypot(x, y), a = Math.atan2(y, x);
      if (Math.abs(a) < 0.28 && r > 0.18) { pos.setX(k, x * 0.12); pos.setY(k, y * 0.12); }
      pos.setZ(k, (1 - r) * 0.025);
    }
    padGeo.computeVertexNormals();
  }
  function stampPetalUVs(geo) {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const dx = maxX - minX || 1, dy = maxY - minY || 1;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - minX) / dx, (pos.getY(i) - minY) / dy);
    uv.needsUpdate = true;
  }
  function petalGeo(texC, kind) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.bezierCurveTo(0.055, 0.035, 0.062, 0.12, 0, 0.20); sh.bezierCurveTo(-0.062, 0.12, -0.055, 0.035, 0, 0);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false });
    stampPetalUVs(eg);
    const em = kind === 'pink' ? 0xff7aa0 : 0xfff0d8;
    const mat = new THREE.MeshStandardMaterial({ map: tex(texC), roughness: 0.4, metalness: 0, side: THREE.DoubleSide, emissive: em, emissiveIntensity: 0.55, transparent: true, alphaTest: 0.12, depthWrite: true });
    return { geo: eg, mat };
  }
  function makeFlowerMesh(kind) {
    const grp = new THREE.Group();
    const { geo, mat } = petalGeo(Art.lilyPetalTex(kind), kind);
    const nOut = 12, nIn = 8;
    // Petal geo lies in XY (length +Y, normal +Z). Pivot around Y, then pitch so the face looks up and the tip points outward.
    for (let k = 0; k < nOut; k++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = (k / nOut) * Math.PI * 2;
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2 + 0.22;
      m.position.set(0, 0.012, -0.02);
      pivot.add(m); grp.add(pivot);
    }
    const innerKind = kind === 'pink' ? 'pink' : 'white';
    const inner = petalGeo(Art.lilyPetalTex(innerKind), innerKind);
    for (let k = 0; k < nIn; k++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = ((k + 0.5) / nIn) * Math.PI * 2;
      const m = new THREE.Mesh(inner.geo, inner.mat);
      m.rotation.x = -Math.PI / 2 + 0.5;
      m.scale.set(0.68, 0.74, 0.68);
      m.position.set(0, 0.02, -0.012);
      pivot.add(m); grp.add(pivot);
    }
    const stam = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffb000, emissiveIntensity: 0.55, roughness: 0.5 }));
    stam.position.y = 0.03; grp.add(stam);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.01, 10), new THREE.MeshStandardMaterial({ color: 0xf0c020, emissive: 0xaa8800, emissiveIntensity: 0.25, roughness: 0.6 }));
    ring.position.y = 0.02; grp.add(ring);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.028, 4), new THREE.MeshStandardMaterial({ color: 0xffe28a, emissive: 0xcc9900, emissiveIntensity: 0.3 }));
      fil.position.set(Math.cos(a) * 0.012, 0.028, Math.sin(a) * 0.012);
      const an = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffc107, emissive: 0xff9900, emissiveIntensity: 0.5 }));
      an.position.set(Math.cos(a) * 0.014, 0.044, Math.sin(a) * 0.014);
      grp.add(fil); grp.add(an);
    }
    return grp;
  }

  const clusters = [
    { x: -0.95, z: -18.5, pads: 6, fl: [['white', 0.12, -0.1], ['pink', -0.18, 0.16]] },
    { x: 0.92, z: -22.3, pads: 7, fl: [['pink', 0.08, 0.12], ['white', -0.2, -0.14]] },
    { x: -0.88, z: -25.7, pads: 5, fl: [['white', 0.05, 0.08]] },
    { x: 0.95, z: -29.2, pads: 6, fl: [['pink', -0.1, 0.15], ['white', 0.16, -0.12]] },
  ];
  const padList = [];
  clusters.forEach((c, ci) => {
    for (let k = 0; k < c.pads; k++) {
      const a = (k / c.pads) * Math.PI * 2 + ci * 0.4, r = 0.18 + (k % 3) * 0.11 + (ci * 0.03);
      padList.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, s: 0.16 + ((k * 5 + ci) % 5) * 0.035, rot: a + k, bob: k * 0.7 + ci });
    }
  });
  // a few stray pads
  [[-0.3, -19.6, 0.15], [0.4, -26.5, 0.18], [-1.0, -32.2, 0.14], [0.7, -17.6, 0.13]].forEach(([x, z, s], k) => padList.push({ x, z, s, rot: k * 1.3, bob: 2 + k }));

  const pads = new THREE.InstancedMesh(padGeo, padMat, padList.length);
  pads.frustumCulled = false; pads.renderOrder = 3; scene.add(pads);
  const dummy = new THREE.Object3D();
  const placePads = (t) => {
    padList.forEach((p, i) => {
      dummy.position.set(p.x, yW + 0.035 + Math.sin((t || 0) * 0.7 + p.bob) * 0.008, p.z);
      dummy.rotation.set(-Math.PI / 2, 0, p.rot);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix(); pads.setMatrixAt(i, dummy.matrix);
    });
    pads.instanceMatrix.needsUpdate = true;
  };
  placePads(0);

  const flowers = [];
  clusters.forEach((c) => c.fl.forEach(([kind, dx, dz]) => {
    const f = makeFlowerMesh(kind);
    f.position.set(c.x + dx, yW + 0.07, c.z + dz);
    f.rotation.y = (dx + dz) * 4;
    const sc = 1.25 + (kind === 'pink' ? 0.1 : 0);
    f.scale.setScalar(sc);
    f.traverse((o) => { if (o.isMesh) o.renderOrder = 5; });
    scene.add(f); flowers.push({ m: f, y: yW + 0.07, ph: dx * 8 });
  }));

  const setFast = (fast) => {
    lights.forEach((l) => { l.intensity = fast ? 0 : 1.7; });
    bubMat.uniforms.uFast.value = fast ? 1 : 0;
  };
  const tick = (dt, t) => {
    bubMat.uniforms.uT.value = t;
    const cols = bubMat.uniforms.uCols.value;
    for (let i = 0; i < FNT.length; i++) {
      flowCol(t, i, flowTmp);
      cols[i].copy(flowTmp);
      discs[i].material.color.copy(flowTmp);
      lights[i].color.copy(flowTmp);
    }
    placePads(t);
    flowers.forEach((f) => { f.m.position.y = f.y + Math.sin(t * 0.8 + f.ph) * 0.01; });
  };
  return { setFast, tick };
}

// v0.6: rounded box (soft edges catch highlights like the reference) without an extra download
function roundBox(w, h, d, r, s = 6) {
  const g = new THREE.BoxGeometry(w, h, d, s, s, s), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(THREE.MathUtils.clamp(v.x, -ix, ix), THREE.MathUtils.clamp(v.y, -iy, iy), THREE.MathUtils.clamp(v.z, -iz, iz)); v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
export function buildWorld(renderer) {
  const scene = new THREE.Scene();
  const ext = new THREE.Group(); scene.add(ext);          // exterior things that get a wet-ground reflection
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const colliders = [], occluders = [], pickables = [], items = {}, tickers = [], langDraw = [], zones = [];
  const tex = (canvas, rep = false) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  // interior materials get a soft amber self-light (cheap "warm wash" instead of many lights)
  const warm = (color, o = {}) => std(color, { emissive: AMBER, emissiveIntensity: 0.1, ...o });
  const mapped = (canvas, o = {}) => { const t = tex(canvas, true); return warm(0xffffff, { map: t, emissiveMap: t, ...o }); };
  // v0.6 static batching: everything added to scene / ext between snap() and take() that never moves gets merged per material
  const batchCand = [];
  const snap = () => ({ s: scene.children.length, e: ext.children.length });
  const take = (a, cell = false) => { const push = (o) => { if (o.isMesh) { if (cell) o.userData.bcell = true; batchCand.push(o); } else if (o.isGroup && !o.userData.noBatch) o.children.forEach(push); }; scene.children.slice(a.s).forEach(push); ext.children.slice(a.e).forEach(push); };

  const M = {
    plaster: warm(0xf0ece4, { roughness: 0.95 }), white: std(0xeef2f5, { roughness: 0.35, metalness: 0.1 }), whiteInt: warm(0xf4f1ea, { roughness: 0.9 }),
    char: std(0x15171b, { roughness: 0.38, metalness: 0.65 }), charInt: warm(0x30343a, { roughness: 0.7 }), steel: std(0x8a9096, { roughness: 0.4, metalness: 0.8 }),
    copper: std(0xb4693a, { roughness: 0.38, metalness: 0.75 }), timber: warm(0xa8814f, { roughness: 0.7 }), timberLight: warm(0xcfae7c, { roughness: 0.7 }), timberDark: warm(0x6b4a2b),
    oak: mapped(Art.timberTex('#cfae7c', 256, false, 4), { roughness: 0.65 }), concrete: mapped(Art.noiseTex('#6a6e74', 20, 256, 3), { roughness: 0.9 }),
    stone: mapped(Art.noiseTex('#d6d0c4', 14, 256, 2), { roughness: 0.4 }), tile: mapped(Art.noiseTex('#d7ceb4', 14, 256, 4), { roughness: 0.8 }),
    soil: warm(0x5a4330, { roughness: 1 }), leaf: std(0x4f8f55, { roughness: 1, emissive: 0x1b3d22, emissiveIntensity: 0.5 }), leafDark: std(0x2f6b46, { roughness: 1, emissive: 0x10301c, emissiveIntensity: 0.5 }), bark: std(0x5b4636, { roughness: 1 }),
    orange: warm(0xe0701c, { roughness: 0.55 }), rubber: warm(0x1d1f21, { roughness: 0.95 }), paper: warm(0xf6f3ea, { roughness: 1 }), fabric: warm(0x6f7568, { roughness: 1 }),
    suit: warm(0x2c3340, { roughness: 0.9 }), skin: warm(0xd9a77e, { roughness: 0.8 }), hair: warm(0x3a2a20, { roughness: 0.9 }), shirt: warm(0xf4f4f4),
    light: new THREE.MeshBasicMaterial({ color: 0xfff2dc }), led: new THREE.MeshBasicMaterial({ color: 0xffb25e }),
    glass: new THREE.MeshStandardMaterial({ map: tex(Art.glassTex(), true), transparent: true, color: 0xffffff, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    glassDecor: new THREE.MeshBasicMaterial({ map: tex(Art.glassTex(), true), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    amberPane: new THREE.MeshBasicMaterial({ color: 0xffa955, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    forge: new THREE.MeshBasicMaterial({ color: 0xff7a1a }),
    glassFront: new THREE.MeshPhysicalMaterial({ color: 0x7f93a8, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0.7, envMapIntensity: 1.0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
  };
  M.led.color.set(0xffb25e).multiplyScalar(2.8); M.light.color.set(0xfff2dc).multiplyScalar(0.85);
  M.white = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, roughness: 0.35, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.3, emissive: 0xb8c2d2, emissiveIntensity: 0.13 });
  M.glass.map.repeat.set(1, 1);
  { const bt = tex(Look.boxwoodTex(256), true); bt.repeat.set(3, 2); M.boxwood = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9, color: 0xc8dcb8, emissive: 0x0d2410, emissiveIntensity: 0.4 }); }
  { const ot = tex(Look.oakTex(256), true); M.oakTop = warm(0xffffff, { map: ot, roughness: 0.45, emissiveIntensity: 0.05 }); }
  M.blob = new THREE.MeshBasicMaterial({ map: tex(Look.blobTex(128)), transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // ---------- v0.6.2 room materials: warmer and richer, so the rooms feel inviting under the darker dusk ----------
  M.plaster.emissiveIntensity = 0.16; M.plasterW = M.plaster;      // shared material = no extra draw calls
  { const t = tex(Look.plankTex(512), true); t.repeat.set(1.2, 1.2); M.oakFloor = warm(0xffffff, { map: t, roughness: 0.5, emissiveIntensity: 0.07, envMapIntensity: 0.7 }); }
  { const t = tex(Look.concreteTex(512), true); t.repeat.set(0.67, 0.67); M.shopFloor = warm(0xffffff, { map: t, roughness: 0.42, emissiveIntensity: 0.05, envMapIntensity: 0.8 }); }
  { const t = tex(Look.brickTex(512), true); t.repeat.set(1.6, 1.6); M.brick = warm(0xffffff, { map: t, emissiveMap: t, roughness: 0.9, emissiveIntensity: 0.22 }); }
  { const t = tex(Look.gravelTex(256), true); t.repeat.set(0.8, 0.8); M.gravel = std(0xd8d0c4, { map: t, roughness: 0.95 }); }
  { const t = tex(Look.fxAtlasTex()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; M.fx = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); }
  // upper storeys: the decorative glass now shows a warm lit interior behind its mullions (no extra geometry or draw calls)
  { const t = tex(Look.roomBackTex(), true); t.repeat.set(0.25, 0.8); M.glassDecor.map = t; M.glassDecor.color.set(0xd2b498); M.glassDecor.opacity = 0.94; }
  const fxUV = (geo, i) => { const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + 0.02 + uv.getX(k) * 0.96) / 3); return geo; };
  M.sofa = warm(0xa0563a, { roughness: 0.95, emissiveIntensity: 0.12 }); M.cushion = M.whiteInt;
  M.blueMachine = std(0x1d5aa6, { roughness: 0.38, metalness: 0.35 }); M.digDark = std(0x1c1e22, { roughness: 0.75, metalness: 0.2 }); M.gasBottle = std(0x5b6b5c, { roughness: 0.45, metalness: 0.4 });   // v0.8.4: Tom's blue machines, a grey-green gas bottle
  M.bezel = M.char; M.lampShade = M.char;            // reuse existing materials: fewer draw calls on phones

  // ---------- geometry helpers ----------
  function boxGeo(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] * 0.5, uv.getY(k) * dims[f][1] * 0.5); }
    return g;
  }
  const box = (x, y, z, w, h, d, mat, parent = scene) => { const m = new THREE.Mesh(boxGeo(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const bbox = (x0, y0, z0, x1, y1, z1, mat, parent) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, parent);
  const cyl = (x, y, z, r0, r1, h, mat, parent = scene, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addCol = (x0, x1, z0, z1, extra) => { const c = { x0, x1, z0, z1, ...(extra || {}) }; colliders.push(c); return c; };
  const colBox = (cx, cz, w, d) => addCol(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
  // v0.6.2: rounded furniture box, soft contact shadow, warm floor light pool, ceiling-down wall wash
  const rb = (x0, y0, z0, x1, y1, z1, mat, r = 0.03, parent = scene, s = 3) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0; const m = new THREE.Mesh(roundBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01), s), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); parent.add(m); return m; };
  const blobAt = (x, z, w, d, y = 0.026) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.blob); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; scene.add(m); return m; };
  const poolAt = (x, z, w, d, y = 0.03) => { const m = new THREE.Mesh(fxUV(new THREE.PlaneGeometry(w, d), 1), M.fx); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); return m; };
  const washAt = (x, y, z, rotY, w = 2.2, h = 2.8) => { const m = new THREE.Mesh(fxUV(new THREE.PlaneGeometry(w, h), 2), M.fx); m.position.set(x, y - h / 2, z); m.rotation.y = rotY; m.renderOrder = 2; scene.add(m); return m; };

  // walls. axis 'x': runs along x at z=fixed; 'z': runs along z at x=fixed. gaps: {a,b,y0,y1,glass}
  function wall(axis, fixed, a0, a1, o = {}) {
    const h = o.h ?? HW, th = axis === 'x' ? T : TZ, inM = o.inMat ?? M.plaster, exM = o.exMat ?? inM, parent = o.parent ?? scene;
    const mats = [inM, inM, inM, inM, inM, inM];
    if (o.ext) { const i = { '+x': 0, '-x': 1, '+z': 4, '-z': 5 }[o.ext]; mats[i] = exM; }
    const seg = (u0, u1, y0, y1, collide = true) => {
      if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3) return; const w = u1 - u0, cy = (y0 + y1) / 2, cu = (u0 + u1) / 2;
      const m = axis === 'x' ? new THREE.Mesh(boxGeo(w, y1 - y0, th), mats) : new THREE.Mesh(boxGeo(th, y1 - y0, w), mats);
      if (axis === 'x') m.position.set(cu, cy, fixed); else m.position.set(fixed, cy, cu); parent.add(m); occluders.push(m);
      if (collide) { if (axis === 'x') addCol(u0, u1, fixed - th / 2, fixed + th / 2); else addCol(fixed - th / 2, fixed + th / 2, u0, u1); }
    };
    let cur = a0; const gaps = (o.gaps || []).slice().sort((p, q) => p.a - q.a);
    for (const g of gaps) {
      seg(cur, g.a, 0, h); const y0 = g.y0 ?? 0, y1 = g.y1 ?? h;
      seg(g.a, g.b, 0, y0, y0 > 0.1 || g.glass); seg(g.a, g.b, y1, h, false);
      if (g.glass) {
        const gw = g.b - g.a, gh = y1 - y0; const m = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), M.glass); m.renderOrder = 2;
        const push = o.glassPush ?? ({ '+x': -0.06, '-x': 0.06, '+z': -0.06, '-z': 0.06 }[o.ext] ?? 0);
        if (axis === 'x') m.position.set((g.a + g.b) / 2, (y0 + y1) / 2, fixed + push); else { m.rotation.y = Math.PI / 2; m.position.set(fixed + push, (y0 + y1) / 2, (g.a + g.b) / 2); }
        parent.add(m); if (axis === 'x') addCol(g.a, g.b, fixed - 0.03, fixed + 0.03); else addCol(fixed - 0.03, fixed + 0.03, g.a, g.b);
        const f = 0.06, n = Math.max(1, Math.round(gw / (g.mull ?? 2.0))), fm = o.frameMat ?? M.char;
        const bar = (u, y, w, hh) => (axis === 'x' ? box(u, y, fixed, w, hh, 0.08, fm, parent) : box(fixed, y, u, 0.08, hh, w, fm, parent));
        bar((g.a + g.b) / 2, y0 + f / 2 + 0.003, gw - 0.006, f); if (y1 < h - 0.05 || o.topBar) bar((g.a + g.b) / 2, y1 - f / 2 - 0.003, gw - 0.006, f);
        for (let i = 0; i <= n; i++) bar(g.a + 0.03 + (gw - 0.06) * i / n, (y0 + y1) / 2, f, gh - 0.006);
      }
      cur = g.b;
    }
    seg(cur, a1, 0, h);
  }
  const gl = (a, b, y0 = 0, y1 = null, mull = 2.0) => ({ a, b, y0, y1, glass: true, mull });
  const dr = (a, b, hh = 2.6) => ({ a, b, y0: 0, y1: hh });

  // path ribbons + slabs (curved organic shell)
  function rrPath(x0, x1, z0, z1, rs, n = 14) {            // rs: [sw, se, ne, nw] radii; z+ is south
    const pts = [], arc = (cx, cz, r, a0, a1) => { if (r < 0.01) { pts.push([cx, cz]); return; } for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
    const [sw, se, ne, nw] = rs;                           // angle 0 = +x, 90deg = +z (south)
    arc(x0 + sw, z1 - sw, sw, Math.PI, Math.PI / 2); arc(x1 - se, z1 - se, se, Math.PI / 2, 0); arc(x1 - ne, z0 + ne, ne, 0, -Math.PI / 2); arc(x0 + nw, z0 + nw, nw, -Math.PI / 2, -Math.PI);
    return pts;
  }
  function ribbon(pts, y0, y1, mat, o = {}) {
    const n = pts.length, pos = [], uv = [], idx = [], out = o.outset ?? 0; let acc = 0;
    let cx = 0, cz = 0; pts.forEach(([x, z]) => { cx += x; cz += z; }); cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], pr = pts[(i + n - 1) % n]; let tx = q[0] - pr[0], tz = q[1] - pr[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; let nx = tz, nz = -tx;
      if (nx * (p[0] - cx) + nz * (p[1] - cz) < 0) { nx = -nx; nz = -nz; }
      const x = p[0] + nx * out, z = p[1] + nz * out; pos.push(x, y0, z, x, y1, z); uv.push(acc / 2, 0, acc / 2, (y1 - y0) / 2); acc += Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!o.open || i < n - 1) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); (o.parent ?? ext).add(m); return m;
  }
  function slab(pts, y0, y1, topMat, botMat, parent = ext) {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    const m = new THREE.Mesh(g, [topMat, botMat]); parent.add(m); return m;
  }
  // a curved storey plate: white slab + dark lip + warm LED line under it
  const edgeGeos = [];
  function plate(pts, y, thick = 0.34) {
    slab(pts, y, y + thick, M.white, M.whiteInt); ribbon(pts, y + 0.02, y + thick - 0.02, M.char, { outset: 0.03 });
    ribbon(pts, y - 0.01, y + 0.1, M.led, { outset: 0.06 });
    // v0.6.2 roof / storey edges: a soft white bullnose catches the light like the shell
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y + thick - 0.02, z)), true, 'centripetal');
    edgeGeos.push(new THREE.TubeGeometry(c, Math.min(160, pts.length * 2), 0.075, 6, true).toNonIndexed());
  }

  // ---------- sky, ground, lights ----------
  const snapA = snap();
  const skyMat = Look.skyMaterial(); const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 24), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  // v0.6.1: darker dusk ambience, so the warm LEDs, the lit glass and the white shell carry the picture
  scene.background = new THREE.Color(0x070c1a); scene.fog = new THREE.Fog(0x161d30, 110, 330);
  scene.environment = Look.makeEnvironment(renderer); scene.environmentIntensity = 0.4;
  scene.add(new THREE.HemisphereLight(0x8ea2d8, 0x18191f, 0.34));
  const moon = new THREE.DirectionalLight(0xaec0ee, 0.32); moon.position.set(-30, 40, 30); scene.add(moon);
  const dusk = new THREE.DirectionalLight(0xffb27a, 0.35); dusk.position.set(-60, 12, -70); scene.add(dusk);
  const warmPt = (x, y, z, i, d = 14) => { const l = new THREE.PointLight(0xffb06a, i, d, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
  warmPt(0, 2.6, -3.5, 11, 11); warmPt(-5.2, 3.4, -6.2, 6, 7); warmPt(0, 3.6, 1.2, 5, 7); const forgeLight = warmPt(20, 1.3, -17.5, 20, 12); forgeLight.color.set(0xff7a22);

  const poolR = { x0: -2.2, x1: 2.2, z0: -34, z1: -14 };
  const POOLS = [poolR, { x0: -9.5, x1: -3.0, z0: 7.0, z1: 11.8 }, { x0: 3.0, x1: 9.5, z0: 7.0, z1: 11.8 }];
  const gShape = new THREE.Shape([new THREE.Vector2(-330, -330), new THREE.Vector2(330, -330), new THREE.Vector2(330, 330), new THREE.Vector2(-330, 330)]);
  POOLS.forEach((q) => gShape.holes.push(new THREE.Path([new THREE.Vector2(q.x0, -q.z0), new THREE.Vector2(q.x0, -q.z1), new THREE.Vector2(q.x1, -q.z1), new THREE.Vector2(q.x1, -q.z0)])));
  const gGeo = new THREE.ShapeGeometry(gShape);
  const groundMat = Look.groundMaterial([{ x0: -27, x1: 27, z0: -44, z1: 15 }, { x0: 20, x1: 50, z0: -45, z1: -22 }, { x0: -24, x1: 24, z0: 14, z1: 40 }, { x0: -3.2, x1: 3.2, z0: 38, z1: 80 }]);
  const ground = new THREE.Mesh(gGeo, groundMat); ground.rotation.x = -Math.PI / 2; ground.renderOrder = 1; scene.add(ground);
  const waterMat = Look.waterMaterial();
  POOLS.forEach((q) => { const isFront = q !== poolR, yW = isFront ? 0.035 : -0.06;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(q.x1 - q.x0, q.z1 - q.z0), waterMat); w.rotation.x = -Math.PI / 2; w.position.set((q.x0 + q.x1) / 2, yW, (q.z0 + q.z1) / 2); w.renderOrder = 1; scene.add(w);
    if (isFront) { bbox(q.x0 - 0.25, 0, q.z0 - 0.25, q.x1 + 0.25, 0.16, q.z0, M.stone, ext); bbox(q.x0 - 0.25, 0, q.z1, q.x1 + 0.25, 0.16, q.z1 + 0.25, M.stone, ext); bbox(q.x0 - 0.25, 0, q.z0, q.x0, 0.16, q.z1, M.stone, ext); bbox(q.x1, 0, q.z0, q.x1 + 0.25, 0.16, q.z1, M.stone, ext); addCol(q.x0 - 0.25, q.x1 + 0.25, q.z0 - 0.25, q.z1 + 0.25);
      const lm = M.ledWarm ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc890).multiplyScalar(3.0) });
      const o = 0.27, y = 0.03; bbox(q.x0 - o, y - 0.02, q.z1 + o - 0.02, q.x1 + o, y, q.z1 + o, lm, ext); bbox(q.x0 - o, y - 0.02, q.z0 - o, q.x1 + o, y, q.z0 - o + 0.02, lm, ext);
      bbox(q.x0 - o, y - 0.02, q.z0 - o, q.x0 - o + 0.02, y, q.z1 + o, lm, ext); bbox(q.x1 + o - 0.02, y - 0.02, q.z0 - o, q.x1 + o, y, q.z1 + o, lm, ext);
      const yi = 0.15, ii = 0.01; bbox(q.x0 + ii, yi - 0.015, q.z0 + ii, q.x1 - ii, yi, q.z0 + ii + 0.015, lm, ext); bbox(q.x0 + ii, yi - 0.015, q.z1 - ii - 0.015, q.x1 - ii, yi, q.z1 - ii, lm, ext);
      bbox(q.x0 + ii, yi - 0.015, q.z0 + ii, q.x0 + ii + 0.015, yi, q.z1 - ii, lm, ext); bbox(q.x1 - ii - 0.015, yi - 0.015, q.z0 + ii, q.x1 - ii, yi, q.z1 - ii, lm, ext); } });
  take(snapA);
  let worldSetFxQuality = () => {};
  const fountainMat = Look.fountainMaterial();
  { const jets = 12, per = 34, plume = 150, n = 2 * (jets * per + plume);
    const aJet = new Float32Array(n), aOff = new Float32Array(n), aSide = new Float32Array(n);
    let i = 0;
    for (const side of [-1, 1]) {
      for (let j = 0; j < jets; j++) for (let k = 0; k < per; k++) { aJet[i] = j; aOff[i] = (k + j * 0.08) / per; aSide[i] = side; i++; }
      for (let k = 0; k < plume; k++) { aJet[i] = -1; aOff[i] = k / plume; aSide[i] = side; i++; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aJet', new THREE.BufferAttribute(aJet, 1)); g.setAttribute('aOff', new THREE.BufferAttribute(aOff, 1)); g.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
    const pts = new THREE.Points(g, fountainMat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    // underwater uplight glow at each basin centre — colour follows the spray (not the paving)
    const frontDiscs = [];
    [-6.25, 6.25].forEach((x) => {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), new THREE.MeshBasicMaterial({ color: 0xffe566, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.38, toneMapped: false }));
      disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.04, 9.4); disc.renderOrder = 2; scene.add(disc); frontDiscs.push(disc);
    });
    const pal = [0xffe566, 0x54e07a, 0xff5a5a, 0x5aa8ff, 0xc070ff].map((c) => new THREE.Color(c));
    const cA = new THREE.Color();
    const cycleCol = (time, out) => {
      const span = 3.4, u = (time / span) % pal.length, i = Math.floor(u), k = u - i, s = k * k * (3 - 2 * k);
      out.copy(pal[i]).lerp(pal[(i + 1) % pal.length], s);
    };
    const poolFX = buildPoolGarden(scene, Look, Art, tex, tickers);
    const setFxQuality = (q) => { const fast = q === 'fast'; fountainMat.uniforms.uFast.value = fast ? 1 : 0; poolFX.setFast(fast); };
    tickers.push((dt, t) => {
      waterMat.uniforms.uT.value = t; skyMat.uniforms.uT.value = t; fountainMat.uniforms.uT.value = t;
      cycleCol(t, cA);
      fountainMat.uniforms.uCol0.value.copy(cA); fountainMat.uniforms.uCol1.value.copy(cA);
      frontDiscs[0].material.color.copy(cA); frontDiscs[1].material.color.copy(cA);
      poolFX.tick(dt, t);
    });
    // stash on a local we close over for the world API
    worldSetFxQuality = setFxQuality;
  }
  const snapB = snap();
  bbox(poolR.x0 - 0.25, 0, poolR.z0 - 0.25, poolR.x1 + 0.25, 0.14, poolR.z0, M.stone, scene); bbox(poolR.x0 - 0.25, 0, poolR.z1, poolR.x1 + 0.25, 0.14, poolR.z1 + 0.25, M.stone, scene);
  bbox(poolR.x0 - 0.25, 0, poolR.z0, poolR.x0, 0.14, poolR.z1, M.stone, scene); bbox(poolR.x1, 0, poolR.z0, poolR.x1 + 0.25, 0.14, poolR.z1, M.stone, scene);
  addCol(poolR.x0 - 0.25, poolR.x1 + 0.25, poolR.z0 - 0.25, poolR.z1 + 0.25);
  const glowM = M.fx;
  const glow = (x, z, w, d) => { const m = new THREE.Mesh(fxUV(new THREE.PlaneGeometry(w, d), 0), glowM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.renderOrder = 2; scene.add(m); };

  // ---------- floors (top y=0.02) ----------
  const floor = (x0, x1, z0, z1, mat) => { const m = bbox(x0, -0.25, z0, x1, 0.02, z1, mat); mat.map && mat.map.repeat.set(0.28, 0.28); return m; };
  M.oak.map.repeat.set(0.3, 0.3); M.concrete.map.repeat.set(0.3, 0.3); M.stone.map.repeat.set(0.3, 0.3); M.tile.map.repeat.set(0.3, 0.3);
  { M.lobbyFloor = new THREE.MeshStandardMaterial({ map: tex(Look.stoneTileTex(512), true), roughness: 0.5, metalness: 0.0, emissive: AMBER, emissiveIntensity: 0.03, envMapIntensity: 0.8 }); M.lobbyFloor.map.repeat.set(0.8333, 0.8333); bbox(-9, -0.25, -10, 9, 0.02, 3, M.lobbyFloor); }
  bbox(-21, -0.25, -38, -9, 0.02, -3, M.oakFloor); floor(9, 21, -10, -3, M.tile); bbox(9, -0.25, -38, 21, 0.02, -10, M.shopFloor);
  bbox(21, -0.25, -42, 47, 0.02, -25, M.gravel);


  // Walk-through openings the interior glass ribbons must not cover (plan, metres).
  // Kept as data so a later layout engine can feed the same list.
  const PORTAL_GAPS = [
    { id: 'lobbyFront', x0: -4.2, x1: 4.2, z0: 3, z1: 3, tol: 0.55 },
    { id: 'courtyard', x0: -2.1, x1: 2.1, z0: -10, z1: -10, tol: 0.45 },
    { id: 'officeWing', x0: -9, x1: -9, z0: -7.2, z1: -4.8, tol: 0.3 },
    { id: 'daysWing', x0: 9, x1: 9, z0: -7.2, z1: -4.8, tol: 0.3 },
    { id: 'rentalCourt', x0: -9, x1: -9, z0: -34.5, z1: -32.5, tol: 0.3 },
    { id: 'daysShop', x0: 13, x1: 16, z0: -10, z1: -10, tol: 0.3 },
    { id: 'shopCourt', x0: 9, x1: 9, z0: -19.5, z1: -17.5, tol: 0.3 },
    { id: 'yardCourt', x0: 9, x1: 9, z0: -34, z1: -32, tol: 0.3 },
    { id: 'shopYard', x0: 12, x1: 18, z0: -28, z1: -28, tol: 0.3 },
    { id: 'yardEast', x0: 21, x1: 21, z0: -35, z1: -29.5, tol: 0.3 },
  ];
  function segHitsPortal(p, q, gaps = PORTAL_GAPS) {
    const x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]);
    const z0 = Math.min(p[1], q[1]), z1 = Math.max(p[1], q[1]);
    return gaps.some((d) => x1 >= d.x0 - d.tol && x0 <= d.x1 + d.tol && z1 >= d.z0 - d.tol && z0 <= d.z1 + d.tol);
  }
  // Draw a glass (or other) ribbon, broken wherever it would cross a walk-through portal.
  function ribbonSkipDoors(pts, y0, y1, mat, o = {}, closed = false) {
    const n = pts.length; if (n < 2) return;
    let run = [];
    const flush = () => { if (run.length >= 2) ribbon(run, y0, y1, mat, { ...o, open: true }); run = []; };
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      if (segHitsPortal(p, q)) { if (run.length) run.push(p); flush(); }
      else { if (!run.length) run.push(p); run.push(q); }
    }
    flush();
  }

  // ---------- LOBBY (x -9..9, z -10..3, h 5.4) ----------
  const lobbyBack = [gl(-9, -2, 0, HL, 2.2), dr(-2, 2, DOOR_H_LOBBY), gl(2, 9, 0, HL, 2.2)];
  wall('x', 3, -7, 7, { h: HL, gaps: [gl(-7, -4.15, 0, HL, 2.2), dr(-4.15, 4.15, DOOR_H_LOBBY), gl(4.15, 7, 0, HL, 2.2)] });
  wall('x', -10, -9, 9, { h: HL, gaps: lobbyBack });
  wall('z', -9, -10, -3, { h: HL, gaps: [dr(-7.2, -4.8, DOOR_H_LOBBY)] });
  wall('z', 9, -10, -3, { h: HL, gaps: [dr(-7.2, -4.8, DOOR_H_LOBBY)] });
  wall('z', -9, -3, 1, { h: HL, gaps: [gl(-3, 1, 0, HL, 2.0)] }); wall('z', 9, -3, 1, { h: HL, gaps: [gl(-3, 1, 0, HL, 2.0)] });
  { const lp = rrPath(-9, 9, -10, 3, [R, R, 0, 0]);
    ribbonSkipDoors(lp, 0.02, HL, M.glass, {}, true);
    plate(rrPath(-9.3, 9.3, -10.3, 3.3, [R + 0.3, R + 0.3, 0.3, 0.3]), HL);
    [[-9, 3, -1, 1], [9, 3, 1, 1]].forEach(([cx, cz, sx, sz]) => { addCol(cx - sx * 0.6 - 0.5, cx - sx * 0.6 + 0.5, cz - 0.9, cz); }); }
  // ceiling glow panels & lobby stuff
  [[-4, -2], [4, -2], [-4, -7], [4, -7], [0, 0.5]].forEach(([x, z]) => bbox(x - 0.9, HL - 0.04, z - 0.35, x + 0.9, HL - 0.02, z + 0.35, M.light));
  // ---- v0.3 front shell (ref A): a white horseshoe shell over the lobby front, curtain glass with fins, a walk-through arch ----
  const shell = {};
  {
    const zf = 4.8, zb = -2.9, OX = 10.6, OY = 11.2, OR = 5.0, IX = 9.7, IY = 10.3, IR = 4.2, AX = 4.6, AY = 8.0;
    const U = (hx, hy, r, n = 30) => { const pts = []; for (let i = 0; i <= 6; i++) pts.push([-hx, (hy - r) * i / 6]);
      for (let i = 1; i <= n; i++) { const a = Math.PI - (Math.PI / 2) * i / n; pts.push([-hx + r + r * Math.cos(a), hy - r + r * Math.sin(a)]); }
      for (let i = 1; i <= 8; i++) pts.push([-hx + r + (2 * hx - 2 * r) * i / 8, hy]);
      for (let i = 1; i <= n; i++) { const a = Math.PI / 2 - (Math.PI / 2) * i / n; pts.push([hx - r + r * Math.cos(a), hy - r + r * Math.sin(a)]); }
      for (let i = 1; i <= 6; i++) pts.push([hx, (hy - r) * (1 - i / 6)]); return pts; };
    const out = U(OX, OY, OR), inn = U(IX, IY, IR);
    const archY = (x) => AY * Math.pow(Math.max(0, 1 - (x / AX) * (x / AX)), 0.62);
    const arch = []; for (let i = 0; i <= 96; i++) { const x = AX - 2 * AX * i / 96; arch.push([x, archY(x)]); }
    const geo = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const sweep = (pts, z0, z1, flip) => { const pos = [], idx = []; pts.forEach(([x, y]) => pos.push(x, y, z0, x, y, z1)); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2, b = a + 2; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1); } return geo(pos, idx); };
    const strip = (A, B, z, flip) => { const pos = [], idx = []; A.forEach(([x, y], i) => pos.push(x, y, z, B[i][0], B[i][1], z)); for (let i = 0; i < A.length - 1; i++) { const a = i * 2, b = a + 2; if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); } return geo(pos, idx); };
    const W1 = new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.25, roughness: 0.32, emissive: 0xb8c2d2, emissiveIntensity: 0.16, side: THREE.DoubleSide });
    const add = (g, m) => { const me = new THREE.Mesh(g, m); ext.add(me); occluders.push(me); return me; };
    const BN = 0.16, outI = U(OX - BN, OY - BN, OR - BN);
    add(sweep(out, zf - BN, zb + BN, false), W1); add(sweep(inn, zf - 0.02, zb + 0.02, true), M.whiteInt); add(strip(outI, inn, zf, false), W1); add(strip(outI, inn, zb, true), W1);
    [zf - BN, zb + BN].forEach((z) => { const c = new THREE.CatmullRomCurve3(outI.map(([x, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal'); add(new THREE.TubeGeometry(c, 240, BN, 10, false), W1); });
    // LED lines just inside the front and back edges, plus a thinner one where the white frame meets the glass
    const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc07a).multiplyScalar(2.6) });
    const ledU = (z, r = 0.045, mat = M.led) => { const pts = U(IX - 0.04, IY - 0.04, IR - 0.04).map(([x, y]) => new THREE.Vector3(x, y, z)); const c = new THREE.CatmullRomCurve3(pts); ext.add(new THREE.Mesh(new THREE.TubeGeometry(c, 240, r, 6, false), mat)); };
    ledU(zf - 0.12); ledU(zb + 0.12);
    // curtain glass (inside the U, minus the arch) + vertical fins + floor bands
    const zg = zf - 0.45;
    ledU(zg + 0.035, 0.028, ledMat);
    const sh = new THREE.Shape(); inn.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); arch.forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
    const cg = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.glassFront); cg.position.z = zg; cg.renderOrder = 2; ext.add(cg);
    const yIn = (x) => { const ax = Math.abs(x); if (ax <= IX - IR) return IY; const dx = ax - (IX - IR); return IY - IR + Math.sqrt(Math.max(0, IR * IR - dx * dx)); };
    for (let x = -IX + 0.6; x <= IX - 0.55; x += 0.9) { const y0 = Math.abs(x) < AX ? archY(x) : 0, y1 = yIn(x) - 0.02; if (y1 - y0 > 0.1) bbox(x - 0.035, y0, zg - 0.2, x + 0.035, y1, zg + 0.02, M.char, ext); }
    [[5.45, 0.28], [8.1, 0.22]].forEach(([y, th]) => { const xa = y < AY ? AX * Math.sqrt(1 - Math.pow(y / AY, 1 / 0.62)) : 0; const xe = (yy) => { const ax = IX - IR; if (yy <= IY - IR) return IX; return ax + Math.sqrt(Math.max(0, IR * IR - (yy - (IY - IR)) ** 2)); }; const xo = xe(y) - 0.02;
      [[-xo, -xa], [xa, xo]].forEach(([x0, x1]) => { if (x1 - x0 < 0.2) return; bbox(x0, y - th, zb + 0.2, x1, y, zg + 0.05, W1, ext); bbox(x0, y - th - 0.05, zg - 0.02, x1, y - th, zg + 0.08, M.led, ext); }); });
    // warm lit upper floors seen through the glass
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 256; { const x = lc.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5a3a22'); g.addColorStop(0.5, '#c98a4c'); g.addColorStop(1, '#ffcf8a'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
      x.fillStyle = 'rgba(255,240,210,0.9)'; for (let i = 0; i < 8; i++) x.fillRect(20 + i * 62, 8, 40, 6); x.fillStyle = 'rgba(60,40,25,0.55)'; for (let i = 0; i < 14; i++) { const px = 15 + i * 36 + (i % 3) * 6, h = 60 + (i % 4) * 20; x.fillRect(px, 256 - h, 14 + (i % 2) * 10, h); } }
    const lm = new THREE.MeshBasicMaterial({ map: tex(lc) }); lm.color.setScalar(0.6);
    [[5.5, 8.0], [8.15, 10.2]].forEach(([y0, y1]) => { const w = 2 * IX - 1; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0), lm); m.position.set(0, (y0 + y1) / 2, zb + 0.25); ext.add(m); });
    // arch reveal: golden soffit (ref A) + LED along the arch edge
    const rev = sweep(arch, zf + 0.02, zf - 1.9, false); const revM = new THREE.MeshStandardMaterial({ color: 0xc9a274, emissive: 0xff9a48, emissiveIntensity: 0.07, roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide }); add(rev, revM);
    { const c = new THREE.CatmullRomCurve3(arch.map(([x, y]) => new THREE.Vector3(x, y, zf + 0.04))); ext.add(new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.05, 8, false), M.led)); }
    // ribs in the reveal (golden fins, like the inside of the arch in ref A)
    for (let i = 1; i < 12; i++) { const x = -AX + 2 * AX * i / 12; const y = archY(x); bbox(x - 0.04, y - 0.25, zf - 1.9, x + 0.04, y, zf, revM, ext); }
    // colliders: shell feet + curtain at ground level
    addCol(-OX, -IX + 0.1, zb, zf); addCol(IX - 0.1, OX, zb, zf); addCol(-IX, -AX, zg - 0.25, zg + 0.1); addCol(AX, IX, zg - 0.25, zg + 0.1);
    addCol(-AX - 0.1, -AX + 0.5, zf - 1.9, zf); addCol(AX - 0.5, AX + 0.1, zf - 1.9, zf);
    // facade sign above the arch: name (never translated) + slogan (language)
    const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 512;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 2.3), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, toneMapped: false, depthWrite: false })); sg.position.set(0, 9.2, zg + 0.10); sg.renderOrder = 4; ext.add(sg);
    // soft dark shade plate behind the letters (no additive bloom halo)
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.65), new THREE.MeshBasicMaterial({ map: tex(Art.signShade()), transparent: true, opacity: 0.92, toneMapped: false, depthWrite: false })); sb.position.set(0, 9.18, zg + 0.055); sb.renderOrder = 2; ext.add(sb);
    langDraw.push((L) => { Art.drawFacadeSign(sc, BUILDING_NAME, SLOGAN[L] ?? SLOGAN.en); sg.material.map.needsUpdate = true; });

    // facade wash planes (no in-ground fixtures in the basins — those are fountains now)
    const washT = tex(Art.uplightWash());
    const washM = new THREE.MeshBasicMaterial({ map: washT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0.12 });
    [-8.0, -4.6, 4.6, 8.0].forEach((x) => { const wash = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 9.4), washM); wash.position.set(x, 4.7, zf + 0.18); wash.rotation.x = -0.08; ext.add(wash); });
    // two real lights: one in each fountain, lighting the spray and washing the facade
    [[-6.25, 9.4], [6.25, 9.4]].forEach(([x, z]) => {
      const sl = new THREE.SpotLight(0xffc8a0, 3.2, 16, Math.PI / 3.6, 0.6, 1.2); sl.position.set(x, 0.18, z); sl.target.position.set(x, 2.55, z); scene.add(sl, sl.target);
    });
    { const potM = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.45, metalness: 0.3 }); const leafB = M.boxwood;
      [-3.55, 3.55].forEach((x) => { const z = zf + 1.15; cyl(x, 0.34, z, 0.34, 0.26, 0.68, potM, ext, 40); cyl(x, 0.69, z, 0.36, 0.36, 0.04, potM, ext, 40); cyl(x, 0.67, z, 0.31, 0.31, 0.02, M.soil, ext, 24);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.44, 40, 28), leafB); ball.position.set(x, 1.12, z); ext.add(ball); colBox(x, z, 0.8, 0.8); }); }
    Object.assign(shell, { zf, zb, zg });
  }
  // a softer sail / lens crown over the back half of the lobby (ref C), with amber openings
  {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.white); dome.scale.set(7.6, 3.4, 3.6); dome.position.set(0, HL + 0.3, -6.6); ext.add(dome);
    [[-0.5, 0.42, -0.75, 0.9, 1.3], [0.5, 0.42, -0.75, 0.9, 1.3], [0, 0.3, -0.95, 1.5, 0.8]].forEach(([ax, ay, az, sx, sy]) => {
      const dir = new THREE.Vector3(ax, ay, az).normalize(); const p = dir.clone().multiply(dome.scale).add(dome.position);
      const nrm = new THREE.Vector3(dir.x / dome.scale.x, dir.y / dome.scale.y, dir.z / dome.scale.z).normalize(); const ap = new THREE.Mesh(new THREE.CircleGeometry(1, 24), M.amberPane); ap.scale.set(sx, sy, 1); ap.position.copy(p).addScaledVector(nrm, 0.03); ap.lookAt(p.clone().add(nrm)); ext.add(ap); });
  }
  glow(0, 7.5, 16, 8); glow(-15, 2, 14, 7); glow(15, 2, 14, 7);

  // ---------- OFFICE WING (x -21..-9, z -3..-38): five rooms ----------
  const roomZ = [[-3, -10], [-10, -17], [-17, -24], [-24, -31], [-31, -38]];
  // outer shell: solid west wall with a high glass band, glass fronts and courtyard sides
  wall('z', -21, -36, -5, { h: HW, ext: '-x', exMat: M.white, inMat: M.plasterW, gaps: [gl(-36, -5, 2.9, HW, 3)] });
  wall('x', -3, -19, -9, { h: HW, inMat: M.plasterW, gaps: [gl(-19, -9, 0, HW, 2.5)], glassPush: -0.06 });
  wall('x', -38, -19, -11.5, { h: HW, ext: '-z', exMat: M.white, inMat: M.plasterW, gaps: [gl(-19, -11.5, 0, HW, 3)] });   // v0.8.5: full glass, the screen stands in front
  wall('z', -9, -36, -10, { h: HW, inMat: M.plasterW, gaps: [gl(-36, -34.5, 0, HW), dr(-34.5, -32.5, DOOR_H_WING), gl(-32.5, -10, 0, HW, 2.0)] });
  // v0.8.8: the last third of the office wing is the Aperto Platform room: a solid partition at z -27 with a sliding door on the east walkway
  wall('x', -27, -21, -9, { h: HW, e0: 0, e1: 0, inMat: M.plasterW, gaps: [dr(-11.9, -10.1, DOOR_H_WING)] });
  if (false) roomZ.slice(0, 4).forEach(([, z]) => wall('x', z, -21, -9, { h: HW, e0: 0, e1: 0, inMat: M.plasterW, gaps: [gl(-21, -13, 0, HW, 2.6), dr(-13, -11, DOOR_H_WING), gl(-11, -9, 0, HW, 2.0)], frameMat: M.char }));
  { const op = rrPath(-21, -9, -38, -3, [R, 0, R, R]); ribbonSkipDoors(op.filter((p) => !(p[0] > -9.01 && p[1] > -10.01)), 0.02, HW, M.glass);
    [[-21, -3], [-21, -38], [-9, -38]].forEach(([cx, cz]) => addCol(cx + (cx < -15 ? 0 : -1.0), cx + (cx < -15 ? 1.0 : 0), cz + (cz < -20 ? 0 : -1.0), cz + (cz < -20 ? 1.0 : 0)));
    plate(rrPath(-21.3, -8.7, -38.3, -2.7, [R + 0.3, 0.2, R + 0.3, R + 0.3]), HW);
    // two stacked, slightly shifted decorative storeys (ref B), warm light inside
    [[HW + 0.34, 7.1, 0.9, 0.0], [7.1 + 0.34, 9.8, -0.7, 0.6]].forEach(([yb, yt, dx, dz], i) => {
      const p = rrPath(-20.6 + dx * 0.5, -9.4 + dx * 0.5, -37 + dz, -3.4 + dz, [R, 1.2, R, R]); ribbon(p, yb, yt, M.glassDecor);
      slab(p, yb + 0.02, yb + 0.05, M.amberPane, M.amberPane); plate(rrPath(-20.9 + dx * 0.5, -9.1 + dx * 0.5, -37.3 + dz, -3.1 + dz, [R + 0.3, 1.5, R + 0.3, R + 0.3]), yt);
    }); }
  // v0.6.2: warm timber-slat ceiling, slim linear pendants with a soft pool of light below, an LED cove + wall washes over the art wall
  const ceil = (pts, mat) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = HW - 0.012; scene.add(m); return m; };
  ceil(rrPath(-21, -9, -38, -3, [R, 0, R, R]), M.oakFloor);          // same oak as the floor: merges with it (one draw call)
  [[-15, -6.5], [-15, -13.5], [-15, -20.5], [-15, -27.5], [-15, -34.5]].forEach(([x, z]) => {
    rb(x - 1.3, 3.18, z - 0.09, x + 1.3, 3.26, z + 0.09, M.lampShade, 0.035); bbox(x - 1.25, 3.172, z - 0.06, x + 1.25, 3.18, z + 0.06, M.light);
    [-1.1, 1.1].forEach((dx) => cyl(x + dx, 3.82, z, 0.006, 0.006, 1.15, M.char, scene, 4)); poolAt(x, z, 4.6, 3.2);
  });
  bbox(-20.875, 2.84, -35.9, -20.83, 2.87, -5.1, M.led, ext);
  for (let z = -4.6; z > -37; z -= 2.3) washAt(-21 + TZ / 2 + 0.006, 2.86, z, Math.PI / 2, 2.0, 2.5);

  // ---------- WORKSHOP WING (x 9..21, z -3..-38) ----------
  wall('z', 21, -36, -5, { h: HW, ext: '+x', exMat: M.char, inMat: M.brick, gaps: [gl(-10, -5, 0, HW, 2.4), gl(-27.9, -10.1, 3.2, HW, 3), dr(-35, -29.5, DOOR_H_WING)] });
  wall('x', -3, 9, 19, { h: HW, gaps: [gl(9, 19, 0, HW, 2.5)], glassPush: -0.06 });
  wall('x', -38, 11.5, 19, { h: HW, ext: '-z', exMat: M.char, inMat: M.brick, gaps: [gl(11.5, 19, 3.2, HW, 3)] });
  wall('z', 9, -36, -10, { h: HW, ext: '-x', exMat: M.char, inMat: M.brick, gaps: [dr(-19.5, -17.5, DOOR_H_WING), dr(-34, -32, DOOR_H_WING), gl(-27.9, -21, 3.2, HW, 3)] });
  wall('x', -10, 9, 21, { h: HW, e0: 0, e1: 0, inMat: M.brick, ext: '+z', exMat: M.plaster, gaps: [dr(13, 16, DOOR_H_WING)] });
  wall('x', -28, 9, 21, { h: HW, e0: 0, e1: 0, inMat: M.brick, gaps: [dr(12, 18, DOOR_H_WING)] });
  { const op = rrPath(9, 21, -38, -3, [0, R, R, R]); ribbonSkipDoors(op.filter((p) => !(p[0] < 9.01 && p[1] > -10.01)), 0.02, HW, M.glass);
    [[21, -3], [21, -38], [9, -38]].forEach(([cx, cz]) => addCol(cx + (cx > 15 ? -1.0 : 0), cx + (cx > 15 ? 0 : 1.0), cz + (cz < -20 ? 0 : -1.0), cz + (cz < -20 ? 1.0 : 0)));
    plate(rrPath(8.7, 21.3, -38.3, -2.7, [0.2, R + 0.3, R + 0.3, R + 0.3]), HW);
    [[HW + 0.34, 7.1, -0.9, 0.5], [7.1 + 0.34, 9.8, 0.7, 0.0]].forEach(([yb, yt, dx, dz]) => { const p = rrPath(9.4 + dx * 0.5, 20.6 + dx * 0.5, -37 + dz, -3.4 + dz, [1.2, R, R, R]); ribbon(p, yb, yt, M.glassDecor); slab(p, yb + 0.02, yb + 0.05, M.amberPane, M.amberPane); plate(rrPath(9.1 + dx * 0.5, 20.9 + dx * 0.5, -37.3 + dz, -3.1 + dz, [1.5, R + 0.3, R + 0.3, R + 0.3]), yt); }); }
  [[15, -6.5]].forEach(([x, z]) => bbox(x - 1, HW - 0.04, z - 0.4, x + 1, HW - 0.02, z + 0.4, M.light));
  // v0.6.2 workshop hall: dark timber ceiling with steel beams, industrial pendants with pools of light, washes on the brick
  ceil(rrPath(9, 21, -38, -10, [0, 0, R, R]), M.charInt);
  [-14, -19.5, -25, -31.5].forEach((z) => { bbox(9.1, HW - 0.34, z - 0.09, 20.9, HW - 0.012, z + 0.09, M.char); bbox(9.1, HW - 0.36, z - 0.16, 20.9, HW - 0.33, z + 0.16, M.char); });
  [[12.9, -13.7], [12.7, -21.5], [11.1, -26.1], [16.8, -12.4], [15.5, -24.0], [15.5, -32.0]].forEach(([x, z]) => {   // v0.8.5: Websites pendant over the desk side, clear of the banner and the Aperto Platform wall
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 20, 1, true), M.lampShade); sh.position.set(x, 2.95, z); scene.add(sh);
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), M.light); d.rotation.x = Math.PI / 2; d.position.set(x, 2.83, z); scene.add(d);
    cyl(x, 3.68, z, 0.008, 0.008, 1.2, M.char, scene, 4); poolAt(x, z, 3.6, 3.6);
  });
  for (let z = -11.4; z > -27.5; z -= 2.6) washAt(21 - TZ / 2 - 0.006, 3.15, z, -Math.PI / 2, 2.2, 2.7);
  [12.0, 15.0, 18.0].forEach((x) => washAt(x, 3.15, -38 + T / 2 + 0.006, 0, 2.2, 2.7));
  // courtyard side of the workshop wing: warm washes lift the dark wall behind Abundia
  [-12, -15, -22.8, -25.8, -29.2, -35.2].forEach((z) => washAt(9 - TZ / 2 - 0.006, 3.1, z, -Math.PI / 2, 2.0, 2.7));
  // v0.6.2: all storey / roof bullnoses in one mesh (merges into the white batch)
  { const n = edgeGeos.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let k = 0;
    edgeGeos.forEach((g) => { P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); U.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeBoundingSphere();
    const em = new THREE.Mesh(g, M.white); ext.add(em); }
  // yard: low walls / hedges
  wall('z', 47, -42, -25, { h: 1.2, inMat: M.leafDark }); wall('x', -42, 21, 47, { h: 1.2, inMat: M.leafDark }); wall('x', -25, 21, 47, { h: 1.2, inMat: M.leafDark });
  // courtyard north edge: low planter wall with glass balustrade-ish hedge
  wall('x', -38, -9, 9, { h: 0.9, inMat: M.stone, e0: 0, e1: 0 });
  take(snapB);
  const doorFX = installDoors({ scene, ext, M, box, bbox, addCol });
  const snapC = snap();

  glow(0, -24, 14, 20); glow(30, -33, 18, 12);

  // ---------- vegetation ----------
  {
    const leafT = tex(Look.boxwoodTex(256), true); leafT.repeat.set(2, 2); const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: leafT, roughness: 0.9, emissive: 0x0e2414, emissiveIntensity: 0.35 });
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.15, 2.6, 7), M.bark, 60), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), leafM, 420), shrub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), leafM, 260);
    const d = new THREE.Object3D(); let nt = 0, nc = 0, ns = 0; const col = new THREE.Color(); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const greens = [0x6f8f4e, 0x557a45, 0x7d9a5c, 0x4a6e47, 0x8a9a66];
    const tree = (x, z, s = 1) => { d.position.set(x, 1.3 * s, z); d.scale.set(s, s, s); d.rotation.set(0, 0, (rnd() - 0.5) * 0.12); d.updateMatrix(); trunk.setMatrixAt(nt++, d.matrix);
      const g = greens[Math.floor(rnd() * greens.length)];
      for (let k = 0; k < 7; k++) { const a = rnd() * Math.PI * 2, rr = k ? 0.6 + rnd() * 0.6 : 0, r = (k ? 0.7 + rnd() * 0.45 : 1.15); d.position.set(x + Math.cos(a) * rr * s, (2.9 + (k ? (rnd() - 0.3) * 1.1 : 0.4)) * s, z + Math.sin(a) * rr * s); d.scale.set(r * s, r * 0.8 * s, r * s); d.rotation.set(rnd() * 3, rnd() * 3, 0); d.updateMatrix(); crown.setMatrixAt(nc, d.matrix); col.set(g).multiplyScalar(0.75 + rnd() * 0.45); crown.setColorAt(nc++, col); }
      colBox(x, z, 0.5, 0.5); if (Math.abs(x) < 60 && Math.abs(z) < 60) glow(x, z, 3.2 * s, 3.2 * s); };
    const bush = (x, z, r = 0.5) => { d.position.set(x, r * 0.55, z); d.scale.set(r, r * 0.7, r); d.rotation.set(rnd() * 3, rnd() * 3, 0); d.updateMatrix(); shrub.setMatrixAt(ns, d.matrix); col.set(greens[ns % 5]).multiplyScalar(0.55 + rnd() * 0.35); shrub.setColorAt(ns++, col); };
    [[-26, 8], [-15, 16.5], [15, 16.5], [26, 8], [-30, -12], [-30, -30], [52, -10], [40, -50], [-14, -48], [14, -48], [-38, -2], [34, 2], [5.5, -36.5], [-31, 20], [31, 20], [-27, 34], [27, 34], [-44, -20], [56, -30], [0, -52], [-24, -52], [26, -55], [-50, 10], [50, 12], [-8, 44], [8, 44], [-38, 40], [40, 42]].forEach(([x, z], i) => tree(x, z, 1.0 + (i % 4) * 0.22));
    for (let i = 0; i < 6; i++) { bush(-9 + i * 1.1, 13.2 + (i % 2) * 0.2, 0.45 + (i % 3) * 0.12); bush(3.6 + i * 1.1, 13.2 + (i % 2) * 0.2, 0.45 + (i % 3) * 0.12); } for (let i = 0; i < 6; i++) { bush(-20.5 + i * 1.7, 0.6 + (i % 2) * 0.3, 0.5); bush(12 + i * 1.7, 0.6 + (i % 2) * 0.3, 0.5); }
    // v0.8.2: the hedge/bed rows along the courtyard walls keep clear of the side doors (rentalCourt, shopCourt, yardCourt)
    const DOORZ = { '-1': [[-35.5, -31.5]], '1': [[-20.5, -16.5], [-35.0, -31.0]] };
    const inDoor = (sx, z) => DOORZ[sx].some(([a, b]) => z > a && z < b);
    for (let i = 0; i < 18; i++) { const z = -12 - i * 1.3; if (!inDoor(-1, z)) bush(-8.2 + (i % 2) * 0.5, z, 0.4); if (!inDoor(1, z)) bush(8.2 - (i % 2) * 0.5, z, 0.4); }
    for (let i = 0; i < 20; i++) bush(22 + i * 1.2, -41.3 + (i % 2) * 0.3, 0.55);
    // v0.6.1 courtyard planting beds beside the pool (ground cover is painted by the ground shader), pale stone edging
    { const freeE = (z) => z > -27.2 && z < -21.8;
      for (let z = -15.2; z >= -32.9; z -= 1.18) { [-1, 1].forEach((sx) => { if (sx > 0 && freeE(z)) return; bush(sx * (3.12 + ((z * 7) % 2 > 1 ? 0.12 : -0.1)), z, 0.3 + (Math.abs(z * 13) % 3) * 0.06); }); }
      const edge = (x0, x1, z0, z1) => { bbox(x0, 0, z0, x1, 0.07, z1, M.stone, ext); };
      [[-3.7, -2.6, -33.4, -14.6], [2.6, 3.7, -33.4, -27.2], [2.6, 3.7, -21.8, -14.6]].forEach(([x0, x1, z0, z1]) => { edge(x0, x1, z0 - 0.05, z0); edge(x0, x1, z1, z1 + 0.05); edge(x0 - 0.05, x0, z0, z1); edge(x1, x1 + 0.05, z0, z1); }); }
    for (let i = 0; i < 10; i++) bush(3.1 + (i % 2) * 0.6, -34.8 + i * 0.1, 0.0001);
    trunk.count = nt; crown.count = nc; shrub.count = ns; ext.add(trunk, crown, shrub); trunk.userData.noMirror = crown.userData.noMirror = true;
    // planted strips (rectangular beds) around the base & along the arch
    [[-16.5, 0.8, 9.5, 1.4], [16.5, 0.8, 9.5, 1.4], [-6.3, 13.2, 6.5, 1.0], [6.3, 13.2, 6.5, 1.0], [-8.2, -21.5, 0.9, 20], [-8.2, -36.0, 0.9, 1], [8.2, -14.0, 0.9, 5], [8.2, -25.75, 0.9, 10.5], [8.2, -35.75, 0.9, 1.5]].forEach(([x, z, w, d2]) => { bbox(x - w / 2, 0, z - d2 / 2, x + w / 2, 0.12, z + d2 / 2, M.soil, ext); colBox(x, z, w, d2); });
  }

  // ---------- v0.3 CAR PARK in front of the entrance (south): bays, a few cars, lamps, totem sign ----------
  const park = {};
  {
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 512; { const x = lc.getContext('2d'); x.clearRect(0, 0, 1024, 512); x.strokeStyle = 'rgba(235,235,230,0.55)'; x.lineWidth = 5;
      // bays: two rows (west + east of the drive), 2.6 m wide, 5 m deep; canvas = 40 x 20 m (x -20..20, z 18..38)
      const X = (m) => (m + 20) / 40 * 1024, Z = (m) => (m - 18) / 20 * 512;
      [[-17.5, -4.5], [4.5, 17.5]].forEach(([a, b]) => { [20.5, 30.5].forEach((z0) => { x.beginPath(); x.moveTo(X(a), Z(z0 + 5)); x.lineTo(X(b), Z(z0 + 5)); x.stroke(); for (let u = a; u <= b + 0.01; u += 2.6) { x.beginPath(); x.moveTo(X(u), Z(z0)); x.lineTo(X(u), Z(z0 + 5)); x.stroke(); } }); });
      x.setLineDash([22, 22]); x.beginPath(); x.moveTo(X(0), 0); x.lineTo(X(0), 512); x.stroke(); }
    const lines = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: tex(lc), transparent: true, depthWrite: false, opacity: 0.8 })); lines.rotation.x = -Math.PI / 2; lines.position.set(0, 0.02, 28); lines.renderOrder = 2; scene.add(lines);
    const carCols = [0x3b4a5a, 0xb9bcc0, 0x7a2e2a, 0x24282e, 0xd8d6cf, 0x4c5b46];
    const car = (x, z, rot, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
      const body = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.1 }); const win = new THREE.MeshStandardMaterial({ color: 0x141a22, roughness: 0.1, metalness: 0.6 });
      const b1 = new THREE.Mesh(roundBox(1.8, 0.62, 4.3, 0.2), body); b1.position.y = 0.62; g.add(b1);
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 2.3, 4, 1), win); cab.rotation.y = Math.PI / 4; cab.scale.set(1.25, 0.55 / 2.3 * 1.0, 1); cab.position.set(0, 1.12, -0.25); cab.scale.set(1.1, 0.24, 1.55); g.add(cab);
      [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]].forEach(([wx, wz]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 24), M.rubber); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.33, wz); g.add(w); });
      [[-0.6, 2.16], [0.6, 2.16]].forEach(([lx, lz]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.02), M.light); l.position.set(lx, 0.72, lz); g.add(l); });
      [[-0.6, -2.16], [0.6, -2.16]].forEach(([lx, lz]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: 0x5a0a0a })); l.position.set(lx, 0.78, lz); g.add(l); });
      colBox(x, z, 2.2, 4.6); };
    [[-16.2, 23, 0], [-13.6, 33, 1], [-8.4, 23, 2], [-5.8, 33, 3], [5.8, 23, 4], [11.0, 33, 5], [16.2, 23, 1]].forEach(([x, z, k]) => car(x, z, z < 28 ? Math.PI : 0, carCols[k]));
    // lamp posts with warm heads
    const lampH = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd2a0).multiplyScalar(2.2) });
    [[-3.6, 19], [3.6, 19], [-3.6, 31], [3.6, 31], [-19, 28], [19, 28]].forEach(([x, z]) => { cyl(x, 2.2, z, 0.05, 0.07, 4.4, M.char, ext, 8); const h = box(x, 4.4, z, 0.5, 0.08, 0.22, M.char, ext); box(x, 4.35, z, 0.42, 0.02, 0.16, lampH, ext); glow(x, z, 5, 5); colBox(x, z, 0.3, 0.3); });
    // totem sign by the drive (faces the arriving visitor)
    const tc = document.createElement('canvas'); tc.width = 600; tc.height = 1200; const tm = new THREE.MeshBasicMaterial({ map: tex(tc), toneMapped: false });
    const tg = new THREE.Group(); tg.position.set(5.2, 0, 16.4); scene.add(tg); const tbody = box(0, 1.5, 0, 1.3, 3.0, 0.35, M.char, tg); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), tm); face.position.set(0, 1.62, 0.18); tg.add(face); park.totemBody = tbody; park.totemFace = face;   // v0.8.7: tap = info board
    const led = box(0, 0.05, 0.25, 1.3, 0.04, 0.06, M.led, tg); colBox(5.2, 16.4, 1.5, 0.6);
    langDraw.push((L) => { Art.drawTotem(tc, BUILDING_NAME, SLOGAN[L] ?? SLOGAN.en, FACADE_SUB); tm.map.needsUpdate = true; });
    park.landing = { pos: V(0.6, 2.0, 37), look: V(0.5, 5.2, 2) };
  }

  take(snapC);
  // ---------- items / views / markers ----------
  const markerTex = tex(Art.markerCanvas());
  const ref = (id) => (items[id] ??= { views: [], frameMats: [], markers: [] });
  function pick(mesh, item, view = 0) { mesh.userData.item = item; mesh.userData.view = view; pickables.push(mesh); }
  const pickAll = (grp, item, view = 0) => grp.traverse((m) => m.isMesh && pick(m, item, view));
  function view(id, center, normal, size, o = {}) { ref(id).views.push({ center, normal: normal.clone().normalize(), size, sizeP: o.sizeP ?? size, centerP: o.centerP, minD: o.minD }); }
  function marker(id, vi, pos) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex, transparent: true, depthWrite: false })); s.position.copy(pos); s.scale.set(0.3, 0.3, 1); s.renderOrder = 4; s.userData.base = 0.3; scene.add(s); pick(s, id, vi); ref(id).markers.push(s); }
  function frame(canvas, w, h, pos, rotY, id, o = {}) {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; scene.add(g); const b = o.border ?? 0.06, fmat = (o.mat ?? M.copper).clone(); ref(id).frameMats.push(fmat);
    const f = new THREE.Mesh(roundBox(w + 2 * b, h + 2 * b, 0.07, Math.min(0.025, b * 0.45), 3), fmat); g.add(f);
    if (!o.noReveal) { const rv = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.024, h + 0.024), M.bezel); rv.position.z = 0.038; g.add(rv); }   // v0.9.0: 3 mm off the frame face (shared M.bezel — no polygonOffset on it)
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: o.tex ?? tex(canvas), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); art.position.z = 0.065; g.add(art);   // v0.9.0: 3 cm in front of the frame face, was 7 mm
    pick(art, id, o.view ?? 0); pick(f, id, o.view ?? 0); return { g, art, f };
  }
  // v0.8.7: the car-park info post opens the info board (item 'board', handled in main.js)
  if (park.totemFace) { pick(park.totemFace, 'board'); if (park.totemBody && park.totemBody.isMesh) pick(park.totemBody, 'board'); marker('board', 0, V(5.2, 3.45, 16.4)); ref('board'); }
  const WALLW = -21 + TZ / 2 + 0.035;
  // v0.7.2 slot origin: each room block is built in its home coordinates, then moved as a whole by the
  // transform in its data/rooms/<id>.json ("xf"). Zones come from the data and are already final.
  function pushZone(id) { const z = zoneOf(id); if (z && !zones.some((q) => q.id === id)) zones.push(z); }
  function place(id, fn) {
    const xf = ROOM_XF[id]; if (!isXf(xf)) return fn();
    const s0 = scene.children.length, e0 = ext.children.length, c0 = colliders.length, v0 = {};
    for (const [k, r] of Object.entries(items)) v0[k] = r.views.length;
    const out = fn();
    scene.children.slice(s0).forEach((o) => xfObject(xf, o)); ext.children.slice(e0).forEach((o) => xfObject(xf, o));
    colliders.slice(c0).forEach((c) => xfBox(xf, c));
    for (const [k, r] of Object.entries(items)) r.views.slice(v0[k] || 0).forEach((v) => { xfVec(xf, v.center); xfDir(xf, v.normal); if (v.centerP) xfVec(xf, v.centerP); });
    return out;
  }
 // x for frames on the office west wall (facing +x)

  // ---------- RECEPTION (desk + receptionist) and INFORMATION POINT ----------
  const snapD = snap();
  const rec = {};
  {
    const dx = -5.2, dz = -7.4;
    const desk = new THREE.Group(); desk.position.set(dx, 0, dz); scene.add(desk);
    box(0, 0.5, 0, 3.4, 1.0, 0.9, M.white, desk); cyl(-1.7, 0.5, 0, 0.45, 0.45, 1.0, M.white, desk, 48); cyl(1.7, 0.5, 0, 0.45, 0.45, 1.0, M.white, desk, 48);
    M.oakTop.map.repeat.set(1.2, 0.4); box(0, 1.03, 0, 3.4, 0.05, 1.0, M.oakTop, desk); cyl(-1.7, 1.03, 0, 0.5, 0.5, 0.05, M.oakTop, desk, 48); cyl(1.7, 1.03, 0, 0.5, 0.5, 0.05, M.oakTop, desk, 48);
    box(0, 0.035, 0.46, 3.2, 0.03, 0.02, M.led, desk);   // toe-kick LED
    const blob = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.blob); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.026, z); m.renderOrder = 1; scene.add(m); return m; };
    blob(dx, dz, 5.4, 2.2); blob(4.0, -5.55, 3.6, 3.0); blob(-3, 1.4, 0.9, 0.9); blob(6.7, -8.85, 3.6, 1.3);
    [[-8.2, -9.2], [8.2, -9.2], [-8.2, 2.2], [8.2, 2.2]].forEach(([x, z]) => blob(x, z, 1.4, 1.4));
    box(0, 0.95, 0.5, 3.4, 0.05, 0.03, M.copper, desk);
    const cc = document.createElement('canvas'); cc.width = 1100; cc.height = 120; const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.17), new THREE.MeshBasicMaterial({ map: tex(cc), toneMapped: false })); cp.position.set(0, 0.6, 0.456); desk.add(cp); // quiet contact plate on the desk front
    langDraw.push((L) => { Art.drawContactPlate(cc, contactLine(L)); cp.material.map.needsUpdate = true; });
    box(-0.6, 1.2, -0.1, 0.5, 0.3, 0.03, M.char, desk); box(-0.6, 1.07, -0.1, 0.12, 0.06, 0.12, M.char, desk); box(-0.6, 1.07, 0.15, 0.4, 0.015, 0.14, M.char, desk);     // computer
    box(0.9, 1.1, 0.1, 0.25, 0.1, 0.18, M.paper, desk);
    colBox(dx, dz, 4.3, 1.1);
    // chair
    cyl(dx + 0.3, 0.3, dz - 0.9, 0.2, 0.2, 0.06, M.char); cyl(dx + 0.3, 0.15, dz - 0.9, 0.04, 0.04, 0.3, M.steel); box(dx + 0.3, 0.7, dz - 1.12, 0.45, 0.55, 0.06, M.char);
    // receptionist (human scale, calm), standing behind the desk, facing the entrance
    const r = new THREE.Group(); r.position.set(dx - 0.3, 0, dz - 0.75); scene.add(r); rec.group = r;
    box(-0.1, 0.45, 0, 0.16, 0.9, 0.16, M.suit, r); box(0.12, 0.45, 0, 0.16, 0.9, 0.16, M.suit, r);           // legs
    const torso = new THREE.Group(); torso.position.y = 0.9; r.add(torso); rec.torso = torso;
    box(0, 0.33, 0, 0.44, 0.66, 0.24, M.suit, torso); box(0, 0.5, 0.125, 0.14, 0.34, 0.01, M.shirt, torso);
    [-0.28, 0.28].forEach((x) => { const a = cyl(x, 0.3, 0.05, 0.06, 0.05, 0.6, M.suit, torso, 10); a.rotation.x = -0.45; const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), M.skin); h.position.set(x, 0.02, 0.2); torso.add(h); });
    const neck = cyl(0, 0.7, 0, 0.055, 0.06, 0.12, M.skin, torso, 10);
    const head = new THREE.Group(); head.position.set(0, 0.9, 0); torso.add(head); rec.head = head;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), M.skin); hd.scale.set(0.95, 1.12, 1); head.add(hd);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), M.hair); hair.scale.set(1, 1.1, 1.05); hair.position.set(0, 0.02, -0.01); head.add(hair);
    [-0.04, 0.04].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), M.char); e.position.set(x, 0.02, 0.105); head.add(e); });
    r.traverse((m) => m.isMesh && pick(m, 'reception', 0));
    view('reception', V(dx - 0.3, 1.4, dz - 0.7), V(0.15, 0, 1), { w: 1.8, h: 2.35 }, { sizeP: { w: 1.4, h: 2.3 } }); marker('reception', 0, V(dx - 0.3, 2.35, dz - 0.7));
    rec.nod = 0;
    tickers.push((dt, t) => { head.rotation.y = Math.sin(t * 0.5) * 0.18; torso.scale.y = 1 + Math.sin(t * 1.6) * 0.006; if (rec.nod > 0) { rec.nod = Math.max(0, rec.nod - dt); head.rotation.x = Math.sin((1 - rec.nod / 1.2) * Math.PI * 2) * 0.22; } else head.rotation.x *= 0.9; });
    // plants
    [[-8.2, -9.2], [8.2, -9.2], [-8.2, 2.2], [8.2, 2.2]].forEach(([x, z]) => { cyl(x, 0.3, z, 0.32, 0.26, 0.6, M.copper, scene, 40); const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 24), M.boxwood); p.position.set(x, 1.05, z); scene.add(p); colBox(x, z, 0.7, 0.7); });
    box(-3, 0.4, 1.4, 0.4, 0.8, 0.4, M.copper); // waiting bench
    bbox(5.2, 0.38, -9.2, 8.2, 0.44, -8.5, M.timber); bbox(5.4, 0, -9.1, 5.5, 0.38, -8.6, M.char); bbox(7.9, 0, -9.1, 8.0, 0.38, -8.6, M.char); colBox(6.7, -8.85, 3, 0.7);
  }
  take(snapD);
  // information point is built after makeDigger() so the yard machine can be reused at miniature scale
  let info = { rooms: {}, sheen: () => {} };

  const snapE = snap();                   // v0.6.2: rooms get batched too (furniture merged per material)
  // ---------- DESIGN room (R1): house platform anchor, wall stills, samples ----------
  const houseAnchor = place('design', () => {
  const houseAnchor = new THREE.Group(); houseAnchor.position.set(-16, 0.02, -6.5); houseAnchor.rotation.y = Math.PI / 2; scene.add(houseAnchor);
  {
    // v0.7.8: the old platform for the invented rectangular house is gone (the roundhouse builds itself in the hall)
    // v0.7.9: the three stills of the invented rectangular house are gone from this wall
    // sample shelf + drawing board
    rb(-20.9, 0.7, -5.4, -20.3, 0.76, -4.6, M.oakTop, 0.02); rb(-20.85, 0, -5.35, -20.35, 0.7, -4.65, M.whiteInt, 0.03); rb(-20.7, 0.76, -5.15, -20.5, 0.94, -4.85, M.stone, 0.02); rb(-20.7, 0.76, -5.33, -20.5, 0.94, -5.18, M.timberLight, 0.02); colBox(-20.6, -5.0, 0.7, 0.9); blobAt(-20.6, -5.0, 1.1, 1.3);   // v0.8.8: 4.3 m nearer, it stays in the smaller hall
    const bd = rb(-19.22, 0.5, -4.35, -19.18, 1.4, -3.05, M.paper, 0.015); bd.rotation.z = -0.25; rb(-19.375, 0, -3.725, -19.325, 0.8, -3.675, M.char, 0.02); colBox(-19.3, -3.7, 0.6, 1.4); blobAt(-19.3, -3.7, 0.9, 1.6);
    view('design', V(-20.9, 1.85, -4.6), V(1, 0, 0), { w: 5.0, h: 2.2 }, { minD: 3 }); marker('design', 0, V(-20.8, 2.6, -4.0));
    pushZone('design');
  }
  // v0.7.8: the roundhouse portal is replaced by the drafting table in the hall (js/rooms/roundhouse-build.js)
  return houseAnchor;
  });

  // ---------- ANIMATION room (R2): looping screen + storyboards ----------
  const anim = {}; let webScreen = null, webFrame = null;
  place('animation', () => {
    // v0.9.2: the screen shows the real Roundhouse project under a looping sun (js/rooms/anim-screen.js, its own scene + render target)
    const thumbs = [0, 1, 2, 3].map((i) => ({ canvas: Art.storyboard(i) }));
    const scr = createAnimScreen({ M, phone: isPhoneish(), thumbs }); anim.screen = scr; anim.tex = scr.rt.texture;
    const fr0 = frame(null, 3.6, 2.03, V(WALLW, 2.3, -13.5), Math.PI / 2, 'animation', { mat: M.char, border: 0.08, tex: scr.rt.texture });   // v0.7.4: smaller, it shares the 3D room
    scr.setPic(fr0.g);
    thumbs.forEach((th, i) => { const f = frame(th.canvas, 0.8, 0.5, V(WALLW, 0.72, -12.075 - i * 0.95), Math.PI / 2, 'animation', { mat: M.copper, border: 0.03 }); th.tex = f.art.material.map; });
    { const h = new THREE.Mesh(fxUV(new THREE.PlaneGeometry(4.8, 3.0), 0), glowM); h.rotation.y = Math.PI / 2; h.position.set(-21 + TZ / 2 + 0.008, 2.3, -13.5); h.renderOrder = 2; scene.add(h); }
    view('animation', V(-20.9, 1.6, -13.5), V(1, 0, 0), { w: 4.0, h: 3.0 }, { minD: 3 }); marker('animation', 0, V(-20.8, 3.55, -12.0));
    pushZone('animation');
  });

  // ---------- PLANNING room (R3) ----------
  place('planning', () => {
    [[Art.sheetPlan(), -2.0], [Art.sheetCut(), 0], [Art.sheetMat(), 2.0]].forEach(([c, dz]) => frame(c, 1.2, 1.6, V(WALLW, 1.85, -20.5 + dz), Math.PI / 2, 'planning', { mat: M.timberDark, border: 0.05 }));
    // v0.7.8: planning table and chairs removed (the roundhouse model stands here now)
    view('planning', V(-20.9, 1.75, -20.5), V(1, 0, 0), { w: 5.0, h: 2.1 }, { minD: 3 }); marker('planning', 0, V(-20.8, 2.85, -17.8));
    pushZone('planning');
  });
  // ---------- v0.7.8 HOUSE-PROCESS HALL: self-building roundhouse + drafting table ----------
  pushZone('hall');
  const rhHall = createRoundhouseHall(null, { scene, M, pick, tex, langDraw, colBox, blobAt, center: [-15.3, -21.6], scale: 0.34, table: [-12.7, -13.0, 0], platform: 0.55 });   // v0.8.5: raised open platform
  { const n = new THREE.Vector3(0, Math.sin(0.65), Math.cos(0.65)); const c = new THREE.Vector3(-12.7, 0.93, -13.12);
    view('roundhouse', c, n, { w: 1.6, h: 1.15 }, { sizeP: { w: 1.4, h: 1.6 }, minD: 1.6 }); marker('roundhouse', 0, new THREE.Vector3(-12.05, 1.75, -13.4)); }
  // ---------- WEBSITES room (R4) ----------
  place('websites', () => {
    // v0.9.3 (draft): the big screen behind the table plays "how a website is built" (js/rooms/web-story.js); the table keeps a small laptop that mirrors it
    const wscr = createWebScreen({ phone: isPhoneish() }); webScreen = wscr;
    const wfr = frame(null, 5.0, 3.75, V(WALLW, 2.25, -27.7), Math.PI / 2, 'websites', { mat: M.char, border: 0.08, tex: wscr.tex }); webFrame = wfr.g;
    rb(-19.6, 0.7, -29.6, -18.2, 0.75, -25.4, M.oakTop, 0.02); [[-19.5, -29.5], [-18.3, -29.5], [-19.5, -25.5], [-18.3, -25.5]].forEach(([x, z]) => rb(x - 0.025, 0, z - 0.025, x + 0.025, 0.7, z + 0.025, M.copper, 0.012)); colBox(-18.9, -27.5, 1.6, 4.4); blobAt(-18.9, -27.5, 2.2, 5.0);
    { const lg = new THREE.Group(); lg.position.set(-19.0, 0.75, -27.5); scene.add(lg); rb(-0.12, 0, -0.2, 0.12, 0.012, 0.2, M.bezel, 0.005, lg);
      const lid = new THREE.Group(); lid.position.set(-0.12, 0.012, 0); lid.rotation.z = 0.32; lg.add(lid); rb(-0.006, 0, -0.2, 0.006, 0.25, 0.2, M.bezel, 0.01, lid);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.225), new THREE.MeshBasicMaterial({ map: wscr.tex, toneMapped: false })); sc.rotation.y = Math.PI / 2; sc.position.set(0.0075, 0.13, 0); lid.add(sc); }
    rb(-18.85, 0.75, -28.2, -18.55, 0.765, -27.95, M.bezel, 0.006);
    view('websites', V(-20.9, 2.25, -27.7), V(1, 0, 0), { w: 5.0, h: 3.75 }, { minD: 4 }); marker('websites', 0, V(-20.8, 3.75, -25.4));
    pushZone('websites');
  });
  // v0.8.5 (AP-18) Aperto Platform wall; v0.8.8: in its own room at the far end of the office wing (west wall), sign at the hall door
  pushZone('platform');
  [-11.75, -10.25].forEach((x) => cyl(x, (3.795 + HW) / 2, -26.62, 0.006, 0.006, HW - 3.795, M.char, scene, 4));
  const platformWall = createPlatformWall({ scene, M, frame, langDraw, tickers, view, marker, x: WALLW, phone: (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) || Math.min(innerWidth, innerHeight) < 600, camera: () => (window.__showroom && window.__showroom.camera ? window.__showroom.camera.position : null) });
  // ---------- DIGGER factory (used small at the rental desk, full size in the yard) ----------
  function makeDigger() {
    const g = new THREE.Group(); const mB = M.blueMachine.clone(), mD = M.digDark.clone(); mB.envMapIntensity = 0.12; mD.envMapIntensity = 0.12; mB.metalness = 0.15; mD.metalness = 0.05;   // v0.8.4: own materials per machine (shared ones rendered with a stale orange program in the yard)
     const add = (x, y, z, w, h, d, m) => box(x, y, z, w, h, d, m, g);
    [-0.37, 0.37].forEach((z) => { add(0, 0.14, z, 1.5, 0.28, 0.22, mD); [0.66, -0.66].forEach((x) => { const w = cyl(x, 0.17, z, 0.17, 0.17, 0.22, mD, g, 14); w.rotation.x = Math.PI / 2; }); });
    add(0.05, 0.42, 0, 0.9, 0.16, 0.9, mD); rb(-0.725, 0.61, -0.45, 0.325, 1.11, 0.45, mB, 0.08, g); rb(-0.77, 0.61, -0.43, -0.47, 1.03, 0.43, mB, 0.1, g);
    rb(-0.47, 1.12, -0.42, 0.22, 1.98, 0.42, M.glassFront, 0.05, g); add(0.2, 0.66, 0, 0.45, 0.28, 0.5, mB); add(1.0, 0.28, 0, 0.1, 0.34, 1.04, mB);
    [[-0.45, -0.4], [-0.45, 0.4], [0.2, -0.4], [0.2, 0.4]].forEach(([x, z]) => add(x, 1.5, z, 0.05, 1.15, 0.05, mB)); add(-0.12, 2.08, 0, 0.8, 0.05, 0.95, mB); add(-0.25, 1.2, 0, 0.35, 0.1, 0.4, mD); add(-0.38, 1.4, 0, 0.1, 0.4, 0.4, mD);
    const boom = add(0.6, 1.05, 0, 1.0, 0.13, 0.13, mB); boom.geometry.translate(0.5, 0, 0); boom.rotation.z = 0.5; boom.position.set(0.2, 0.95, 0);
    const stick = add(0, 0, 0, 0.9, 0.1, 0.1, mB); stick.geometry.translate(0.45, 0, 0); stick.position.set(0.2 + Math.cos(0.5), 0.95 + Math.sin(0.5), 0); stick.rotation.z = -0.95;
    const bk = new THREE.Group(); bk.position.set(stick.position.x + Math.cos(-0.95) * 0.9, stick.position.y + Math.sin(-0.95) * 0.9, 0); bk.rotation.z = -2.0; g.add(bk);
    box(0.12, 0, 0, 0.28, 0.05, 0.36, M.steel, bk); box(0.0, -0.1, 0, 0.06, 0.24, 0.36, M.steel, bk); box(0.12, -0.22, 0, 0.28, 0.04, 0.36, M.steel, bk); return g;
  }
  // ---------- INFORMATION POINT: a true miniature of Aperto Plaza on a pedestal ----------
  take(snapE, true);
  info = buildMiniPlaza({ M, Art, tex, box, bbox, cyl, rrPath, makeDigger, BUILDING_NAME, SLOGAN, pick, langDraw });
  scene.add(info.root);
  colBox(4.0, -5.55, 2.75, 2.2);
  view('info', info.viewClosed.center, info.viewClosed.normal, info.viewClosed.size, { sizeP: info.viewClosed.sizeP, minD: info.viewClosed.minD });
  marker('info', 0, V(4.0, 1.85, -5.55));

  info.root.userData.noBatch = true;
  const snapF = snap();
  // ---------- RENTAL desk (R5) ----------
  place('rental', () => {
    // v0.9.3 (AP-30): a proper rental desk. A counter with timber front, a sign, keys on a board, paperwork, a laptop showing the
    // calendar days, a lamp, a leaflet stand and the blue mini digger on a plinth. Rental is by the day, so no hour meter.
    rb(-20.4, 0, -35.55, -19.0, 1.0, -33.45, M.white, 0.12, scene, 4); rb(-20.5, 1.0, -35.6, -18.9, 1.05, -33.4, M.oakTop, 0.025); bbox(-19.0, 0.03, -35.45, -18.97, 0.05, -33.55, M.led, ext); colBox(-19.7, -34.5, 1.6, 6); blobAt(-19.6, -34.5, 2.4, 7.0);
    for (let z = -35.45; z < -33.5; z += 0.2) bbox(-19.0, 0.12, z, -18.965, 0.94, z + 0.14, M.timberLight);   // timber slat front
    bbox(-19.0, 0.9, -35.5, -18.955, 0.95, -33.5, M.copper); bbox(-19.0, 0.1, -35.5, -18.955, 0.14, -33.5, M.copper);
    // behind the counter: stool, shelf with binders, key board, wall frames
    cyl(-20.62, 0.36, -33.75, 0.17, 0.17, 0.04, M.charInt, scene, 14); cyl(-20.62, 0.17, -33.75, 0.025, 0.025, 0.34, M.steel, scene, 8); cyl(-20.62, 0.01, -33.75, 0.17, 0.17, 0.02, M.steel, scene, 14);
    bbox(-20.93, 1.55, -34.15, -20.88, 2.15, -33.05, M.timberDark); [0, 1, 2, 3].forEach((i) => { const k = cyl(-20.84, 1.9 - (i % 2) * 0.3, -34.0 + i * 0.25, 0.015, 0.015, 0.05, M.copper); k.rotation.z = Math.PI / 2; bbox(-20.85, 1.84 - (i % 2) * 0.3, -34.03 + i * 0.25, -20.835, 1.9 - (i % 2) * 0.3, -33.97 + i * 0.25, i === 1 ? M.blueMachine : M.paper); });
    bbox(-20.92, 1.2, -36.1, -20.6, 1.23, -35.55, M.timberDark); [[-36.06, M.orange], [-35.97, M.copper], [-35.88, M.charInt], [-35.79, M.paper], [-35.7, M.blueMachine]].forEach(([z, m]) => bbox(-20.9, 1.23, z, -20.7, 1.5, z + 0.07, m));
    const sg = frame(Art.rentalSign(), 2.0, 0.65, V(WALLW, 3.0, -34.5), Math.PI / 2, 'rental', { mat: M.charInt, border: 0.05 });
    frame(Art.rentDays(), 1.2, 0.586, V(WALLW, 2.12, -35.45), Math.PI / 2, 'rental', { mat: M.charInt, border: 0.04 }); frame(Art.attach(), 1.3, 0.542, V(WALLW, 2.0, -33.65), Math.PI / 2, 'rental', { mat: M.copper, border: 0.04 });
    void sg;
    // on the counter: the blue mini digger on a plinth, the counter card, paperwork, keys, laptop, lamp, leaflets
    rb(-19.95, 1.05, -35.45, -19.4, 1.12, -34.75, M.timberDark, 0.02); const small = makeDeskDigger(0.2); small.position.set(-19.68, 1.12, -35.1); small.rotation.y = Math.PI / 2 + 0.25; scene.add(small); pickAll(small, 'rental', 0);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ map: tex(Art.plainSign('Aluguer', 'Hire')), toneMapped: false })); card.position.set(-19.2, 1.2, -34.55); card.rotation.set(-0.22, Math.PI / 2, 0); scene.add(card); pick(card, 'rental', 0); bbox(-19.3, 1.05, -34.68, -19.25, 1.12, -34.42, M.timberDark);
    rb(-19.55, 1.05, -34.35, -19.12, 1.065, -33.9, M.paper, 0.004); rb(-19.5, 1.065, -34.3, -19.1, 1.08, -33.86, M.paper, 0.004).rotation.y = 0.12; bbox(-19.62, 1.065, -34.3, -19.58, 1.075, -33.85, M.charInt); cyl(-19.3, 1.1, -33.8, 0.007, 0.007, 0.15, M.blueMachine, scene, 6).rotation.z = Math.PI / 2 - 0.2;   // pad, agreement, pen
    rb(-19.5, 1.05, -33.85, -19.15, 1.062, -33.5, M.copper, 0.01); [0, 1].forEach((i) => { const k = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 14), M.steel); k.rotation.x = Math.PI / 2; k.position.set(-19.4 + i * 0.1, 1.07, -33.7 + i * 0.03); scene.add(k); bbox(-19.38 + i * 0.1, 1.064, -33.7 + i * 0.03 - 0.005, -19.3 + i * 0.1, 1.07, -33.7 + i * 0.03 + 0.005, M.steel); }); rb(-19.3, 1.065, -33.62, -19.25, 1.072, -33.55, M.blueMachine, 0.003);   // key tray, two keys, blue tag
    rb(-20.1, 1.05, -34.05, -19.7, 1.062, -33.6, M.char, 0.01); const lap = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.23), new THREE.MeshBasicMaterial({ map: tex(Art.rentDays()), toneMapped: false })); const lg = new THREE.Group(); lg.position.set(-20.1, 1.062, -33.82); lg.rotation.y = Math.PI / 2; scene.add(lg); const lb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.012), M.char); lb.position.set(0, 0.13, 0); lb.rotation.x = -0.28; lg.add(lb); lap.position.set(0, 0.13, 0.008); lap.rotation.x = -0.28; lg.add(lap);
    cyl(-20.25, 1.065, -34.45, 0.07, 0.07, 0.03, M.copper, scene, 14); cyl(-20.25, 1.25, -34.45, 0.008, 0.008, 0.36, M.steel, scene, 6); cyl(-20.2, 1.43, -34.45, 0.012, 0.09, 0.14, M.copper, scene, 12).rotation.z = 0.6; cyl(-20.165, 1.37, -34.45, 0.014, 0.014, 0.02, M.led, scene, 8);   // desk lamp
    [-33.55, -33.75].forEach((z, i) => rb(-19.9, 1.05, z - 0.08, -19.75, 1.2 + i * 0.03, z + 0.08, i ? M.orange : M.paper, 0.01));   // leaflets
    // v0.8.4: the two copper bollards stayed behind when the stall moved into the yard
    poolAt(-19.0, -34.5, 3.4, 6.5);
    view('rental', V(-20.4, 1.2, -34.5), V(1, 0, 0), { w: 4.6, h: 2.3 }, { minD: 3 }); marker('rental', 0, V(-19.7, 1.75, -34.7));
    pushZone('rental');
  });

  // ---------- COURTYARD: Abundia map table, pots, bench ----------
  place('abundia', () => {
    const tx = 6.9, tz = -25;
    [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]].forEach(([x, z]) => bbox(tx + x - 0.07, 0, tz + z - 0.07, tx + x + 0.07, 0.8, tz + z + 0.07, M.stone, ext));
    const top = new THREE.Group(); top.position.set(tx, 0.92, tz); top.rotation.z = 0.0; scene.add(top);
    rb(-0.7, -0.16, -1.3, 0.7, 0.0, 1.3, M.stone, 0.05, top); const mp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), new THREE.MeshBasicMaterial({ map: tex(Art.mapPic()), toneMapped: false })); mp.rotation.x = -Math.PI / 2; mp.position.y = 0.012; top.add(mp);
    const gls = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.45), new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); gls.rotation.x = -Math.PI / 2; gls.position.y = 0.05; gls.renderOrder = 3; top.add(gls);
    const hm = new THREE.MeshStandardMaterial({ color: 0xd5223a, emissive: 0x5a0d18, roughness: 0.4 }), hg = new THREE.MeshStandardMaterial({ color: 0x1f6b3a, emissive: 0x0a2a15, roughness: 0.4 });
    const hearts = [];
    [[-0.3, -0.7, hg], [0.25, 0.2, hm], [-0.2, 0.7, hg], [0.3, -0.35, hm], [0.0, 1.0, hg]].forEach(([x, z, m], i) => { const h = new THREE.Group(); h.position.set(x, 0.1, z); const a = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), m), b = a.clone(); a.position.x = -0.035; b.position.x = 0.035; const c = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 8), m); c.rotation.x = Math.PI; c.position.y = -0.07; c.scale.z = 0.6; a.scale.z = b.scale.z = 0.6; h.add(a, b, c); top.add(h); hearts.push(h); });
    tickers.push((dt, t) => hearts.forEach((h, i) => { h.position.y = 0.12 + Math.sin(t * 2 + i) * 0.015; }));
    top.traverse((m) => m.isMesh && pick(m, 'abundia', 0));
    colBox(tx, tz, 1.6, 2.8); rb(8.1, 0.38, tz - 1.4, 8.5, 0.45, tz + 1.4, M.timber, 0.03, ext); blobAt(tx, tz, 2.2, 3.4); blobAt(8.3, tz, 0.8, 3.2); bbox(8.45, 0, tz - 1.3, 8.52, 0.4, tz - 1.2, M.char, ext); bbox(8.45, 0, tz + 1.2, 8.52, 0.4, tz + 1.3, M.char, ext); colBox(8.3, tz, 0.5, 3);
    const pl = document.createElement('canvas'); pl.width = 640; pl.height = 200; const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.2), new THREE.MeshBasicMaterial({ map: tex(pl), toneMapped: false })); pm.position.set(tx - 0.69, 0.76, tz); pm.rotation.y = -Math.PI / 2; pm.visible = false;
    [[5.2, -29.5, 0.25], [7.8, -30.5, 0.2], [5.5, -20.5, 0.2]].forEach(([x, z, r]) => { cyl(x, r * 0.8, z, r, r * 0.75, r * 1.6, M.copper, ext); const hb = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.9, 1), M.leaf); hb.position.set(x, r * 2, z); ext.add(hb); });
    // abundia name plate (small, both languages)
    const plate2 = document.createElement('canvas'); plate2.width = 640; plate2.height = 220; langDraw.push((L) => { const x = plate2.getContext('2d'); x.fillStyle = '#b9703f'; x.fillRect(0, 0, 640, 220); x.fillStyle = '#3a2112'; x.textAlign = 'center'; x.font = '700 64px Georgia, serif'; x.fillText('Abundia', 320, 90); x.font = '28px sans-serif'; x.fillText(L === 'pt' ? 'abundance + dia — um dia cheio de abundância' : 'abundance + dia — a day full of abundance', 320, 150); pp.material.map.needsUpdate = true; });
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.31), new THREE.MeshBasicMaterial({ map: tex(plate2), toneMapped: false })); pp.rotation.x = -Math.PI / 2 + 0.5; pp.position.set(tx - 0.2, 0.68, tz + 1.75); scene.add(pp); bbox(tx - 0.65, 0.0, tz + 1.7, tx + 0.25, 0.55, tz + 1.8, M.charInt);
    view('abundia', V(tx, 0.95, tz), V(-0.62, 0.78, 0), { w: 3.0, h: 1.6 }, { sizeP: { w: 2.8, h: 2.8 }, minD: 2.6 }); marker('abundia', 0, V(tx, 1.7, tz));
    pushZone('abundia');
  });
  take(snapF, true);
  // ---------- v0.3 COURTYARD GARDEN NURSERY (west half of the courtyard) ----------
  const nursery = place('nursery', () => buildNursery({ scene, M, cyl, box, bbox, pick, view, marker, colBox, langDraw, tex, tickers }));
  pushZone('nursery');
  [-16, -27].forEach((z) => warmPt(-4.2, 3.2, z, 9, 11));

  // ---------- 365 DAYS garden room (R6) — walkable site, v0.5.0 ----------
  const snapDays = snap();               // v0.6.2: static stands / pots / tables merge; boards + items stay pickable and untouched
  const days = place('days', () => buildDaysRoom({ scene, M, box, bbox, cyl, colBox, pick, view, marker, langDraw, tex, tickers, std, warm }));
  pushZone('days');
  take(snapDays, true);

  const snapG = snap();
  // ---------- WORKSHOP hall (R7): forge, anvil, welding bay, copper bench, tool wall, mechanics ----------
  const shop = {}; let forge = null;
  place('workshop', () => {
    const g = new THREE.Group(); scene.add(g);
    // v0.8.2 traditional forge in the east wall: brick hearth, coals, flames, hood + chimney (js/rooms/forge.js), with its own story
    forge = createForge({ scene, M, tex, Art, tickers, box, bbox, cyl, colBox, pick, forgeLight, blobAt });
    shop.fire = forge.parts.flames;
    // anvil
    const av = new THREE.Group(); av.position.set(17.4, 0, -17.5); scene.add(av); shop.anvil = av;
    cyl(0, 0.35, 0, 0.3, 0.35, 0.7, M.timberDark, av, 12); box(0, 0.78, 0, 0.7, 0.14, 0.26, M.steel, av); box(0, 0.88, 0, 0.5, 0.08, 0.34, M.steel, av); const horn = cyl(0.42, 0.85, 0, 0.0, 0.1, 0.4, M.steel, av, 10); horn.rotation.z = -Math.PI / 2;
    colBox(17.4, -17.5, 1.2, 0.9);
    const hammer = new THREE.Group(); hammer.position.set(17.2, 0.95, -17.5); scene.add(hammer); box(0, 0.15, 0, 0.03, 0.34, 0.03, M.timberDark, hammer); box(0, 0.33, 0, 0.14, 0.07, 0.07, M.steel, hammer); shop.hammer = hammer; hammer.rotation.z = 0.5;
    const glowPiece = box(17.5, 0.99, -17.5, 0.28, 0.04, 0.05, new THREE.MeshBasicMaterial({ color: 0xff6a1a })); glowPiece.rotation.y = 0.2; glowPiece.userData.noBatch = true; forge.bind({ hammer, glow: glowPiece });
    // copper bench + one invented detail (a bracket / copper fitting)
    rb(11.2, 0.85, -14.4, 14.6, 0.93, -13.0, M.oakTop, 0.025); [[11.3, -14.3], [14.5, -14.3], [11.3, -13.1], [14.5, -13.1]].forEach(([x, z]) => rb(x - 0.05, 0, z - 0.05, x + 0.05, 0.85, z + 0.05, M.char, 0.02)); rb(11.3, 0.18, -14.3, 14.5, 0.22, -13.1, M.timberDark, 0.015); colBox(12.9, -13.7, 3.4, 1.4); blobAt(12.9, -13.7, 4.2, 2.2);
    const cv = cyl(12.0, 1.06, -13.7, 0.15, 0.1, 0.28, M.copper, scene); cyl(12.0, 1.24, -13.7, 0.07, 0.13, 0.08, M.copper, scene); const pipe = cyl(13.1, 0.97, -13.7, 0.04, 0.04, 0.7, M.copper, scene); pipe.rotation.z = Math.PI / 2; box(13.9, 0.97, -13.7, 0.2, 0.04, 0.14, M.steel);
    const vice = box(14.2, 1.0, -14.0, 0.2, 0.15, 0.12, M.steel);
    // v0.8.4 (AP-13) a professional workplace. EAST wall, south of the forge: a long workbench with drawers, a vise, a pegboard tool wall and shelves.
    // (the two crates and the story board's timber bench that looked like a couch are gone; the board now hangs north of the forge)
    { const X0 = 20.12, X1 = 20.86, Z0 = -26.7, Z1 = -20.5, TOPY = 0.9, wb = [];
      wb.push(rb(X0 - 0.04, TOPY - 0.06, Z0, X1, TOPY, Z1, M.oakTop, 0.02));
      [Z0 + 0.05, -23.6, Z1 - 0.05].forEach((z) => { bbox(X0, 0, z - 0.04, X0 + 0.06, TOPY - 0.06, z + 0.04, M.char); bbox(X1 - 0.06, 0, z - 0.04, X1, TOPY - 0.06, z + 0.04, M.char); });
      bbox(X0, 0.12, Z0, X1, 0.16, Z1, M.char);
      bbox(X0 + 0.04, 0.16, Z0 + 0.05, X1 - 0.04, 0.19, Z1 - 0.05, M.timberDark);
      [[-26.45, -25.15], [-22.1, -20.8]].forEach(([za, zb]) => { bbox(X0 + 0.01, 0.2, za, X1 - 0.02, TOPY - 0.07, zb, M.charInt);
        for (let i = 0; i < 5; i++) { const y = 0.26 + i * 0.12; bbox(X0 - 0.005, y, za + 0.03, X0 + 0.01, y + 0.1, zb - 0.03, M.steel); bbox(X0 - 0.02, y + 0.045, (za + zb) / 2 - 0.12, X0 - 0.005, y + 0.06, (za + zb) / 2 + 0.12, M.copper); } });
      { const vz = -21.0; bbox(X0 - 0.12, TOPY, vz - 0.12, X0 + 0.14, TOPY + 0.07, vz + 0.12, M.charInt); bbox(X0 - 0.16, TOPY + 0.07, vz - 0.11, X0 - 0.08, TOPY + 0.2, vz + 0.11, M.char); bbox(X0 + 0.02, TOPY + 0.07, vz - 0.11, X0 + 0.1, TOPY + 0.2, vz + 0.11, M.char);
        const sc = cyl(X0 - 0.3, TOPY + 0.12, vz, 0.014, 0.014, 0.32, M.steel, scene, 8); sc.rotation.z = Math.PI / 2; cyl(X0 - 0.46, TOPY + 0.12, vz, 0.01, 0.01, 0.22, M.steel, scene, 6); }
      bbox(X1 - 0.02, 1.08, Z0 + 0.15, X1, 2.3, Z1 - 0.15, M.timberLight);
      bbox(X1 - 0.025, 1.06, Z0 + 0.13, X1, 1.08, Z1 - 0.13, M.timberDark); bbox(X1 - 0.025, 2.3, Z0 + 0.13, X1, 2.32, Z1 - 0.13, M.timberDark);
      const TX = X1 - 0.025;
      for (let i = 0; i < 9; i++) { const z = Z0 + 0.5 + i * 0.6, k = i % 3;
        if (k === 0) { bbox(TX - 0.03, 1.55, z - 0.02, TX, 1.85, z + 0.02, M.timberDark); bbox(TX - 0.05, 1.82, z - 0.07, TX, 1.88, z + 0.07, M.steel); }
        if (k === 1) { bbox(TX - 0.02, 1.3, z - 0.012, TX, 1.6, z + 0.012, M.steel); bbox(TX - 0.025, 1.6, z - 0.035, TX, 1.66, z + 0.035, M.steel); }
        if (k === 2) { bbox(TX - 0.03, 1.45, z - 0.015, TX, 1.75, z + 0.015, M.orange); bbox(TX - 0.02, 1.75, z - 0.004, TX, 1.9, z + 0.004, M.steel); }
        bbox(TX - 0.02, 2.0, z - 0.1, TX, 2.04, z + 0.1, M.steel); bbox(TX - 0.02, 2.04, z - 0.02, TX, 2.22, z + 0.02, M.steel); }
      [2.52, 2.92].forEach((y) => { bbox(X1 - 0.32, y, Z0 + 0.1, X1, y + 0.03, Z1 - 0.1, M.timberDark); let n = 0; for (let z = Z0 + 0.35; z < Z1 - 0.3; z += 0.55) { const big = (n++ % 2) === 0; bbox(X1 - 0.28, y + 0.03, z - 0.17, X1 - 0.04, y + (big ? 0.26 : 0.18), z + 0.17, big ? M.orange : M.charInt); } });
      [-26.2, -23.6, -21.0].forEach((z) => bbox(X1 - 0.3, 2.3, z - 0.02, X1, 2.95, z + 0.02, M.char));
      bbox(20.35, TOPY, -24.6, 20.55, TOPY + 0.07, -24.25, M.orange); const gd = cyl(20.45, TOPY + 0.1, -24.2, 0.05, 0.05, 0.02, M.steel, scene, 12); gd.rotation.x = Math.PI / 2;
      bbox(20.3, TOPY, -23.0, 20.7, TOPY + 0.14, -22.55, M.timber); bbox(20.25, TOPY, -25.7, 20.75, TOPY + 0.01, -25.68, M.steel);
      colBox((X0 + X1) / 2 - 0.05, (Z0 + Z1) / 2, X1 - X0 + 0.15, Z1 - Z0); blobAt((X0 + X1) / 2, (Z0 + Z1) / 2, 1.3, 6.6);
      shop.bench = wb; }
    // WEST side: welding machine on a cart with a gas bottle, a generator, a vertical steel stock rack and a sheet-metal rack.
    { const cx = 10.15, cz = -22.65;
      bbox(cx - 0.3, 0.18, cz - 0.42, cx + 0.3, 0.22, cz + 0.42, M.char); bbox(cx - 0.3, 0.5, cz - 0.42, cx + 0.3, 0.53, cz + 0.42, M.char);
      [[-0.27, -0.39], [0.27, -0.39], [-0.27, 0.39], [0.27, 0.39]].forEach(([dx, dz]) => bbox(cx + dx - 0.015, 0.1, cz + dz - 0.015, cx + dx + 0.015, 0.53, cz + dz + 0.015, M.char));
      [[-0.22, -0.36], [0.22, -0.36], [-0.22, 0.36], [0.22, 0.36]].forEach(([dx, dz]) => { const w = cyl(cx + dx, 0.07, cz + dz, 0.07, 0.07, 0.04, M.rubber, scene, 12); w.rotation.z = Math.PI / 2; });
      rb(cx - 0.2, 0.53, cz - 0.3, cx + 0.2, 0.92, cz + 0.22, M.blueMachine, 0.02);
      bbox(cx + 0.2, 0.62, cz - 0.24, cx + 0.205, 0.86, cz + 0.16, M.charInt); [cz - 0.15, cz - 0.02].forEach((z) => { const k = cyl(cx + 0.22, 0.8, z, 0.025, 0.025, 0.03, M.char, scene, 10); k.rotation.z = Math.PI / 2; });
      bbox(cx + 0.205, 0.66, cz + 0.06, cx + 0.21, 0.7, cz + 0.12, M.led);
      cyl(cx, 0.85, cz + 0.33, 0.1, 0.1, 1.3, M.gasBottle, scene, 16); cyl(cx, 1.53, cz + 0.33, 0.06, 0.1, 0.07, M.gasBottle, scene, 12); cyl(cx, 1.6, cz + 0.33, 0.025, 0.025, 0.08, M.copper, scene, 8);
      bbox(cx - 0.3, 1.0, cz + 0.42, cx + 0.3, 1.04, cz + 0.44, M.char);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 18), M.rubber); coil.position.set(cx + 0.31, 0.72, cz + 0.28); coil.rotation.y = Math.PI / 2; scene.add(coil);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), M.char); helmet.position.set(cx - 0.02, 0.98, cz - 0.08); scene.add(helmet);
      colBox(cx, cz, 0.75, 1.0); blobAt(cx, cz, 1.0, 1.2); shop.welder = helmet; }
    { const gx = 10.35, gz = -24.45;
      [[-0.32, -0.25], [0.32, -0.25], [-0.32, 0.25], [0.32, 0.25]].forEach(([dx, dz]) => bbox(gx + dx - 0.02, 0, gz + dz - 0.02, gx + dx + 0.02, 0.6, gz + dz + 0.02, M.char));
      bbox(gx - 0.34, 0.58, gz - 0.27, gx + 0.34, 0.62, gz + 0.27, M.char); bbox(gx - 0.34, 0.02, gz - 0.27, gx + 0.34, 0.06, gz + 0.27, M.char);
      rb(gx - 0.26, 0.08, gz - 0.2, gx + 0.08, 0.44, gz + 0.2, M.orange, 0.04); const alt = cyl(gx + 0.17, 0.25, gz, 0.15, 0.15, 0.28, M.char, scene, 16); alt.rotation.z = Math.PI / 2;
      rb(gx - 0.24, 0.44, gz - 0.18, gx + 0.24, 0.56, gz + 0.18, M.orange, 0.04); cyl(gx - 0.12, 0.58, gz, 0.04, 0.04, 0.03, M.char, scene, 10);
      bbox(gx + 0.31, 0.2, gz - 0.12, gx + 0.33, 0.36, gz + 0.12, M.charInt);
      colBox(gx, gz, 0.8, 0.65); blobAt(gx, gz, 1.0, 0.9); }
    { const rx0 = 9.18, rx1 = 9.75, rz0 = -27.6, rz1 = -25.6;
      [rz0 + 0.03, rz1 - 0.03].forEach((z) => { bbox(rx0, 0, z - 0.03, rx0 + 0.05, 2.5, z + 0.03, M.char); bbox(rx1 - 0.05, 0, z - 0.03, rx1, 2.5, z + 0.03, M.char); });
      [0.12, 1.3, 2.4].forEach((y) => { bbox(rx0, y, rz0, rx1, y + 0.04, rz0 + 0.06, M.char); bbox(rx0, y, rz1 - 0.06, rx1, y + 0.04, rz1, M.char); bbox(rx1 - 0.04, y, rz0, rx1, y + 0.04, rz1, M.char); });
      for (let i = 0; i < 14; i++) { const z = rz0 + 0.15 + i * 0.13, h = 2.0 + ((i * 37) % 5) * 0.08, x = rx0 + 0.15 + (i % 3) * 0.13;
        if (i % 2) { const t = cyl(x, h / 2 + 0.16, z, 0.025, 0.025, h, M.steel, scene, 10); t.rotation.z = -0.05; }
        else { const t = bbox(x - 0.02, 0.16, z - 0.02, x + 0.02, 0.16 + h, z + 0.02, i % 4 ? M.steel : M.charInt); t.rotation.z = -0.05; } }
      colBox((rx0 + rx1) / 2, (rz0 + rz1) / 2, rx1 - rx0 + 0.1, rz1 - rz0); blobAt((rx0 + rx1) / 2, (rz0 + rz1) / 2, 0.9, 2.2); }
    { const sx = 9.55, sz0 = -21.45, sz1 = -20.05;   // keeps 1.5 m clear of the shopCourt door
      bbox(sx - 0.38, 0, sz0, sx + 0.38, 0.12, sz1, M.char);
      [sz0 + 0.02, sz1 - 0.02].forEach((z) => { bbox(sx - 0.38, 0.12, z - 0.02, sx - 0.34, 1.5, z + 0.02, M.char); bbox(sx + 0.34, 0.12, z - 0.02, sx + 0.38, 0.9, z + 0.02, M.char); });
      bbox(sx - 0.38, 1.46, sz0, sx - 0.34, 1.5, sz1, M.char);
      for (let i = 0; i < 6; i++) { const sh = box(sx - 0.24 + i * 0.07, 0.78, (sz0 + sz1) / 2, 0.008, 1.3, sz1 - sz0 - 0.12, i % 2 ? M.steel : M.charInt); sh.rotation.z = 0.2; }
      colBox(sx, (sz0 + sz1) / 2, 0.85, sz1 - sz0 + 0.1); blobAt(sx, (sz0 + sz1) / 2, 1.0, 1.9); }
    blobAt(20.05, -17.5, 2.6, 4.8); blobAt(17.4, -17.5, 1.4, 1.2); poolAt(19.0, -17.5, 4.5, 5.5);
    view('workshop', V(18.6, 1.3, -17.2), V(-1, 0, 0), { w: 4.6, h: 2.6 }, { minD: 3.8 }); marker('workshop', 0, V(17.4, 2.1, -17.5));
    [av, hammer, glowPiece, cv, pipe, vice, ...(shop.bench || []), shop.welder].filter(Boolean).forEach((o) => o.traverse ? o.traverse((m) => m.isMesh && pick(m, 'workshop', 0)) : 0);
    pickAll(g, 'workshop');
    pushZone('workshop');
    // hammer-and-anvil nudge when the anvil is clicked
    shop.hit = 0; tickers.push((dt) => { if (shop.hit > 0) { shop.hit = Math.max(0, shop.hit - dt); const k = 1 - shop.hit / 2.4; hammer.rotation.z = 0.5 - Math.abs(Math.sin(k * Math.PI * 6)) * 1.1 * (1 - k); } else hammer.rotation.z += (0.5 - hammer.rotation.z) * 0.1; });
  });

  // ---------- DIGGER WORK stall (R8) + yard ----------
  place('work', () => {
    const stallSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), new THREE.MeshBasicMaterial({ map: tex(Art.plainSign('Trabalho no terreno', 'Work on the land', '#1c2a22', '#e8d9b4')), toneMapped: false })); stallSign.rotation.y = -Math.PI / 2; stallSign.position.set(20.86, 3.95, -32.5); // v0.7.3: the sign now hangs only on the yard side (template mesh, not added)
    const sg2 = stallSign.clone(); sg2.rotation.y = Math.PI / 2; sg2.position.set(21.15, 3.95, -32.5); scene.add(sg2); pick(sg2, 'work', 1);
    [[-35, 1], [-29.5, 1]].forEach(([z]) => bbox(20.9, 0, z - 0.1, 21.2, 3.9, z + 0.1, M.charInt)); bbox(20.9, 3.8, -35.1, 21.2, 4.4, -29.4, M.charInt);
    // v0.7.3: stall mud mats, rubber mats and chalkboard removed (the room is now Websites)




    // yard machine, rack with attachments, working mound
    const dg = makeDigger(); dg.position.set(25.4, 0.02, -36.6); dg.rotation.y = 0.6; scene.add(dg); pickAll(dg, 'work', 0); colBox(25.4, -36.6, 2.6, 2.6); ref('work').machine = dg;   // v0.8.4: Tom's blue digger, parked static on the LEFT as you come in from the workshop
    const rack = new THREE.Group(); rack.position.set(40, 0, -30); scene.add(rack); bbox(-0.4, 0.28, -2.2, 0.4, 0.34, 2.2, M.charInt, rack); [-2.1, 2.1].forEach((dz) => bbox(-0.3, 0, dz - 0.03, 0.3, 0.28, dz + 0.03, M.charInt, rack));
    box(0, 0.45, -1.6, 0.4, 0.22, 0.5, M.steel, rack); box(0, 0.4, -0.6, 0.4, 0.08, 0.4, M.charInt, rack); [-0.15, 0.15].forEach((x) => box(x, 0.5, -0.6, 0.04, 0.3, 0.04, M.steel, rack)); box(0, 0.42, 0.5, 0.3, 0.16, 0.85, M.steel, rack); box(0, 0.38, 1.6, 0.06, 0.06, 0.7, M.steel, rack); for (let i = 0; i < 6; i++) box(0, 0.34, 1.3 + i * 0.12, 0.28, 0.03, 0.02, M.steel, rack); colBox(40, -30, 0.9, 4.5); pickAll(rack, 'work', 0);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.soil); mound.scale.set(3.0, 1.0, 2.2); mound.position.set(29.2, 0.02, -38.7); scene.add(mound); colBox(29.2, -38.7, 4.0, 2.8);   // sand / dirt pile, left side
    const gravel = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x8e8a80, { roughness: 1 })); gravel.scale.set(1.8, 0.7, 1.6); gravel.position.set(36, 0.02, -39); scene.add(gravel);
    bbox(33.5, 0.0, -28, 33.7, 1.1, -27.8, M.timberDark); // stake
    view('work', V(25.4, 1.0, -36.6), V(0, 0, 1), { w: 4.2, h: 2.4 }, { minD: 6 }); view('work', V(21.3, 3.95, -32.5), V(1, 0, 0), { w: 3.8, h: 1.4 }, { minD: 5 }); marker('work', 0, V(25.4, 2.7, -36.6));
    pushZone('work');
  });

  // ---------- v0.7.3 data-driven pieces (wall panels, placeholders, browser frames, simple furniture) ----------
  const pieceCtx = { scene, M, frame, view, marker, colBox, blobAt, tex, langDraw, rb, pick };
  for (const r of DATA_ROOMS) if (r.pieces || r.views || r.markers) { buildPieces(pieceCtx, r); if (r.pieces) pushZone(r.id); }

  // ---------- v0.4 lived-in office details + v0.6.2 light rebalance (same number of lights, placed where people look) ----------
  warmPt(6, 3.2, -28, 10, 12); warmPt(14, 3.7, -19, 12, 15); warmPt(12.5, 3.2, -4.5, 10, 12);
  // office wing had no lamp of its own: three soft warm lights over the art wall (from the yard's four, which become two)
  [-8, -20.5, -33].forEach((z) => { const l = warmPt(-16.2, 3.5, z, 7.5, 12); l.color.set(0xffc58a); });
  [[23.5, -27], [38, -37.5]].forEach(([x, z]) => { const l = warmPt(x, 4.3, z, 22, 22); l.color.set(0xffd9a0); });
  [[22.5, -26.5], [38, -38]].forEach(([x, z]) => { cyl(x, 2.0, z, 0.05, 0.05, 4.0, M.char); rb(x - 0.28, 4.0, z - 0.28, x + 0.28, 4.1, z + 0.28, M.lampShade, 0.03); bbox(x - 0.24, 3.985, z - 0.24, x + 0.24, 4.0, z + 0.24, M.light); poolAt(x, z, 7, 7); blobAt(x, z, 0.5, 0.5); });
  {
    const rolls = (x, z, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g; };
    // timber desks along the west wall of the office wing, each with drawings, a lamp and a plant
    [[-20.35, -12.6], [-20.35, -19.4]].forEach(([x, z], i) => {
      const g = rolls(x, z); rb(-0.4, 0.72, -0.7, 0.4, 0.76, 0.7, M.oakTop, 0.018, g); [[-0.35, -0.65], [0.35, -0.65], [-0.35, 0.65], [0.35, 0.65]].forEach(([a, b]) => rb(a - 0.022, 0, b - 0.022, a + 0.022, 0.72, b + 0.022, M.char, 0.011, g));
      blobAt(x, z, 1.2, 1.9); blobAt(x + 0.8, z + 0.2, 0.6, 0.6);
      const sh = box(0.02, 0.765, -0.1, 0.5, 0.006, 0.7, M.paper, g); sh.rotation.y = 0.12 * (i - 1.5); const sh2 = box(0.1, 0.771, 0.25, 0.4, 0.004, 0.5, M.whiteInt, g); sh2.rotation.y = -0.2 + 0.1 * i;
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 10), M.paper); roll.rotation.x = Math.PI / 2; roll.position.set(-0.22, 0.8, 0.0); g.add(roll);
      bbox(0.15, 0.76, -0.62, 0.17, 1.0, -0.6, M.char, g); bbox(0.15, 1.0, -0.62, 0.17, 1.02, -0.4, M.char, g); const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 12, 1, true), M.orange); lamp.position.set(0.16, 0.98, -0.34); lamp.rotation.x = Math.PI; g.add(lamp);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), M.copper); pot.position.set(-0.3, 0.81, 0.5); g.add(pot); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), M.leaf); pl.position.set(-0.3, 0.93, 0.5); g.add(pl);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), M.timber); st.position.set(0.8, 0.45, 0.2); g.add(st); [[-0.1, 0], [0.1, 0], [0, 0.1]].forEach(([a, b]) => bbox(0.8 + a - 0.015, 0, 0.2 + b - 0.015, 0.8 + a + 0.015, 0.45, 0.2 + b + 0.015, M.timberDark, g));
    });
  }
  // v0.7.9.1: architectural model display on the empty table by The idea board (look only)
  const tableMaq = createRoundhouseMaquette(null, { scene, M, pick, view, marker, blobAt, tickers });
  // v0.9.3 draft: the table model was an oval base (0.92 m half-length x 0.62 m) on a 1.86 x 1.28 m tray, turning about
  // the vertical axis through the table centre. As it turned, the long ends swung past the tray's short side (0.64 m)
  // and over the oak table's edge (0.80 m). Give the base a round footprint and shrink the turning part so its swept
  // radius (~0.55 m) stays well inside the tray at every angle. Only this table copy changes: the wall screens build
  // their own copy with createRoundhouseMaquette.
  {
    const spin = tableMaq.spin;
    spin.children.forEach((c) => { if (c.isMesh && (c.material === tableMaq.mats.soilM || c.material === tableMaq.mats.grassM)) c.scale.z = c.scale.x; });
    spin.scale.setScalar(0.60);
  }
  // v0.8.5 (AP-15): the blank end panel of the House process room is now a raised screen with the Roundhouse project turning on it
  const houseScreen = createHouseScreen({ scene, M, colBox, center: [-15.25, -26.5], w: 3.6, bottom: 0.9, phone: (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) || Math.min(innerWidth, innerHeight) < 600 });
  // v0.8.0 welded solar frame exhibit in the workshop (west side): frame + story, anvil on a stump, warm LED lines on the brick, floor pool
  const solar = createSolarExhibit(null, { scene, M, pick, colBox, blobAt });
  createAnvilOnStump({ scene, box, cyl, M, colBox, blobAt, pick }, 10.1, -13.45);
  bbox(9.13, 0.07, -17.05, 9.17, 0.1, -12.45, M.led || M.light); bbox(9.13, 2.46, -17.05, 9.17, 2.49, -12.45, M.led || M.light);
  poolAt(12.45, -18.3, 4.6, 5.4); poolAt(10.6, -14.8, 3.2, 5.0);
  // v0.6.2 contact shadows in the yard and under the 365 Days stations (their content stays untouched)
  blobAt(31.5, -33.5, 4.2, 4.2); blobAt(40, -30, 1.6, 5.4); blobAt(26, -38, 7.6, 5.6); blobAt(36, -39, 4.2, 3.6);
  [[10.45, -4.25], [12.85, -4.2], [15.35, -4.28], [19.45, -7.85], [19.5, -5.5], [18.9, -8.9], [17.15, -8.75], [11.2, -8.55], [12.35, -8.55]].forEach(([x, z]) => blobAt(x, z, 1.5, 1.3));
  take(snapG, true);
  // reflections: mirror the exterior group under the wet ground
  scene.updateMatrixWorld(true);
  const batchInfo = batchStatic(batchCand, { skip: new Set(pickables), roots: new Set([scene, ext]), global: new Set([M.blob, M.fx, M.light, M.led, M.char, M.charInt]) });
  const mirror = ext.clone(); mirror.scale.y = -1; scene.add(mirror);
  // tree crowns stand on the lawn, not on the wet stone: no need to draw their reflection (v0.6)
  ext.children.forEach((c, i) => { if (c.userData.noMirror) mirror.children[i].visible = false; });
  // colour/emphasis for the sprites of lighting
  const langApply = (L) => langDraw.forEach((f) => f(L));
  const tick = (dt, t) => {
    tickers.forEach((f) => f(dt, t)); info.sheen && info.sheen(t);
    if (info.applyOpen) {
      const target = info.open ? 1 : 0;
      const next = info.openAmt + (target - info.openAmt) * Math.min(1, dt * 3.4);
      info.openAmt = Math.abs(next - target) < 0.003 ? target : next;
      info.applyOpen(info.openAmt);
    }
  };
  return { platformWall, houseScreen, rhHall, solar, forge, batchInfo, mirror, nursery, park, shell, scene, colliders, occluders, pickables, items, zones, houseAnchor, rec, info, anim, webScreen, webFrame, phoneish: isPhoneish(), shop, days, langApply, tick, setQuality: (q) => worldSetFxQuality(q), updateDoors: doorFX.updateDoors, doors: doorFX.doors, M, tex, std, warm, box, bbox, cyl, makeDigger, pick, view, ref, ext };
}
