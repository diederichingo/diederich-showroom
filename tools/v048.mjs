// v0.4.8: pinch-zoom IN past auto-fit, pan while zoomed, tap still selects; no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = (fs.existsSync(dir) ? fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p)) : null)
  || ['/opt/google/chrome/chrome', '/opt/google/chrome-157/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!exe) throw new Error('No Chromium executable found');
const HOST = (process.env.URL || 'http://127.0.0.1:8765/index.html').replace(/\?.*$/, '');
const outd = '/workspace/diederich-showroom/screens/v048/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function boot(page, url) {
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) { const t = m.text(); if (/favicon\.ico/i.test(t) || /status of 404 \(File not found\)/i.test(t)) return; logs.push(m.type() + ': ' + t); } });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  const resp = await page.goto(url + (url.includes('?') ? '&' : '?') + '_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom, null, { timeout: 90000 });
  return { logs, status: resp?.status() };
}

async function pinch(page, x, y, startDist, endDist, steps = 12) {
  await page.evaluate(async ({ x, y, startDist, endDist, steps }) => {
    const c = document.querySelector('canvas');
    const fire = (type, id, cx, cy) => {
      c.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch',
        clientX: cx, clientY: cy, buttons: type === 'pointerup' ? 0 : 1, isPrimary: id === 21,
      }));
    };
    fire('pointerdown', 21, x - startDist / 2, y);
    fire('pointerdown', 22, x + startDist / 2, y);
    for (let i = 1; i <= steps; i++) {
      const d = startDist + (endDist - startDist) * (i / steps);
      fire('pointermove', 21, x - d / 2, y);
      fire('pointermove', 22, x + d / 2, y);
    }
    fire('pointerup', 21, x - endDist / 2, y);
    fire('pointerup', 22, x + endDist / 2, y);
  }, { x, y, startDist, endDist, steps });
}

const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageP = await ctxP.newPage();
const phone = await boot(pageP, HOST + '?lang=en&touch=1&quality=fast');
await pageP.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await pageP.evaluate(() => { const h = document.getElementById('help'); if (h) h.classList.add('hidden'); __showroom.zoomTo('info', 0); });
await pageP.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.W.info && __showroom.W.info.openAmt > 0.85, null, { timeout: 20000 });
await pageP.waitForTimeout(450);

const before = await pageP.evaluate(() => {
  const i = __showroom.infoCam;
  return { r: +i.r.toFixed(3), fitR: +i.fitR.toFixed(3), minR: +i.minR.toFixed(3), az: +i.az.toFixed(3), panX: +i.panX.toFixed(3), panZ: +i.panZ.toFixed(3) };
});

// Spread fingers (80 -> 280) should zoom IN well past the old 0.85*fit floor.
await pinch(pageP, 195, 420, 80, 280, 14);
await pageP.waitForTimeout(200);
const afterPinch = await pageP.evaluate(() => {
  const i = __showroom.infoCam;
  return { r: +i.r.toFixed(3), fitR: +i.fitR.toFixed(3), minR: +i.minR.toFixed(3), zoom: +(i.fitR / i.r).toFixed(2) };
});
const pinchInOk = afterPinch.r < before.fitR / 2.2 && afterPinch.r >= afterPinch.minR - 0.02 && afterPinch.zoom >= 2.2;

// One-finger drag while zoomed should pan (not only orbit).
const pan0 = await pageP.evaluate(() => ({ panX: __showroom.infoCam.panX, panZ: __showroom.infoCam.panZ, az: __showroom.infoCam.az, look: { x: __showroom.infoCam.look.x, z: __showroom.infoCam.look.z } }));
await pageP.mouse.move(240, 430);
await pageP.mouse.down();
await pageP.mouse.move(140, 500, { steps: 10 });
await pageP.mouse.up();
await pageP.waitForTimeout(200);
const pan1 = await pageP.evaluate(() => ({ panX: __showroom.infoCam.panX, panZ: __showroom.infoCam.panZ, az: __showroom.infoCam.az, look: { x: __showroom.infoCam.look.x, z: __showroom.infoCam.look.z } }));
const panDist = Math.hypot(pan1.panX - pan0.panX, pan1.panZ - pan0.panZ);
const panOk = panDist > 0.08;

const labelSize = await pageP.evaluate(() => {
  const cam = __showroom.camera; cam.updateMatrixWorld(true);
  const labs = __showroom.W.info.labels;
  let maxW = 0, maxH = 0, nVis = 0;
  const right = new (__showroom.camera.position.constructor)(1, 0, 0).applyQuaternion(cam.quaternion);
  const up = new (__showroom.camera.position.constructor)(0, 1, 0).applyQuaternion(cam.quaternion);
  for (const k of Object.keys(labs)) {
    const sp = labs[k]; if (!sp.visible) continue;
    sp.updateMatrixWorld(true);
    const w = sp.getWorldPosition(new (sp.position.constructor)());
    const q = w.clone().project(cam);
    if (q.z <= -1 || q.z >= 1 || Math.abs(q.x) > 1.4 || Math.abs(q.y) > 1.4) continue;
    nVis++;
    const parentScale = sp.parent ? sp.parent.getWorldScale(new (sp.position.constructor)()).x : 1;
    // Sprite world scale is misleading; use local * parent scale (already includes labelWorldMul).
    const hw = sp.scale.x * parentScale * 0.5;
    const hh = sp.scale.y * parentScale * 0.5;
    const L = w.clone().addScaledVector(right, -hw).project(cam);
    const R = w.clone().addScaledVector(right, hw).project(cam);
    const B = w.clone().addScaledVector(up, -hh).project(cam);
    const T = w.clone().addScaledVector(up, hh).project(cam);
    const pxw = Math.abs(R.x - L.x) * 0.5 * innerWidth;
    const pxh = Math.abs(T.y - B.y) * 0.5 * innerHeight;
    maxW = Math.max(maxW, pxw);
    maxH = Math.max(maxH, pxh);
  }
  return { maxW: +maxW.toFixed(1), maxH: +maxH.toFixed(1), nVis, mul: __showroom.W.info.labelWorldMul };
});
// Must stay readable but not fill the 390px phone: cap ~72% width, ~18% height.
const labelOk = labelSize.maxW > 40 && labelSize.maxW < 390 * 0.72 && labelSize.maxH < 844 * 0.2;

await pageP.screenshot({ path: outd + 'phone_zoom_in.png', timeout: 180000 });

// Tap a visible room (label or room volume) after zoom+pan.
const tap = await pageP.evaluate(() => {
  const cam = __showroom.camera; cam.updateMatrixWorld(true);
  const labs = __showroom.W.info.labels;
  const rooms = __showroom.W.info.rooms;
  const keys = Object.keys(labs);
  const project = (obj) => {
    obj.updateMatrixWorld(true);
    const w = obj.getWorldPosition(obj.position.clone());
    const q = w.clone().project(cam);
    const x = (q.x * 0.5 + 0.5) * innerWidth, y = (-q.y * 0.5 + 0.5) * innerHeight;
    const visible = q.z > -1 && q.z < 1 && x > 16 && x < innerWidth - 16 && y > 16 && y < innerHeight - 80
      && Math.abs(q.x) < 0.92 && Math.abs(q.y) < 0.92;
    return { x, y, visible, z: q.z };
  };
  // Prefer a room volume in view (more likely at close zoom than an edge label).
  for (const key of keys) {
    const b = rooms[key]; if (!b) continue;
    const p = project(b);
    if (p.visible) return { key, x: p.x, y: p.y, via: 'room' };
  }
  for (const key of keys) {
    const sp = labs[key]; if (!sp || !sp.visible) continue;
    const p = project(sp);
    if (p.visible) return { key, x: p.x, y: p.y, via: 'label' };
  }
  return { key: null, visible: false };
});

let card = { shown: false };
if (tap && tap.key) {
  const pickDbg = await pageP.evaluate(({ x, y }) => {
    const hit = __showroom.pickAt(x, y);
    __showroom.onTap(x, y);
    return { hit: hit && { item: hit.item, room: hit.room, view: hit.view } };
  }, tap);
  await pageP.waitForTimeout(400);
  card = await pageP.evaluate(() => ({
    shown: !document.getElementById('card').classList.contains('hidden'),
    room: __showroom.S.room,
    title: document.getElementById('cardTitle')?.textContent,
  }));
  card.pickDbg = pickDbg;
}
const tapOk = !!(tap && tap.key && card.shown && card.room === tap.key);

const badge = await pageP.evaluate(() => document.getElementById('badge')?.textContent);
const refl = await pageP.evaluate(() => {
  let u = null;
  __showroom.W.scene.traverse((o) => {
    if (u) return;
    const m = o.material;
    if (m && m.uniforms && m.uniforms.uRefl) u = m.uniforms.uRefl.value;
  });
  return u;
});
await ctxP.close();

const pass = phone.status === 200 && !phone.logs.length
  && String(badge).includes('0.4.8')
  && pinchInOk && panOk && labelOk && tapOk
  && refl === 0.8;

console.log(JSON.stringify({
  pass, badge, pinchInOk, panOk, labelOk, tapOk, refl,
  before, afterPinch, pan0, pan1, panDist, labelSize, tap, card,
  logs: phone.logs,
}, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
