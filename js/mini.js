// True miniature of Aperto Plaza for the lobby information point.
// Built from the same dimensions and forms as the real building, then scaled down.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HW = 4.4, HL = 5.4, R = 2.5;
const ROOM_KEYS = ['reception', 'design', 'animation', 'planning', 'websites', 'rental', 'nursery', 'abundia', 'days', 'workshop', 'work'];
const ROOM_BOX = {
  reception: [-9, 9, -10, 3],
  design: [-21, -9, -10, -3],
  animation: [-21, -9, -17, -10],
  planning: [-21, -9, -24, -17],
  websites: [-21, -9, -31, -24],
  rental: [-21, -9, -38, -31],
  nursery: [-9, -2.6, -38, -10],
  abundia: [2.6, 9, -38, -10],
  days: [9, 21, -10, -3],
  workshop: [9, 21, -28, -10],
  work: [21, 47, -42, -28],
};
const ROOM_COL = {
  reception: 0xffd9a8, design: 0xcfe6ff, animation: 0xcfe6ff, planning: 0xcfe6ff, websites: 0xcfe6ff, rental: 0xcfe6ff,
  nursery: 0x7fcf6a, abundia: 0x4e8fd0, days: 0x68c27a, workshop: 0xffa24a, work: 0xe0701c,
};

export const INFO_ROOMS = ROOM_KEYS;

export function buildMiniPlaza(A) {
  const { M, Art, tex, box, bbox, cyl, rrPath, makeDigger, BUILDING_NAME, SLOGAN, pick, langDraw } = A;

  const box2 = (x, y, z, w, h, d, mat, parent) => box(x, y, z, w, h, d, mat, parent);
  const bbox2 = (x0, y0, z0, x1, y1, z1, mat, parent) => box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mat, parent);

  function ribbon(pts, y0, y1, mat, parent, o = {}) {
    const n = pts.length, pos = [], uv = [], idx = [], out = o.outset ?? 0; let acc = 0;
    let cx = 0, cz = 0; pts.forEach(([x, z]) => { cx += x; cz += z; }); cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], pr = pts[(i + n - 1) % n]; let tx = q[0] - pr[0], tz = q[1] - pr[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; let nx = tz, nz = -tx;
      if (nx * (p[0] - cx) + nz * (p[1] - cz) < 0) { nx = -nx; nz = -nz; }
      const x = p[0] + nx * out, z = p[1] + nz * out; pos.push(x, y0, z, x, y1, z); uv.push(acc / 2, 0, acc / 2, (y1 - y0) / 2); acc += Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!o.open || i < n - 1) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); parent.add(m); return m;
  }
  function slab(pts, y0, y1, topMat, botMat, parent) {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    const m = new THREE.Mesh(g, [topMat, botMat]); parent.add(m); return m;
  }
  function plate(pts, y, parent, thick = 0.34) {
    const m = slab(pts, y, y + thick, M.white, M.whiteInt, parent);
    ribbon(pts, y + 0.02, y + thick - 0.02, M.char, parent, { outset: 0.03 });
    ribbon(pts, y - 0.01, y + 0.1, M.led, parent, { outset: 0.06 });
    return m;
  }
  function wallBox(x0, y0, z0, x1, y1, z1, mat, parent) { return bbox2(x0, y0, z0, x1, y1, z1, mat, parent); }
  function glassBand(axis, fixed, a0, a1, y0, y1, parent) {
    const w = a1 - a0, h = y1 - y0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glassFront); m.renderOrder = 2;
    if (axis === 'x') m.position.set((a0 + a1) / 2, (y0 + y1) / 2, fixed);
    else { m.rotation.y = Math.PI / 2; m.position.set(fixed, (y0 + y1) / 2, (a0 + a1) / 2); }
    parent.add(m); return m;
  }

  const waterMat = new THREE.MeshStandardMaterial({ color: 0x3a6e88, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.82, envMapIntensity: 0.8 });
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xffe6c8, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });

  const px = 4.0, pz = -5.55;
  const SCALE = 0.0355;
  // world-space bounds of the real building used for centering
  const cx = 12.75, cz = -15.1;

  const ped = new THREE.Group(); ped.position.set(px, 0, pz);
  // rectangular plinth, copper top, amber LED lip
  bbox2(-1.30, 0, -1.02, 1.30, 0.10, 1.02, M.stone, ped);
  bbox2(-1.22, 0.10, -0.94, 1.22, 0.86, 0.94, M.white, ped);
  bbox2(-1.26, 0.86, -0.99, 1.26, 0.93, 0.99, M.copper, ped);
  const lipM = new THREE.MeshBasicMaterial({ color: 0xe8a056 });
  [[-1.24, 1.24, -0.97, -0.92], [-1.24, 1.24, 0.92, 0.97], [-1.24, -1.19, -0.97, 0.97], [1.19, 1.24, -0.97, 0.97]].forEach(([x0, x1, z0, z1]) => bbox2(x0, 0.90, z0, x1, 0.96, z1, lipM, ped));
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ color: 0xffc08a, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.94; ped.add(glow);
  const lamp = new THREE.PointLight(0xffd2a8, 1.05, 4.8, 2); lamp.position.set(0, 2.05, 0.45); ped.add(lamp);
  const fill = new THREE.PointLight(0xc8d4ee, 0.28, 4.8, 2); fill.position.set(-0.5, 1.55, 1.15); ped.add(fill);

  const model = new THREE.Group(); model.position.set(0, 0.95, 0); model.scale.setScalar(SCALE); ped.add(model);
  const world = new THREE.Group(); world.position.set(-cx, 0, -cz); model.add(world);

  const facade = new THREE.Group(); world.add(facade);
  const roofs = new THREE.Group(); world.add(roofs);
  const wingL = new THREE.Group(); world.add(wingL);
  const wingR = new THREE.Group(); world.add(wingR);
  const yard = new THREE.Group(); world.add(yard);
  const court = new THREE.Group(); world.add(court);
  const lobbyG = new THREE.Group(); world.add(lobbyG);
  const fountG = new THREE.Group(); world.add(fountG);

  // ---------- floors ----------
  const fl = (x0, x1, z0, z1, mat, parent) => bbox2(x0, -0.08, z0, x1, 0.02, z1, mat, parent);
  fl(-9, 9, -10, 4.8, M.stone, lobbyG);
  fl(-21, -9, -38, -3, M.oak, wingL);
  fl(9, 21, -10, -3, M.tile, wingR);
  fl(9, 21, -38, -10, M.concrete, wingR);
  fl(21, 47, -42, -25, new THREE.MeshStandardMaterial({ color: 0x2a3040, roughness: 0.4 }), yard);
  fl(-9, 9, -38, -10, M.stone, court);
  // entrance apron in front of the facade, where the fountains sit
  fl(-12, 12, 4.8, 12.2, M.stone, fountG);

  // ---------- LOBBY walls (stay with lobby) ----------
  wallBox(-9.15, 0, -10, -8.85, HL, 3, M.white, lobbyG);
  wallBox(8.85, 0, -10, 9.15, HL, 3, M.white, lobbyG);
  wallBox(-9, 0, -10.15, 9, HL, -9.85, M.white, lobbyG);
  glassBand('z', -9.0, -3, 1, 0.1, HL, lobbyG);
  glassBand('z', 9.0, -3, 1, 0.1, HL, lobbyG);

  // ---------- front horseshoe shell, glass, arch, LEDs, sign (same numbers as world.js) ----------
  {
    const zf = 4.8, zb = -2.9, OX = 10.6, OY = 11.2, OR = 5.0, IX = 9.7, IY = 10.3, IR = 4.2, AX = 4.6, AY = 8.0;
    const U = (hx, hy, r, n = 14) => { const pts = []; for (let i = 0; i <= 6; i++) pts.push([-hx, (hy - r) * i / 6]);
      for (let i = 1; i <= n; i++) { const a = Math.PI - (Math.PI / 2) * i / n; pts.push([-hx + r + r * Math.cos(a), hy - r + r * Math.sin(a)]); }
      for (let i = 1; i <= 8; i++) pts.push([-hx + r + (2 * hx - 2 * r) * i / 8, hy]);
      for (let i = 1; i <= n; i++) { const a = Math.PI / 2 - (Math.PI / 2) * i / n; pts.push([hx - r + r * Math.cos(a), hy - r + r * Math.sin(a)]); }
      for (let i = 1; i <= 6; i++) pts.push([hx, (hy - r) * (1 - i / 6)]); return pts; };
    const out = U(OX, OY, OR), inn = U(IX, IY, IR);
    const archY = (x) => AY * Math.pow(Math.max(0, 1 - (x / AX) * (x / AX)), 0.62);
    const arch = []; for (let i = 0; i <= 40; i++) { const x = AX - 2 * AX * i / 40; arch.push([x, archY(x)]); }
    const geo = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const sweep = (pts, z0, z1, flip) => { const pos = [], idx = []; pts.forEach(([x, y]) => pos.push(x, y, z0, x, y, z1)); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2, b = a + 2; if (flip) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1); } return geo(pos, idx); };
    const strip = (A, B, z, flip) => { const pos = [], idx = []; A.forEach(([x, y], i) => pos.push(x, y, z, B[i][0], B[i][1], z)); for (let i = 0; i < A.length - 1; i++) { const a = i * 2, b = a + 2; if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); } return geo(pos, idx); };
    const W1 = new THREE.MeshPhysicalMaterial({ color: 0xf1f3f5, roughness: 0.4, metalness: 0.12, clearcoat: 0.5, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
    const add = (g, m) => { const me = new THREE.Mesh(g, m); facade.add(me); return me; };
    add(sweep(out, zf, zb, false), W1); add(sweep(inn, zf - 0.02, zb + 0.02, true), M.whiteInt); add(strip(out, inn, zf, false), W1); add(strip(out, inn, zb, true), W1);
    const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc07a).multiplyScalar(1.85) });
    const ledU = (z, r = 0.045, mat = M.led) => { const pts = U(IX - 0.04, IY - 0.04, IR - 0.04).map(([x, y]) => new THREE.Vector3(x, y, z)); const c = new THREE.CatmullRomCurve3(pts); facade.add(new THREE.Mesh(new THREE.TubeGeometry(c, 80, r, 5, false), mat)); };
    ledU(zf - 0.12); ledU(zb + 0.12);
    const zg = zf - 0.45;
    ledU(zg + 0.035, 0.028, ledMat);
    const sh = new THREE.Shape(); inn.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); arch.forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath();
    const cg = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.glassFront); cg.position.z = zg; cg.renderOrder = 2; facade.add(cg);
    const yIn = (x) => { const ax = Math.abs(x); if (ax <= IX - IR) return IY; const dx = ax - (IX - IR); return IY - IR + Math.sqrt(Math.max(0, IR * IR - dx * dx)); };
    for (let x = -IX + 0.6; x <= IX - 0.55; x += 0.9) { const y0 = Math.abs(x) < AX ? archY(x) : 0, y1 = yIn(x) - 0.02; if (y1 - y0 > 0.1) bbox2(x - 0.035, y0, zg - 0.2, x + 0.035, y1, zg + 0.02, M.char, facade); }
    [[5.45, 0.28], [8.1, 0.22]].forEach(([y, th]) => { const xa = y < AY ? AX * Math.sqrt(1 - Math.pow(y / AY, 1 / 0.62)) : 0; const xe = (yy) => { const ax = IX - IR; if (yy <= IY - IR) return IX; return ax + Math.sqrt(Math.max(0, IR * IR - (yy - (IY - IR)) ** 2)); }; const xo = xe(y) - 0.02;
      [[-xo, -xa], [xa, xo]].forEach(([x0, x1]) => { if (x1 - x0 < 0.2) return; bbox2(x0, y - th, zb + 0.2, x1, y, zg + 0.05, W1, facade); bbox2(x0, y - th - 0.05, zg - 0.02, x1, y - th, zg + 0.08, M.led, facade); }); });
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 128; { const x = lc.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5a3a22'); g.addColorStop(0.5, '#c98a4c'); g.addColorStop(1, '#ffcf8a'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
      x.fillStyle = 'rgba(255,240,210,0.9)'; for (let i = 0; i < 8; i++) x.fillRect(10 + i * 31, 4, 20, 4); }
    const lm = new THREE.MeshBasicMaterial({ map: tex(lc) }); lm.color.setScalar(0.85);
    [[5.5, 8.0], [8.15, 10.2]].forEach(([y0, y1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * IX - 1, y1 - y0), lm); m.position.set(0, (y0 + y1) / 2, zb + 0.25); facade.add(m); });
    const revM = new THREE.MeshStandardMaterial({ color: 0xe2c095, emissive: 0xff9a48, emissiveIntensity: 0.2, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
    add(sweep(arch, zf + 0.02, zf - 1.9, false), revM);
    { const c = new THREE.CatmullRomCurve3(arch.map(([x, y]) => new THREE.Vector3(x, y, zf + 0.04))); facade.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.05, 5, false), M.led)); }
    for (let i = 1; i < 12; i++) { const x = -AX + 2 * AX * i / 12; const y = archY(x); bbox2(x - 0.04, y - 0.25, zf - 1.9, x + 0.04, y, zf, revM, facade); }
    // sign
    const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 512;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 2.3), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, toneMapped: false, depthWrite: false })); sg.position.set(0, 9.2, zg + 0.10); sg.renderOrder = 4; facade.add(sg);
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.65), new THREE.MeshBasicMaterial({ map: tex(Art.signShade()), transparent: true, opacity: 0.92, toneMapped: false, depthWrite: false })); sb.position.set(0, 9.18, zg + 0.055); sb.renderOrder = 2; facade.add(sb);
    langDraw.push((L) => { Art.drawFacadeSign(sc, BUILDING_NAME, SLOGAN[L] ?? SLOGAN.en); sg.material.map.needsUpdate = true; });
    const washT = tex(Art.uplightWash());
    const washM = new THREE.MeshBasicMaterial({ map: washT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0.75 });
    [-8.0, -4.6, 4.6, 8.0].forEach((x) => { const wash = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 9.4), washM); wash.position.set(x, 4.7, zf + 0.18); wash.rotation.x = -0.08; facade.add(wash); });
  }

  // ---------- dome crown (lifts with the roofs) ----------
  {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.white); dome.scale.set(7.6, 3.4, 3.6); dome.position.set(0, HL + 0.3, -6.6); roofs.add(dome);
    [[-0.5, 0.42, -0.75, 0.9, 1.3], [0.5, 0.42, -0.75, 0.9, 1.3], [0, 0.3, -0.95, 1.5, 0.8]].forEach(([ax, ay, az, sx, sy]) => {
      const dir = new THREE.Vector3(ax, ay, az).normalize(); const p = dir.clone().multiply(dome.scale).add(dome.position);
      const nrm = new THREE.Vector3(dir.x / dome.scale.x, dir.y / dome.scale.y, dir.z / dome.scale.z).normalize(); const ap = new THREE.Mesh(new THREE.CircleGeometry(1, 16), M.amberPane); ap.scale.set(sx, sy, 1); ap.position.copy(p).addScaledVector(nrm, 0.03); ap.lookAt(p.clone().add(nrm)); roofs.add(ap);
    });
  }
  plate(rrPath(-9.3, 9.3, -10.3, 3.3, [R + 0.3, R + 0.3, 0.3, 0.3]), HL, roofs);

  // ---------- OFFICE WING ----------
  wallBox(-21.15, 0, -38, -20.85, HW, -3, M.white, wingL);
  glassBand('z', -21, -36, -5, 2.9, HW, wingL);
  wallBox(-21, 0, -3.15, -9, HW, -2.85, M.white, wingL);
  glassBand('x', -3, -19, -9, 0.05, HW, wingL);
  wallBox(-21, 0, -38.15, -9, HW, -37.85, M.white, wingL);
  wallBox(-9.15, 0, -38, -8.85, HW, -10, M.white, wingL);
  glassBand('z', -9, -36, -10, 0.05, HW, wingL);
  [-10, -17, -24, -31].forEach((z) => wallBox(-21, 0, z - 0.08, -9, HW - 0.15, z + 0.08, M.whiteInt, wingL));
  {
    const op = rrPath(-21, -9, -38, -3, [R, 0, R, R]);
    ribbon(op.filter((p) => !(p[0] > -9.01 && p[1] > -10.01)), 0.02, HW, M.glassFront, wingL);
    plate(rrPath(-21.3, -8.7, -38.3, -2.7, [R + 0.3, 0.2, R + 0.3, R + 0.3]), HW, roofs);
    [[HW + 0.34, 7.1, 0.9, 0.0], [7.1 + 0.34, 9.8, -0.7, 0.6]].forEach(([yb, yt, dx, dz]) => {
      const p = rrPath(-20.6 + dx * 0.5, -9.4 + dx * 0.5, -37 + dz, -3.4 + dz, [R, 1.2, R, R]); ribbon(p, yb, yt, M.glassDecor, roofs);
      slab(p, yb + 0.02, yb + 0.05, M.amberPane, M.amberPane, roofs);
      plate(rrPath(-20.9 + dx * 0.5, -9.1 + dx * 0.5, -37.3 + dz, -3.1 + dz, [R + 0.3, 1.5, R + 0.3, R + 0.3]), yt, roofs);
    });
  }

  // ---------- WORKSHOP WING ----------
  wallBox(20.85, 0, -38, 21.15, HW, -3, M.char, wingR);
  glassBand('z', 21, -10, -5, 0.05, HW, wingR);
  wallBox(9, 0, -3.15, 21, HW, -2.85, M.char, wingR);
  glassBand('x', -3, 9, 19, 0.05, HW, wingR);
  wallBox(9, 0, -38.15, 21, HW, -37.85, M.char, wingR);
  wallBox(8.85, 0, -38, 9.15, HW, -10, M.char, wingR);
  wallBox(9, 0, -10.08, 21, HW, -9.92, M.charInt, wingR);
  wallBox(9, 0, -28.08, 21, HW, -27.92, M.charInt, wingR);
  {
    const op = rrPath(9, 21, -38, -3, [0, R, R, R]);
    ribbon(op.filter((p) => !(p[0] < 9.01 && p[1] > -10.01)), 0.02, HW, M.glassFront, wingR);
    plate(rrPath(8.7, 21.3, -38.3, -2.7, [0.2, R + 0.3, R + 0.3, R + 0.3]), HW, roofs);
    [[HW + 0.34, 7.1, -0.9, 0.5], [7.1 + 0.34, 9.8, 0.7, 0.0]].forEach(([yb, yt, dx, dz]) => {
      const p = rrPath(9.4 + dx * 0.5, 20.6 + dx * 0.5, -37 + dz, -3.4 + dz, [1.2, R, R, R]); ribbon(p, yb, yt, M.glassDecor, roofs);
      slab(p, yb + 0.02, yb + 0.05, M.amberPane, M.amberPane, roofs);
      plate(rrPath(9.1 + dx * 0.5, 20.9 + dx * 0.5, -37.3 + dz, -3.1 + dz, [1.5, R + 0.3, R + 0.3, R + 0.3]), yt, roofs);
    });
  }

  // ---------- yard hedges + digger ----------
  wallBox(46.7, 0, -42, 47.1, 1.2, -25, M.leafDark, yard);
  wallBox(21, 0, -42.15, 47, 1.2, -41.85, M.leafDark, yard);
  wallBox(21, 0, -25.15, 47, 1.2, -24.85, M.leafDark, yard);
  // a simple soil mound
  const mound = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.soil); mound.scale.set(1.6, 0.55, 1.2); mound.position.set(38, 0, -33); yard.add(mound);
  const dg = makeDigger(); dg.position.set(31.5, 0.02, -33.5); dg.rotation.y = Math.PI * 0.85; yard.add(dg);

  // ---------- courtyard pool + a few plants ----------
  const poolR = { x0: -2.2, x1: 2.2, z0: -34, z1: -14 };
  bbox2(poolR.x0 - 0.25, 0, poolR.z0 - 0.25, poolR.x1 + 0.25, 0.14, poolR.z0, M.stone, court);
  bbox2(poolR.x0 - 0.25, 0, poolR.z1, poolR.x1 + 0.25, 0.14, poolR.z1 + 0.25, M.stone, court);
  bbox2(poolR.x0 - 0.25, 0, poolR.z0, poolR.x0, 0.14, poolR.z1, M.stone, court);
  bbox2(poolR.x1, 0, poolR.z0, poolR.x1 + 0.25, 0.14, poolR.z1, M.stone, court);
  const cw = new THREE.Mesh(new THREE.PlaneGeometry(poolR.x1 - poolR.x0, poolR.z1 - poolR.z0), waterMat);
  cw.rotation.x = -Math.PI / 2; cw.position.set(0, 0.04, (poolR.z0 + poolR.z1) / 2); court.add(cw);
  wallBox(-9, 0, -38.15, 9, 0.9, -37.85, M.stone, court);
  [[-7.2, -16], [-5.4, -22], [-6.8, -30], [-4.2, -12]].forEach(([x, z]) => {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), M.leaf); p.position.set(x, 0.7, z); court.add(p);
  });

  // ---------- entrance fountains (same basins and jet pattern as the real ones) ----------
  function miniFountain(x, z) {
    const x0 = x - 3.25, x1 = x + 3.25, z0 = z - 2.4, z1 = z + 2.4;
    bbox2(x0 - 0.25, 0, z0 - 0.25, x1 + 0.25, 0.16, z0, M.stone, fountG);
    bbox2(x0 - 0.25, 0, z1, x1 + 0.25, 0.16, z1 + 0.25, M.stone, fountG);
    bbox2(x0 - 0.25, 0, z0, x0, 0.16, z1, M.stone, fountG);
    bbox2(x1, 0, z0, x1 + 0.25, 0.16, z1, M.stone, fountG);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat);
    w.rotation.x = -Math.PI / 2; w.position.set(x, 0.05, z); fountG.add(w);
    for (let j = 0; j < 12; j++) {
      const a = (j + 0.5) / 12 * Math.PI * 2;
      const s = V(x + Math.cos(a) * 1.95, 0.06, z + Math.sin(a) * 1.38);
      const mid = V(x + Math.cos(a) * 0.7, 1.85, z + Math.sin(a) * 0.5);
      const e = V(x + Math.cos(a) * 0.12, 0.05, z + Math.sin(a) * 0.10);
      fountG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s, mid, e]), 10, 0.11, 4, false), jetMat));
    }
    const plume = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 2.45, 7), jetMat);
    plume.position.set(x, 1.25, z); fountG.add(plume);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), new THREE.MeshBasicMaterial({ color: 0xffd2a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3, toneMapped: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.06, z); fountG.add(disc);
  }
  miniFountain(-6.25, 9.4); miniFountain(6.25, 9.4);

  // ---------- room volumes + floating labels (around the plan, with leaders) ----------
  const rooms = {};
  const labels = {};
  const labelCanvases = {};
  const roomPick = {};
  const roomBase = {};
  const leaders = {};
  const LAB_W = 14, LAB_H = 3.6;
  // Short labels live outside the footprint so they don't stack on the rooms.
  const LAB_POS = {
    design: [-23.4, 4.2, -6.5], animation: [-23.4, 4.2, -13.5], planning: [-23.4, 4.2, -20.5],
    websites: [-23.4, 4.2, -27.5], rental: [-23.4, 4.2, -34.5],
    days: [23.4, 4.2, -6.5], workshop: [23.4, 4.2, -19], work: [21.5, 4.2, -43.5],
    reception: [0, 4.3, 8.6], nursery: [-6.2, 4.0, -41.6], abundia: [6.2, 4.0, -41.6],
  };
  const leadMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, toneMapped: false });
  ROOM_KEYS.forEach((key) => {
    const [x0, x1, z0, z1] = ROOM_BOX[key];
    const h = key === 'work' || key === 'nursery' || key === 'abundia' ? 2.2 : 3.15;
    const mat = new THREE.MeshStandardMaterial({ color: ROOM_COL[key], emissive: ROOM_COL[key], emissiveIntensity: 0.35, roughness: 0.45, transparent: true, opacity: 0.18, depthWrite: false });
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.2, h, z1 - z0 - 0.2), mat);
    const bx = (x0 + x1) / 2, bz = (z0 + z1) / 2, by = h / 2 + 0.04;
    b.position.set(bx, by, bz);
    b.userData.room = key;
    pick(b, 'info', 0);
    const parent = (key === 'design' || key === 'animation' || key === 'planning' || key === 'websites' || key === 'rental') ? wingL
      : (key === 'days' || key === 'workshop') ? wingR
        : key === 'work' ? yard
          : key === 'reception' ? lobbyG
            : court;
    parent.add(b);
    rooms[key] = b;
    roomBase[key] = { x: bx, y: by, z: bz, sx: 1, sy: 1, sz: 1, h };
    const pw = Math.max(x1 - x0, 8), ph = Math.max(h + 2, 7), pd = Math.max(z1 - z0, 8);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), new THREE.MeshBasicMaterial({ visible: false }));
    hb.position.set(bx, by + 0.4, bz);
    hb.userData.room = key;
    parent.add(hb); pick(hb, 'info', 0); roomPick[key] = hb;
    const c = document.createElement('canvas'); c.width = 768; c.height = 192; labelCanvases[key] = c;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    const lp = LAB_POS[key] || [bx, h + 3.6, bz];
    sp.scale.set(LAB_W, LAB_H, 1); sp.position.set(lp[0], lp[1], lp[2]); sp.renderOrder = 8; sp.visible = false;
    sp.userData.room = key; parent.add(sp); labels[key] = sp; pick(sp, 'info', 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(g, leadMat);
    line.renderOrder = 7; line.visible = false; line.frustumCulled = false;
    parent.add(line); leaders[key] = line;
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(70, 16, 56), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  hit.position.set(0, 6, 0); model.add(hit); pick(hit, 'info', 0);

  ped.traverse((m) => { if (m.isMesh && m.parent === ped && m !== glow && m !== lamp) pick(m, 'info', 0); });

  const roofMats = [];
  roofs.traverse((m) => {
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    m.material = Array.isArray(m.material) ? mats.map((x) => x.clone()) : mats[0].clone();
    const list = Array.isArray(m.material) ? m.material : [m.material];
    list.forEach((mat) => { mat.transparent = true; mat.depthWrite = mat.depthWrite === false ? false : true; roofMats.push(mat); });
  });

  function collectFitPoints(includeHiddenLabels) {
    ped.updateMatrixWorld(true);
    const pts = [];
    const wasHit = hit.visible;
    hit.visible = false;
    const box = new THREE.Box3().expandByObject(model);
    hit.visible = wasHit;
    if (!box.isEmpty()) {
      const min = box.min, max = box.max;
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) pts.push(new THREE.Vector3(x, y, z));
    }
    const w = new THREE.Vector3();
    // Sprites can report a misleading world scale; use a small world margin around each label centre.
    const m = 0.28;
    for (const k of ROOM_KEYS) {
      const sp = labels[k];
      if (!includeHiddenLabels && !sp.visible) continue;
      sp.getWorldPosition(w);
      pts.push(w.clone());
      pts.push(new THREE.Vector3(w.x + m, w.y + 0.08, w.z));
      pts.push(new THREE.Vector3(w.x - m, w.y + 0.08, w.z));
      pts.push(new THREE.Vector3(w.x, w.y + 0.12, w.z));
      pts.push(new THREE.Vector3(w.x, w.y - 0.08, w.z));
    }
    return pts;
  }

  function fitCamera(aspect, opts = {}) {
    const az = opts.az ?? 0.28;
    const el = opts.el ?? 0.78;
    const fov = opts.fov ?? (aspect < 1 ? 56 : 42);
    const padX = opts.padX ?? (aspect < 1 ? 0.14 : 0.11);
    const padTop = opts.padTop ?? 0.12;
    const padBot = opts.padBot ?? (aspect < 1 ? 0.16 : 0.13);
    const prev = info.openAmt;
    if (opts.asOpen) { info.applyOpen(1); }
    const pts = collectFitPoints(true);
    if (opts.asOpen) { info.applyOpen(prev); }
    const look = new THREE.Vector3();
    if (pts.length) pts.forEach((p) => look.add(p));
    if (pts.length) look.multiplyScalar(1 / pts.length);
    else look.set(px, 1.15, pz);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const vf = THREE.MathUtils.degToRad(fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    const xLim = Math.tan(hf / 2) * (1 - padX);
    const yUp = Math.tan(vf / 2) * (1 - padTop);
    const yDn = Math.tan(vf / 2) * (1 - padBot);
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 80);
    let r = opts.r0 ?? 3.2;
    for (let iter = 0; iter < 10; iter++) {
      cam.position.copy(look).addScaledVector(dir, r);
      cam.up.set(0, 1, 0);
      cam.lookAt(look);
      cam.updateMatrixWorld(true);
      const inv = cam.matrixWorldInverse;
      let need = r;
      for (const p of pts) {
        const v = p.clone().applyMatrix4(inv);
        const z = -v.z;
        if (z < 0.08) { need = Math.max(need, r + 0.4); continue; }
        const nx = v.x / z, ny = v.y / z;
        if (Math.abs(nx) > 1e-6) need = Math.max(need, r * Math.abs(nx) / xLim);
        if (ny >= 0) need = Math.max(need, r * ny / Math.max(1e-4, yUp));
        else need = Math.max(need, r * (-ny) / Math.max(1e-4, yDn));
      }
      if (Math.abs(need - r) < 0.015) { r = need; break; }
      r = r * 0.35 + need * 0.65;
    }
    r = Math.max(r, aspect < 1 ? 2.6 : 2.4);
    // The miniature is only ~3 m across; never stand so far that labels become unreadable.
    r = Math.min(r, aspect < 1 ? 5.7 : 6.0);
    const pos = look.clone().addScaledVector(dir, r);
    return { pos, look: look.clone(), fov, az, el, r, minR: r };
  }

  const info = {
    root: ped, model, rooms, labels, leaders, open: false, openAmt: 0, sel: null, lab: null, sprite: null,
    viewClosed: { center: V(px, 1.15, pz), normal: V(0.12, 0.28, 0.95), size: { w: 2.0, h: 1.4 }, sizeP: { w: 1.85, h: 1.7 }, minD: 2.1 },
    viewOpen: { center: V(px, 1.05, pz), normal: V(0.1, 0.4, 0.91), size: { w: 2.35, h: 1.65 }, sizeP: { w: 2.1, h: 2.05 }, minD: 2.45 },
    fitCamera, collectFitPoints,
    applyOpen(a) {
      const e = a * a * (3 - 2 * a);
      roofs.position.y = e * 16;
      roofMats.forEach((mat) => { mat.opacity = 1 - e * 0.88; mat.transparent = true; });
      roofs.visible = a < 0.97;
      wingL.position.x = -e * 3.4;
      wingR.position.x = e * 3.4;
      yard.position.x = e * 4.2;
      hit.visible = a < 0.25;
      hit.raycast = a > 0.2 ? () => {} : THREE.Mesh.prototype.raycast;
      for (const k of ROOM_KEYS) {
        const m = rooms[k].material;
        m.opacity = 0.16 + e * 0.62;
        m.emissiveIntensity = (info.sel === k ? 1.15 : 0.32) + e * 0.25;
        const showLab = e > 0.28;
        labels[k].visible = showLab;
        labels[k].material.opacity = showLab ? Math.min(1, (e - 0.28) / 0.25) : 0;
        if (leaders[k]) leaders[k].visible = showLab;
      }
    },
    highlight(key) {
      info.sel = key;
      for (const k of ROOM_KEYS) {
        const on = key && k === key;
        rooms[k].material.emissiveIntensity = on ? 1.35 : (0.32 + info.openAmt * 0.25);
        rooms[k].material.opacity = key && !on ? 0.22 + info.openAmt * 0.2 : 0.16 + info.openAmt * 0.62;
        if (labels[k].userData.paint) labels[k].userData.paint(on);
        const show = info.openAmt > 0.28;
        labels[k].visible = show;
        labels[k].material.opacity = show ? 1 : 0;
        if (leaders[k]) {
          leaders[k].visible = show;
          leaders[k].material.color.set(on ? 0xffe2a0 : 0xffffff);
          leaders[k].material.opacity = on ? 1 : 0.75;
        }
      }
    },
    tickFocus(camera) {
      if (!camera) return;
      const cam = new THREE.Vector3(); camera.getWorldPosition(cam);
      const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
      for (const k of ROOM_KEYS) {
        const b = rooms[k], base = roomBase[k], on = info.sel === k && info.openAmt > 0.3;
        const tgtS = on ? 1.45 : 1;
        b.scale.setScalar(b.scale.x + (tgtS - b.scale.x) * 0.18);
        b.getWorldPosition(tmp);
        dir.copy(cam).sub(tmp);
        const dist = dir.length() || 1; dir.multiplyScalar(1 / dist);
        const parent = b.parent;
        const lift = on ? 0.55 : 0;
        const toward = on ? 0.42 : 0;
        tmp.set(base.x, base.y, base.z);
        if (on && parent) {
          const worldBase = parent.localToWorld(new THREE.Vector3(base.x, base.y, base.z));
          worldBase.addScaledVector(dir, toward);
          worldBase.y += lift;
          parent.worldToLocal(worldBase);
          tmp.copy(worldBase);
        }
        b.position.lerp(tmp, 0.2);
        const lp = LAB_POS[k];
        if (lp) labels[k].position.set(lp[0], lp[1] + (on ? 1.1 : 0), lp[2]);
        const tgtLabS = on ? 1.18 : 1;
        const ls = labels[k].userData.s ?? 1;
        const ns = ls + (tgtLabS - ls) * 0.2;
        labels[k].userData.s = ns;
        const zoomMul = info.labelWorldMul ?? 1;
        labels[k].scale.set(LAB_W * ns * zoomMul, LAB_H * ns * zoomMul, 1);
        if (roomPick[k]) roomPick[k].position.set(b.position.x, b.position.y + 0.4, b.position.z);
        const lead = leaders[k];
        if (lead) {
          const arr = lead.geometry.attributes.position.array;
          arr[0] = b.position.x; arr[1] = b.position.y + base.h * b.scale.y * 0.5; arr[2] = b.position.z;
          arr[3] = labels[k].position.x; arr[4] = labels[k].position.y; arr[5] = labels[k].position.z;
          lead.geometry.attributes.position.needsUpdate = true;
          lead.geometry.computeBoundingSphere();
        }
      }
    },
    setLabels(lang, names) {
      for (const k of ROOM_KEYS) {
        const c = labelCanvases[k], x = c.getContext('2d');
        const paint = (on) => {
          x.clearRect(0, 0, 768, 192);
          x.fillStyle = on ? 'rgba(90,40,10,0.96)' : 'rgba(12,14,18,0.92)';
          x.beginPath();
          if (x.roundRect) x.roundRect(12, 22, 744, 148, 28); else x.rect(12, 22, 744, 148);
          x.fill();
          x.strokeStyle = on ? '#ffe2a0' : '#ffffff';
          x.lineWidth = 6; x.stroke();
          x.fillStyle = on ? '#fff6d8' : '#ffffff';
          x.font = '800 70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.fillText(names[k] || k, 384, 96, 700);
          labels[k].material.map.needsUpdate = true;
        };
        labels[k].userData.paint = paint;
        paint(info.sel === k);
      }
    },
    sheen(t) {
      const pulse = 0.55 + Math.sin(t * 2) * 0.05;
      jetMat.opacity = 0.62 + Math.sin(t * 3.2) * 0.12;
      glow.material.opacity = 0.08 + Math.sin(t * 2) * 0.03;
      lamp.intensity = 1.0 + pulse * 0.2;
    },
  };
  info.applyOpen(0);
  return info;
}
