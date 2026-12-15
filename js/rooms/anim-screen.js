// v0.9.2 (house design wall): the Animation wall's big screen shows the real Roundhouse project (same geometry.json
// members as the table maquette, via createRoundhouseMaquette) under a looping sun: the sun crosses the sky, the house's
// shadow moves on the ground, dusk turns to night with the windows warm, then dawn, and it loops.
// Everything lives in its OWN scene and is drawn into a render target that only the wall screen shows, so nothing from
// the demo (sky, ground, camera path) can ever appear in the showroom itself. The "Show an example" story drives it
// through setStory(); end() hands it back to the idle loop. Phone: small target, ~10 updates a second, paused off-screen.
// Shadows are planar (the house flattened onto the ground along the sun direction, one draw call, stencil so overlaps do
// not double up) — no shadow maps, so the main renderer and its draw calls are untouched.
import * as THREE from 'three';
import { createRoundhouseMaquette } from './roundhouse-build.js?v=0.9.10';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const C = (h) => new THREE.Color(h);
// sky keyframes over one cycle u (0..1): dawn, day, dusk, night, back to dawn
const SKY = [[0, C(0xe7a286)], [0.09, C(0x9cc8ec)], [0.5, C(0x8cc0ea)], [0.58, C(0xe8955e)], [0.64, C(0x5a3f62)], [0.71, C(0x101a36)], [0.9, C(0x0c1430)], [0.96, C(0x6a4a6e)], [1, C(0xe7a286)]];
const SKY_LOW = [[0, C(0xf3c9a0)], [0.09, C(0xe9eef0)], [0.5, C(0xe4ecf0)], [0.58, C(0xf6c27c)], [0.64, C(0xb06a5a)], [0.71, C(0x26304e)], [0.9, C(0x1c2440)], [0.96, C(0xa86a62)], [1, C(0xf3c9a0)]];
function keyed(K, u, out) { u = ((u % 1) + 1) % 1; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [a, ca] = K[i - 1], [b, cb] = K[i]; return out.copy(ca).lerp(cb, sm((u - a) / (b - a))); } return out.copy(K[0][1]); }
export const DAY_LEN = 0.62;   // share of the cycle the sun is up

export function createAnimScreen(o) {
  const { M, phone } = o;
  const rs = new THREE.Scene();
  const skyTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 128; return c; })();
  const skyCtx = skyTex.getContext('2d'); const bgT = new THREE.CanvasTexture(skyTex); bgT.colorSpace = THREE.SRGBColorSpace; rs.background = bgT; rs.fog = new THREE.Fog(0xe4ecf0, 9, 34);   // distant meadow melts into the horizon
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x4a4030, 1.2); rs.add(hemi);
  const sunL = new THREE.DirectionalLight(0xfff0d8, 2.4); rs.add(sunL); rs.add(sunL.target);
  const nop = () => {};
  const maq = createRoundhouseMaquette(null, { scene: rs, M, pick: nop, view: nop, marker: nop, blobAt: nop, tickers: [] });
  // model at the origin, ground level y = 0 (maquette ground sits 0.091 above its root)
  maq.root.position.set(0, -0.091, 0);
  maq.arm.visible = false; maq.tray.visible = false;
  maq.root.traverse((m) => { if (m.isSpotLight) m.intensity = 0; if (!m.isMesh) return; const mt = m.material;
    if (mt === M.char || mt === maq.mats.soilM || mt === maq.mats.grassM || mt === M.oakTop) m.visible = false; if (m.material && m.material.visible === false) m.visible = false; });
  // wide meadow the shadow falls on
  const groundM = new THREE.MeshStandardMaterial({ color: 0x6f9a4a, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), groundM); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.001; rs.add(ground);
  // warm light inside at night
  const inL = new THREE.PointLight(0xffb060, 0, 1.4, 1.5); inL.position.set(-0.06, 0.12, 0.02); rs.add(inL);
  const { glassM, cobM } = maq.mats; const glass0 = glassM.emissive.clone(), cob0 = cobM.emissiveIntensity, warm = C(0xffb45a);

  // ---- planar shadow: every house member (and the tree crowns) merged in world space, flattened each frame ----
  maq.root.updateMatrixWorld(true);
  const parts = []; let n = 0; const v = new THREE.Vector3(), mi = new THREE.Matrix4(), mw = new THREE.Matrix4();
  const addGeo = (geo, m) => { const g = geo.index ? geo.toNonIndexed() : geo; parts.push([g, m.clone()]); n += g.attributes.position.count; };
  maq.house.traverse((m) => { if (m.isMesh && m.visible) addGeo(m.geometry, m.matrixWorld); });
  maq.spin.children.filter((m) => m.isInstancedMesh).forEach((im) => { for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, mi); addGeo(im.geometry, mw.multiplyMatrices(im.matrixWorld, mi)); } });
  const P = new Float32Array(n * 3); let k = 0;
  for (const [g, m] of parts) { const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); P[k++] = v.x; P[k++] = v.y; P[k++] = v.z; } }
  const shG = new THREE.BufferGeometry(); shG.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const shM = new THREE.MeshBasicMaterial({ color: 0x1a2416, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shadow = new THREE.Mesh(shG, shM); shadow.matrixAutoUpdate = false; shadow.frustumCulled = false; shadow.renderOrder = 1; rs.add(shadow);

  // sun and moon discs (visual arc kept low so they cross the picture), a few stars
  const sunD = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshBasicMaterial({ color: 0xfff1b8, fog: false })); rs.add(sunD);
  const moonD = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10), new THREE.MeshBasicMaterial({ color: 0xe4ecff, transparent: true, fog: false })); rs.add(moonD);
  const stars = (() => { const a = []; for (let i = 0; i < 70; i++) { const az = Math.PI * (0.05 + 0.9 * ((i * 0.618) % 1)), el = 0.08 + 0.6 * ((i * 0.381) % 1); a.push(Math.cos(az) * Math.cos(el) * 9, Math.sin(el) * 9, Math.sin(az) * Math.cos(el) * 9); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: phone ? 2.2 : 2.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); })();
  rs.add(stars);

  // camera path for the story: an ellipse around the house that draws itself, and a little camera riding on it
  const PN = 120, pathPts = []; for (let i = 0; i <= PN; i++) { const a = (i / PN) * Math.PI * 2; pathPts.push(new THREE.Vector3(Math.cos(a) * 1.25, 0.32 + Math.sin(a * 2) * 0.05, Math.sin(a) * 1.05)); }
  const pathG = new THREE.BufferGeometry().setFromPoints(pathPts); const pathL = new THREE.Line(pathG, new THREE.LineBasicMaterial({ color: 0xffb860, fog: false })); pathL.visible = false; rs.add(pathL);
  const camI = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.075), new THREE.MeshStandardMaterial({ color: 0x2b2e31, roughness: 0.6 })); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xb4693a, roughness: 0.4, metalness: 0.4 })); l.rotation.x = Math.PI / 2; l.position.z = 0.065; camI.add(b, l); }
  camI.visible = false; rs.add(camI);

  const cam = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 40);
  const size = phone ? [512, 288] : [1024, 576];
  const rt = new THREE.WebGLRenderTarget(size[0], size[1], { samples: phone ? 0 : 4, stencilBuffer: true, depthBuffer: true });
  rt.texture.colorSpace = THREE.SRGBColorSpace;

  // ---- time of day ----
  const sky = new THREE.Color(), low = new THREE.Color(), tmp = new THREE.Color(), Ld = new THREE.Vector3(), shMat = new THREE.Matrix4();
  function drawSky() { const g = skyCtx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#' + sky.getHexString()); g.addColorStop(1, '#' + low.getHexString()); skyCtx.fillStyle = g; skyCtx.fillRect(0, 0, 2, 128); bgT.needsUpdate = true; }
  function setTime(u) {
    u = ((u % 1) + 1) % 1;
    keyed(SKY, u, sky); keyed(SKY_LOW, u, low); drawSky(); rs.fog.color.copy(low);
    const s = u / DAY_LEN, up = s < 1;                          // 0..1 while the sun is up: east -> south -> west
    const az = Math.PI * (up ? s : 1), el = up ? Math.sin(Math.PI * s) : -0.3;
    const elev = up ? 0.12 + 0.62 * Math.sin(Math.PI * s) : -0.2;   // light elevation (radians-ish slope)
    Ld.set(Math.cos(az), Math.max(0.16, elev), Math.sin(az) * 0.9 + 0.25).normalize();   // sun in the south (+z) sky
    sunL.position.copy(Ld).multiplyScalar(6); sunL.target.position.set(0, 0, 0);
    const day = up ? sm(el / 0.35) : 0, night = sm((u - 0.6) / 0.08) * (1 - sm((u - 0.93) / 0.06));
    sunL.intensity = 1.9 * day; sunL.color.copy(tmp.set(0xffc58a)).lerp(C(0xfff4e2), sm(el / 0.5));
    hemi.intensity = 0.35 + 0.95 * Math.max(day, 0.25 * (1 - night)); hemi.color.copy(tmp.set(0xdfeeff)).lerp(C(0x4a5a8a), night);
    groundM.color.copy(tmp.set(0x6f9a4a)).lerp(C(0x1d2a1c), night * 0.85);
    // shadow: flatten along the sun, fades out near sunset
    const lx = Ld.x / Ld.y, lz = Ld.z / Ld.y, h = 0.0005;
    shMat.set(1, -lx, 0, lx * h, 0, 0, 0, h, 0, -lz, 1, lz * h, 0, 0, 0, 1); shadow.matrix.copy(shMat); shadow.matrixWorldNeedsUpdate = true;
    shM.opacity = 0.42 * day; shadow.visible = day > 0.02;
    // visual sun/moon: same azimuth, low arc so they cross the frame behind the house
    sunD.visible = up && el > -0.02; sunD.position.set(Math.cos(az) * 8, 0.3 + Math.sin(Math.PI * s) * 2.1, Math.sin(az) * 8 * 0.9 + 1.6);
    const mu = (u - DAY_LEN) / (1 - DAY_LEN), ma = Math.PI * clamp(mu);
    moonD.visible = night > 0.05; moonD.material.opacity = night; moonD.position.set(Math.cos(ma) * 8, 0.6 + Math.sin(ma) * 1.6, Math.sin(ma) * 7 + 1.6);
    stars.material.opacity = night * 0.9; stars.visible = night > 0.05;
    // windows warm at dusk and night, wall fill dims
    const lit = sm((u - 0.55) / 0.08) * (1 - sm((u - 0.95) / 0.05));
    glassM.emissive.copy(glass0).lerp(warm, lit); glassM.emissiveIntensity = 0.45 + 2.2 * lit; inL.intensity = 1.6 * lit;
    cobM.emissiveIntensity = cob0 * (0.25 + 0.75 * Math.max(day, 0.3));
    return { day, night, lit };
  }

  // ---- cameras ----
  const tgt = new THREE.Vector3(0, 0.2, 0);
  function orbitCam(t, r = 1.7) { const a = -Math.PI / 2 + Math.sin(t * 0.09) * 0.6; cam.position.set(Math.cos(a) * r, 0.4 + Math.sin(t * 0.21) * 0.05, Math.sin(a) * r); cam.fov = 34; cam.lookAt(tgt.x, tgt.y + 0.1, tgt.z); }
  function overCam(k) { const a = -Math.PI / 2 + 0.35; cam.position.set(Math.cos(a) * (3.6 - 0.4 * k), 1.6 + 1.0 * k, Math.sin(a) * (3.6 - 0.4 * k)); cam.fov = 40; cam.lookAt(0, 0.1, 0); }   // high enough that the whole camera path shows around the house
  function rideCam(f) { const i = Math.floor(((f % 1) + 1) % 1 * PN); const p = pathPts[i]; cam.position.copy(p); cam.fov = 44; cam.lookAt(tgt); }

  let story = null, acc = 0, t = 0, frames = 0, lastU = 0;
  const every = phone ? 1 / 10 : 1 / 30, CYCLE = 36;
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 2.6);
  let pic = null, dist = 0; const NEAR = 6.5, FAR = 11;
  function visible(camera) {
    if (!pic) return true; sph.center.copy(pic.position);   // the wall frame group sits directly in the scene (already moved by the room transform)
    dist = camera.position.distanceTo(sph.center); if (dist > FAR) return false;   // from across the hall the picture is tiny: keep the last frame
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); return fr.intersectsSphere(sph);
  }
  function render(renderer, target = rt) {
    const prev = renderer.getRenderTarget(); cam.aspect = target.width / target.height; cam.updateProjectionMatrix();
    renderer.setRenderTarget(target); renderer.render(rs, cam); renderer.setRenderTarget(prev);
  }
  // story state: { u, cam: 'orbit'|'over'|'ride', k, f, path, camIcon, freeze }
  function applyState(s) {
    lastU = s.u ?? lastU; setTime(lastU);
    pathL.visible = !!s.path; if (s.path) pathG.setDrawRange(0, Math.floor(clamp(s.path) * (PN + 1)));
    camI.visible = !!s.camIcon; if (s.camIcon) { const i = Math.floor(((s.f % 1) + 1) % 1 * PN); camI.position.copy(pathPts[i]); camI.lookAt(tgt); }
    if (s.cam === 'over') overCam(s.k || 0); else if (s.cam === 'ride') rideCam(s.f || 0); else orbitCam(s.t ?? t);
  }
  function update(renderer, camera, dt, on = true) {
    t += dt; acc += dt;
    // v0.9.10: the four thumbnails used to be read back from the GPU in one go on the first frame (a long freeze); now one every 0.8 s, starting 2 s later
    if (!thumbsDone && o.thumbs && frames > 0) { thumbAcc += dt; if (thumbAcc > (thumbI === 0 ? 2 : 0.8)) { thumbAcc = 0; makeThumbs(renderer); } }
    if (frames > 0 && (acc < every || !visible(camera) || (dist > NEAR && acc < every * 2.5))) return false;   // distance + view gate (the room has no zone of its own); slower when not close
    acc = 0;
    if (story) { if (story.freeze && frames > 0 && story.done) return false; applyState(story); if (story.freeze) story.done = true; }
    else { pathL.visible = camI.visible = false; lastU = (t / CYCLE + 0.12) % 1; setTime(lastU); orbitCam(t); }
    render(renderer); frames++;
    return true;
  }
  // ---- the four thumbnails under the screen: stills of the same scene at four times of day ----
  let thumbsDone = false, thumbI = 0, thumbAcc = 0, trt = null, tbuf = null;
  const SHOTS = [{ u: 0.1, a: -2.0, r: 2.3, y: 0.45 }, { u: 0.3, a: -1.25, r: 2.2, y: 1.1 }, { u: 0.585, a: -0.7, r: 2.2, y: 0.5 }, { u: 0.78, a: -1.75, r: 2.0, y: 0.42 }];
  function makeThumbs(renderer) {   // draws ONE thumbnail per call
    const tw = 320, th = 200; if (!trt) { trt = new THREE.WebGLRenderTarget(tw, th, { stencilBuffer: true }); trt.texture.colorSpace = THREE.SRGBColorSpace; tbuf = new Uint8Array(tw * th * 4); }
    const buf = tbuf; const keep = { u: lastU, p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, pv: pathL.visible, cv: camI.visible };
    pathL.visible = camI.visible = false;
    [SHOTS[thumbI]].forEach((s) => {
      const i = thumbI; const c = o.thumbs[i]; if (!c) return;
      setTime(s.u); cam.position.set(Math.cos(s.a) * s.r, s.y, Math.sin(s.a) * s.r); cam.fov = 36; cam.lookAt(0, 0.25, 0);
      render(renderer, trt); renderer.readRenderTargetPixels(trt, 0, 0, tw, th, buf);
      const x = c.canvas.getContext('2d'), img = x.createImageData(tw, th);
      for (let y = 0; y < th; y++) img.data.set(buf.subarray((th - 1 - y) * tw * 4, (th - y) * tw * 4), y * tw * 4);   // flip rows
      for (let j = 3; j < img.data.length; j += 4) img.data[j] = 255;
      const tc = document.createElement('canvas'); tc.width = tw; tc.height = th; tc.getContext('2d').putImageData(img, 0, 0);
      const W = c.canvas.width, H = c.canvas.height; x.drawImage(tc, 0, 0, W, H);
      x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = 'rgba(20,22,26,.55)'; x.fillRect(14, 14, 120, 42); x.fillStyle = '#fff'; x.font = '600 28px sans-serif'; x.textAlign = 'left'; x.fillText('Shot ' + (i + 1), 24, 45);
      if (c.tex) c.tex.needsUpdate = true;
    });
    thumbI++; if (thumbI >= SHOTS.length) { thumbsDone = true; trt.dispose(); trt = null; tbuf = null; }
    setTime(keep.u); cam.position.copy(keep.p); cam.quaternion.copy(keep.q); cam.fov = keep.fov; pathL.visible = keep.pv; camI.visible = keep.cv;
  }
  return {
    rt, scene: rs, cam, update, setTime, size, every,
    setPic(m) { pic = m; },
    setStory(s) {   // null = back to the idle loop; called every frame by the story, the render stays throttled
      if (!s) { if (story) { story = null; acc = every; } return; }
      const done = story && story.freeze && s.freeze ? story.done : false; if (!story) acc = every; story = { ...s, done };
    },
    info: () => ({ frames, size, every, story: !!story, u: +lastU.toFixed(3), thumbs: thumbsDone, inScene: rs.children.length }),
  };
}
