// v0.4.7: phone model auto-fit + orbit, full-arch entrance, no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = (fs.existsSync(dir) ? fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p)) : null)
  || ['/opt/google/chrome/chrome', '/opt/google/chrome-157/chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
if (!exe) throw new Error('No Chromium executable found');
const HOST = (process.env.URL || 'http://127.0.0.1:8765/index.html').replace(/\?.*$/, '');
const outd = '/workspace/diederich-showroom/screens/v047/';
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

// ---------- 1. phone: model fits, labels on screen, drag orbits, tap selects ----------
const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageP = await ctxP.newPage();
const phone = await boot(pageP, HOST + '?lang=en&touch=1&quality=fast');
await pageP.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await pageP.evaluate(() => { const h = document.getElementById('help'); if (h) h.classList.add('hidden'); });
await pageP.evaluate(() => { __showroom.zoomTo('info', 0); });
await pageP.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.W.info && __showroom.W.info.openAmt > 0.85, null, { timeout: 20000 });
await pageP.waitForTimeout(400);

const labels = await pageP.evaluate(() => {
  const cam = __showroom.camera;
  cam.updateMatrixWorld(true);
  const out = [];
  const labs = __showroom.W.info.labels;
  for (const key of Object.keys(labs)) {
    const sp = labs[key];
    if (!sp.visible) { out.push({ key, visible: false, onScreen: false }); continue; }
    sp.updateMatrixWorld(true);
    const w = sp.position.clone();
    sp.getWorldPosition(w);
    const ws = w.clone(); sp.getWorldScale(ws);
    // check sprite center and left/right edges
    const pts = [
      w,
      w.clone().add({ x: 0, y: 0, z: 0 }),
    ];
    // approximate left/right in world using camera right
    cam.updateMatrixWorld(true);
    const right = new (w.constructor)(1, 0, 0).applyQuaternion(cam.quaternion);
    const hw = (sp.scale.x * (sp.parent?.getWorldScale(new (w.constructor)()).x || 1)) * 0.45;
    const L = w.clone().addScaledVector(right, -hw);
    const R = w.clone().addScaledVector(right, hw);
    const project = (p) => {
      const q = p.clone().project(cam);
      return { x: (q.x * 0.5 + 0.5) * innerWidth, y: (-q.y * 0.5 + 0.5) * innerHeight, z: q.z, ndcX: q.x, ndcY: q.y };
    };
    const c = project(w), l = project(L), r = project(R);
    const margin = 6;
    const onScreen = [c, l, r].every((q) => q.x > margin && q.x < innerWidth - margin && q.y > margin && q.y < innerHeight - margin && q.z > -1 && q.z < 1);
    out.push({ key, visible: true, onScreen, x: +c.x.toFixed(1), y: +c.y.toFixed(1), lx: +l.x.toFixed(1), rx: +r.x.toFixed(1), name: sp.userData.room });
  }
  return out;
});
const labelOk = labels.length >= 11 && labels.every((l) => l.visible && l.onScreen);

const camInfo = await pageP.evaluate(() => {
  const c = __showroom.camera, i = __showroom.infoCam;
  return { x: +c.position.x.toFixed(2), y: +c.position.y.toFixed(2), z: +c.position.z.toFixed(2), fov: c.fov, r: i && +i.r.toFixed(2), az: i && +i.az.toFixed(2), el: i && +i.el.toFixed(2), look: i && i.look && { x: +i.look.x.toFixed(2), y: +i.look.y.toFixed(2), z: +i.look.z.toFixed(2) } };
});
await pageP.screenshot({ path: outd + 'phone_model.png', timeout: 180000 });


const az0 = await pageP.evaluate(() => __showroom.infoCam.az);
await pageP.mouse.move(220, 400);
await pageP.mouse.down();
await pageP.mouse.move(150, 400, { steps: 8 });
await pageP.mouse.up();
await pageP.waitForTimeout(200);
const az1 = await pageP.evaluate(() => __showroom.infoCam.az);
const dragOk = Math.abs(az1 - az0) > 0.12;

// tap a label (generous, always pickable) at its projected center
const tap = await pageP.evaluate(() => {
  const cam = __showroom.camera;
  cam.updateMatrixWorld(true);
  const keys = ['design', 'reception', 'animation', 'workshop', 'planning'];
  const labs = __showroom.W.info.labels;
  for (const key of keys) {
    const sp = labs[key]; if (!sp || !sp.visible) continue;
    sp.updateMatrixWorld(true);
    const w = sp.position.clone();
    sp.getWorldPosition(w);
    w.project(cam);
    const x = (w.x * 0.5 + 0.5) * innerWidth, y = (-w.y * 0.5 + 0.5) * innerHeight;
    const visible = Math.abs(w.x) < 0.92 && Math.abs(w.y) < 0.92 && w.z > -1 && w.z < 1
      && x > 12 && x < innerWidth - 12 && y > 12 && y < innerHeight - 80;
    if (visible) return { key, x, y, visible: true };
  }
  return { key: null, visible: false };
});
let card = { shown: false };
if (tap.visible) {
  const pickDbg = await pageP.evaluate(({ x, y }) => {
    const hit = __showroom.pickAt(x, y);
    const ui = __showroom.S.ui;
    __showroom.onTap(x, y);
    return { ui, hit: hit && { item: hit.item, room: hit.room, view: hit.view } };
  }, tap);
  await pageP.waitForTimeout(400);
  card = await pageP.evaluate(() => ({
    shown: !document.getElementById('card').classList.contains('hidden'),
    room: __showroom.S.room,
    title: document.getElementById('cardTitle')?.textContent,
    go: document.getElementById('cardOpen')?.textContent,
    walk: document.getElementById('cardGuide')?.textContent,
  }));
  card.pickDbg = pickDbg;
}
const tapOk = tap.visible && card.shown && card.room === tap.key;
const infoOk = labelOk && dragOk && tapOk;
const badge = await pageP.evaluate(() => document.getElementById('badge')?.textContent);
await ctxP.close();

// ---------- 2. walk from landing-end (hero) straight into the lobby ----------
const ctxD = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageD = await ctxD.newPage();
const desk = await boot(pageD, HOST + '?lang=pt&touch=1&quality=fast');
await pageD.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await pageD.evaluate(() => {
  const h = document.getElementById('help'); if (h) h.classList.add('hidden');
  const H = __showroom.heroPose();
  Object.assign(__showroom.walk, { x: H.x, z: H.z, yaw: H.yaw, yawT: H.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
  __showroom.S.mode = 'walk'; __showroom.S.ui = 'free';
  __showroom.setWalkMul(3);
});
await pageD.waitForTimeout(300);
// approach shot: walk a little closer and freeze for the photo
await pageD.evaluate(() => {
  __showroom.setJoy(0, -1);
});
await pageD.waitForFunction(() => __showroom.walk.z < 14, null, { timeout: 20000 }).catch(() => {});
await pageD.evaluate(() => { __showroom.clearJoy(); __showroom.S.ui = 'shot'; });
await pageD.evaluate(() => {
  const c = __showroom.camera;
  c.position.set(0.15, 1.8, 24.5);
  c.lookAt(0, 2.4, 6.5);
  c.fov = 52; c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  return { x: c.position.x, y: c.position.y, z: c.position.z, fov: c.fov };
});
await pageD.waitForTimeout(250);
await pageD.screenshot({ path: outd + 'phone_entrance_approach.png', timeout: 180000 });

await pageD.evaluate(() => { __showroom.S.ui = 'free'; __showroom.setJoy(0, -1); });
await pageD.waitForFunction(() => __showroom.walk.z < 2.0, null, { timeout: 25000 }).catch(() => {});
await pageD.evaluate(() => __showroom.clearJoy());
const walk = await pageD.evaluate(() => {
  const dE = __showroom.W.doors.find((d) => d.id === 'entrance');
  const dL = __showroom.W.doors.find((d) => d.id === 'lobbyFront');
  return {
    x: +__showroom.walk.x.toFixed(2),
    z: +__showroom.walk.z.toFixed(2),
    ui: __showroom.S.ui,
    entranceAmt: dE && +dE.amt.toFixed(3),
    lobbyAmt: dL && +dL.amt.toFixed(3),
  };
});
const walkOk = walk.z < 2.4 && Math.abs(walk.x) < 1.2;
await ctxD.close();

const pass = phone.status === 200 && desk.status === 200
  && !phone.logs.length && !desk.logs.length
  && String(badge).includes('0.4.7')
  && infoOk && walkOk;

console.log(JSON.stringify({
  pass, badge, infoOk, labelOk, dragOk, tapOk, az0, az1, labels, camInfo, tap, card,
  walkOk, walk,
  logs: { phone: phone.logs, desk: desk.logs },
}, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
