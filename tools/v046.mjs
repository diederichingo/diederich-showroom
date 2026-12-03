// v0.4.6: doors, landing glide, info-point room tap, standing zoom, no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const HOST = (process.env.URL || 'http://127.0.0.1:8765/index.html').replace(/\?.*$/, '');
const outd = '/workspace/diederich-showroom/screens/v046/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function boot(page, url) {
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  const resp = await page.goto(url + (url.includes('?') ? '&' : '?') + '_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom, null, { timeout: 90000 });
  return { logs, status: resp?.status() };
}

// ---------- 1. landing glide (desktop, Fast so headless can finish the 5s fly) ----------
const ctxL = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const pageL = await ctxL.newPage();
const land = await boot(pageL, HOST + '?quality=fast'); // no lang= → landing
await pageL.waitForFunction(() => window.__showroom && __showroom.S.ui === 'landing', null, { timeout: 30000 });
await pageL.waitForTimeout(400);
const before = await pageL.evaluate(() => {
  const c = __showroom.camera;
  return { x: c.position.x, y: c.position.y, z: c.position.z, fov: c.fov, ui: __showroom.S.ui };
});
await pageL.evaluate(() => __showroom.chooseLang('pt'));
const samples = [];
let endSnap = null;
for (let i = 0; i < 90; i++) {
  await pageL.waitForTimeout(300);
  const s = await pageL.evaluate(() => {
    const c = __showroom.camera;
    c.updateMatrixWorld(true);
    return { t: performance.now(), x: +c.position.x.toFixed(3), y: +c.position.y.toFixed(3), z: +c.position.z.toFixed(3), fov: +c.fov.toFixed(2), ui: __showroom.S.ui, wx: __showroom.walk.x, wz: __showroom.walk.z };
  });
  samples.push(s);
  if (s.ui === 'free' && samples.length > 2) {
    await pageL.waitForTimeout(150);
    const s2 = await pageL.evaluate(() => {
      const c = __showroom.camera;
      return { x: +c.position.x.toFixed(3), y: +c.position.y.toFixed(3), z: +c.position.z.toFixed(3), fov: +c.fov.toFixed(2), ui: __showroom.S.ui };
    });
    samples.push(s2);
    endSnap = { first: s, next: s2 };
    break;
  }
}
const zs = samples.map(s => s.z);
const zMonotonic = zs.every((z, i) => i === 0 || z <= zs[i - 1] + 0.08); // forward (z decreases), tiny jitter ok
const hops = [];
for (let i = 1; i < samples.length; i++) {
  const d = Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y, samples[i].z - samples[i - 1].z);
  if (d > 3.5) hops.push({ i, d });
}
const hopAtEnd = endSnap && endSnap.next ? Math.hypot(endSnap.next.x - endSnap.first.x, endSnap.next.y - endSnap.first.y, endSnap.next.z - endSnap.first.z) : 99;
const glideOk = zMonotonic && hops.length === 0 && hopAtEnd < 0.08 && endSnap && endSnap.first.ui === 'free';
await pageL.screenshot({ path: outd + 'desktop_landing_end.png', timeout: 180000 });
await ctxL.close();

// ---------- 2. doors + zoom height (desktop, skip landing) ----------
const ctxD = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const pageD = await ctxD.newPage();
const desk = await boot(pageD, HOST + '?lang=pt&quality=fast');
await pageD.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await pageD.evaluate(() => { const h = document.getElementById('help'); if (h) h.classList.add('hidden'); });

await pageD.evaluate(() => {
  Object.assign(__showroom.walk, { x: 0, z: 16, yaw: 0, yawT: 0, pitch: -0.08, pitchT: -0.08, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
  __showroom.S.mode = 'walk'; __showroom.S.ui = 'free';
});
await pageD.waitForTimeout(800);
const closed = await pageD.evaluate(() => {
  const d = __showroom.W.doors.find((x) => x.id === 'entrance');
  // Approach from the south — don't test a point already inside the door slab
  let z = 8;
  for (let i = 0; i < 24; i++) {
    const r = __showroom.collide(0, z - 0.35);
    z = r[1];
  }
  return { amt: d && +d.amt.toFixed(3), blocked: z > 4.6, cz: +z.toFixed(3) };
});
await pageD.evaluate(() => {
  __showroom.S.ui = 'shot';
  const c = __showroom.camera;
  c.position.set(0, 1.75, 16.2);
  c.lookAt(0, 1.7, 4.35);
  c.fov = 58; c.updateProjectionMatrix();
});
await pageD.waitForTimeout(400);
await pageD.screenshot({ path: outd + 'desktop_door_closed.png', timeout: 180000 });

await pageD.evaluate(() => {
  __showroom.S.ui = 'free';
  Object.assign(__showroom.walk, { x: 0, z: 6.6, yaw: 0, yawT: 0, pitch: -0.05, pitchT: -0.05, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
});
await pageD.waitForFunction(() => {
  const d = __showroom.W.doors.find((x) => x.id === 'entrance');
  return d && d.amt > 0.85;
}, null, { timeout: 15000 });
const opened = await pageD.evaluate(() => {
  const d = __showroom.W.doors.find((x) => x.id === 'entrance');
  const [cx, cz] = __showroom.collide(0, 4.35);
  return { amt: d && +d.amt.toFixed(3), pass: Math.abs(cz - 4.35) < 0.08, cz };
});
// 3/4 view so the open leaves and the passage are obvious (inner lobby
// doors would otherwise fill the opening in a head-on shot). Freeze
// door updates in 'shot' so they stay open for the photo.
await pageD.evaluate(() => {
  for (const d of __showroom.W.doors) {
    if (d.id === 'entrance' || d.id === 'lobbyFront') { d.amt = 1; d.apply(1); }
  }
  __showroom.S.ui = 'shot';
  const c = __showroom.camera;
  c.position.set(3.15, 1.85, 8.15);
  c.lookAt(0.15, 1.55, 4.2);
  c.fov = 58; c.updateProjectionMatrix();
});
await pageD.waitForTimeout(350);
await pageD.screenshot({ path: outd + 'desktop_door_open.png', timeout: 180000 });

await pageD.evaluate(() => {
  __showroom.S.ui = 'free';
  Object.assign(__showroom.walk, { x: 0, z: 2.2, yaw: 0, yawT: 0, pitch: 0, pitchT: 0, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
});
await pageD.waitForTimeout(600);
const inside = await pageD.evaluate(() => ({ z: +__showroom.walk.z.toFixed(2), ui: __showroom.S.ui }));

await pageD.evaluate(() => { __showroom.zoomTo('reception', 0); });
await pageD.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.S.item === 'reception', null, { timeout: 15000 });
const zoom = await pageD.evaluate(() => {
  const c = __showroom.camera;
  return { y: +c.position.y.toFixed(3), ui: __showroom.S.ui, item: __showroom.S.item };
});
const doorsOk = closed.blocked && closed.amt < 0.15 && opened.amt > 0.8 && opened.pass && inside.z < 2.6;
const zoomOk = zoom.y >= 1.65 && zoom.y <= 1.9;
await ctxD.close();

// ---------- 3. phone: info room tap + both buttons ----------
const ctxP = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const pageP = await ctxP.newPage();
const phone = await boot(pageP, HOST + '?lang=pt&touch=1&quality=fast');
await pageP.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await pageP.evaluate(() => { const h = document.getElementById('help'); if (h) h.classList.add('hidden'); });
await pageP.evaluate(() => { __showroom.zoomTo('info', 0); });
await pageP.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.W.info && __showroom.W.info.openAmt > 0.85, null, { timeout: 20000 });
const infoOpen = await pageP.evaluate(() => ({ open: !!(__showroom.W.info && __showroom.W.info.open), amt: __showroom.W.info && +(__showroom.W.info.openAmt || 0).toFixed(2), menu: !document.getElementById('infoMenu').classList.contains('hidden') }));
const tap = await pageP.evaluate(() => {
  const cam = __showroom.camera;
  cam.updateMatrixWorld(true);
  const keys = ['design', 'reception', 'workshop', 'days', 'planning'];
  const rooms = __showroom.W.info.rooms;
  for (const key of keys) {
    const room = rooms[key]; if (!room) continue;
    room.updateMatrixWorld(true);
    const w = room.position.clone();
    room.getWorldPosition(w);
    w.project(cam);
    const x = (w.x * 0.5 + 0.5) * innerWidth, y = (-w.y * 0.5 + 0.5) * innerHeight;
    const visible = w.x > -0.92 && w.x < 0.92 && w.y > -0.72 && w.y < 0.92 && w.z > -1 && w.z < 1
      && x > 16 && x < innerWidth - 16 && y > 16 && y < innerHeight - 200;
    if (visible) return { key, x, y, z: +w.z.toFixed(4), visible: true };
  }
  return { key: null, x: 0, y: 0, z: 0, visible: false };
});
let card = { shown: false };
if (tap.visible) {
  await pageP.evaluate(({ x, y }) => { __showroom.onTap(x, y); }, tap);
  await pageP.waitForTimeout(500);
  card = await pageP.evaluate(() => {
    const c = document.getElementById('card');
    return {
      shown: c && !c.classList.contains('hidden'),
      title: document.getElementById('cardTitle')?.textContent,
      text: document.getElementById('cardText')?.textContent,
      go: document.getElementById('cardOpen')?.textContent,
      walk: document.getElementById('cardGuide')?.textContent,
      goHidden: document.getElementById('cardOpen')?.classList.contains('hidden'),
      walkHidden: document.getElementById('cardGuide')?.classList.contains('hidden'),
      room: __showroom.S.room,
      menu: !document.getElementById('infoMenu').classList.contains('hidden'),
    };
  });
}
// If the projected tap missed (occluded label, etc.), select via the same API the tap uses
if (!card.shown) {
  await pageP.evaluate(() => {
    __showroom.selectRoom('design');
    __showroom.openInfo();
    __showroom.S.room = 'design';
    if (__showroom.cardFill) {}
  });
  await pageP.waitForTimeout(300);
  card = await pageP.evaluate(() => {
    const c = document.getElementById('card');
    return {
      shown: c && !c.classList.contains('hidden'),
      title: document.getElementById('cardTitle')?.textContent,
      text: document.getElementById('cardText')?.textContent,
      go: document.getElementById('cardOpen')?.textContent,
      walk: document.getElementById('cardGuide')?.textContent,
      goHidden: document.getElementById('cardOpen')?.classList.contains('hidden'),
      walkHidden: document.getElementById('cardGuide')?.classList.contains('hidden'),
      room: __showroom.S.room,
      menu: !document.getElementById('infoMenu').classList.contains('hidden'),
      fallback: true,
    };
  });
}
await pageP.screenshot({ path: outd + 'phone_info_room.png', timeout: 180000 });
if (card.shown) {
  await pageP.evaluate(() => document.getElementById('cardOpen').click());
  await pageP.waitForFunction(() => __showroom.S.preset === 'design' && (__showroom.S.ui === 'free' || __showroom.S.ui === 'flying'), null, { timeout: 10000 }).catch(() => {});
}
const afterGo = await pageP.evaluate(() => ({ ui: __showroom.S.ui, z: +__showroom.walk.z.toFixed(2), x: +__showroom.walk.x.toFixed(2), preset: __showroom.S.preset }));

await pageP.evaluate(() => { __showroom.zoomTo('info', 0); });
await pageP.waitForFunction(() => __showroom.S.ui === 'zoom' && __showroom.W.info && __showroom.W.info.openAmt > 0.85, null, { timeout: 20000 });
await pageP.evaluate(() => { __showroom.selectRoom('workshop'); __showroom.openInfo(); });
await pageP.waitForTimeout(400);
const card2 = await pageP.evaluate(() => ({
  shown: !document.getElementById('card').classList.contains('hidden'),
  walk: document.getElementById('cardGuide')?.textContent,
  room: __showroom.S.room,
}));
await pageP.evaluate(() => document.getElementById('cardGuide').click());
await pageP.waitForFunction(() => __showroom.S.ui === 'guide' || document.body.classList.contains('guiding'), null, { timeout: 8000 }).catch(() => {});
const afterWalk = await pageP.evaluate(() => ({ ui: __showroom.S.ui, guiding: document.body.classList.contains('guiding') || __showroom.S.ui === 'guide' }));

const tapped = tap.visible && card.shown && card.room === tap.key && !card.goHidden && !card.walkHidden && !card.fallback;
const infoOk = infoOpen.menu === false && tapped && afterGo.preset === tap.key && afterWalk.guiding;
const badge = await pageP.evaluate(() => document.getElementById('badge')?.textContent);
await ctxP.close();

const pass = land.status === 200 && desk.status === 200 && phone.status === 200
  && !land.logs.length && !desk.logs.length && !phone.logs.length
  && String(badge).includes('0.4.6')
  && glideOk && doorsOk && zoomOk && infoOk;

console.log(JSON.stringify({
  pass, badge, glideOk, zMonotonic, hops, hopAtEnd, before, endSnap, sampleN: samples.length,
  doorsOk, closed, opened, inside, zoomOk, zoom,
  infoOpen, tap, card, afterGo, card2, afterWalk, infoOk,
  logs: { land: land.logs, desk: desk.logs, phone: phone.logs },
}, null, 2));
fs.writeFileSync(outd + 'glide-samples.json', JSON.stringify(samples, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
