// v0.8.5 (AP-15): the House process room's end panel becomes a large raised SCREEN showing the Roundhouse project
// slowly floating and turning — a presentation inside the presentation. Render-to-texture from a second scene + camera.
// Phone: smaller target, fewer updates. Paused when the screen is off-screen or far away.
import * as THREE from 'three';
import { createRoundhouseMaquette } from './roundhouse-build.js?v=0.9.12';

export function createHouseScreen(o) {
  const { scene, M, colBox, phone } = o;
  const C = o.center, W = o.w || 3.6, H = W * 9 / 16, BOT = o.bottom ?? 0.9;
  const g = new THREE.Group(); g.position.set(C[0], 0, C[1]); g.rotation.y = o.rotY || 0; scene.add(g); g.userData.noBatch = true;

  // ---- second scene: gradient backdrop, soft light, the detailed roundhouse model ----
  const rs = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#2b3446'); gr.addColorStop(0.55, '#5a5560'); gr.addColorStop(1, '#c9a27e'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; rs.background = t; }
  rs.add(new THREE.HemisphereLight(0xfff2e0, 0x3a3328, 1.6));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(2, 3, 2); rs.add(key);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.8); rim.position.set(-2, 1.5, -2); rs.add(rim);
  const nop = () => {}; const priv = [];
  const before = rs.children.length;
  const maq = createRoundhouseMaquette(null, { scene: rs, M, pick: nop, view: nop, marker: nop, blobAt: nop, tickers: priv });
  // the maquette is built at its table position; float it around its own centre and hide the table + lamp pieces
  const TX = -16.3, TZ = -6.5, TY = 0.76;
  const holder = new THREE.Group(); rs.add(holder);
  rs.children.slice(before).filter((c) => c !== holder && !c.isLight).forEach((c) => holder.attach(c));
  holder.updateMatrixWorld(true);
  const hideMats = new Set([M.char, M.orange, M.light].filter(Boolean)), bb = new THREE.Box3();
  holder.traverse((m) => { if (m.isSpotLight) m.intensity = 0; if (!m.isMesh) return;
    bb.setFromObject(m); if (hideMats.has(m.material) || bb.min.y < TY - 0.04) m.visible = false; });   // table, legs and the display lamp stay out of the shot
  const pivot = new THREE.Vector3(TX, TY + 0.1, TZ);
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 30);
  const size = phone ? [640, 360] : [1280, 720];
  const rt = new THREE.WebGLRenderTarget(size[0], size[1], { samples: phone ? 0 : 4, colorSpace: THREE.SRGBColorSpace });
  rt.texture.colorSpace = THREE.SRGBColorSpace;

  // ---- the screen: stand, thin dark bezel, the picture, a soft glow behind ----
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.35, metalness: 0.6 });
  const yC = BOT + H / 2;
  const bez = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, H + 0.08, 0.06), dark); bez.position.set(0, yC, -0.035); g.add(bez);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false })); pic.position.set(0, yC, 0.0); g.add(pic);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.9, H + 0.9), new THREE.MeshBasicMaterial({ color: 0xffd9a8, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, yC, -0.075); g.add(glow);
  // floor stand: two slim posts on a low plinth (keeps the glass wall behind it clear)
  [-W * 0.32, W * 0.32].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, BOT + 0.2, 0.06), dark); p.position.set(x, (BOT + 0.2) / 2, -0.09); g.add(p); });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.05, 0.5), dark); foot.position.set(0, 0.025, -0.09); g.add(foot);
  if (colBox) colBox(C[0], C[1] - 0.05, W * 0.85, 0.6);

  let acc = 0, t = 0, frames = 0;
  const every = phone ? 1 / 12 : 1 / 30;           // update rate
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), Math.max(W, H));
  function visible(camera) {
    g.updateMatrixWorld(); sph.center.setFromMatrixPosition(pic.matrixWorld);
    if (camera.position.distanceTo(sph.center) > 26) return false;
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); return fr.intersectsSphere(sph);
  }
  function update(renderer, camera, dt) {
    t += dt; acc += dt;
    if (frames > 0 && (acc < every || !visible(camera))) return false;
    acc = 0; frames++;
    // slow float + turn
    holder.position.set(0, Math.sin(t * 0.6) * 0.03, 0);
    const a = t * 0.18, r = 1.95;
    cam.position.set(pivot.x + Math.sin(a) * r, pivot.y + 0.75 + Math.sin(t * 0.25) * 0.12, pivot.z + Math.cos(a) * r);
    cam.lookAt(pivot.x, pivot.y + holder.position.y, pivot.z);
    const prev = renderer.getRenderTarget(), pxr = renderer.xr && renderer.xr.enabled;
    renderer.setRenderTarget(rt); renderer.render(rs, cam); renderer.setRenderTarget(prev); if (renderer.xr) renderer.xr.enabled = pxr;
    return true;
  }
  return { group: g, update, info: () => ({ frames, size, every }), pic };
}
