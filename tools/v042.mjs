// Phone-size tests for v0.4.2: faster walk, look-up pitch, settings label, no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const BASE = process.env.URL || 'http://127.0.0.1:8765/index.html?help=1&lang=pt&touch=1&quality=fast';
const outd = '/workspace/diederich-showroom/screens/v042/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => logs.push('PAGEERR ' + e.message));

const resp = await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForFunction(() => window.__showroom, null, { timeout: 90000 });
await page.waitForTimeout(1200);
const meta = await page.evaluate(() => ({
  badge: document.getElementById('badge')?.textContent,
  settingsBtn: document.getElementById('btnQuality')?.textContent,
  walkMul: __showroom.walkMul(),
  sens: __showroom.sens(),
}));

// open space south of the building, looking +Z, walk forward with the stick held
await page.evaluate(() => {
  const w = __showroom.walk;
  Object.assign(w, { x: 0, z: 10, yaw: Math.PI, yawT: Math.PI, pitch: 0, pitchT: 0, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
  __showroom.S.mode = 'walk'; __showroom.S.ui = 'free';
  __showroom.setWalkMul(1);
  __showroom.setJoy(0, -1); // full forward
});
const p0 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, spd: Math.hypot(__showroom.walk.vx, __showroom.walk.vz) }));
// hold ~2s; headless frames are slow, so also wait until cruise speed is a brisk walk
let p1 = p0;
for (let i = 0; i < 20; i++) {
  await page.waitForTimeout(500);
  p1 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, spd: Math.hypot(__showroom.walk.vx, __showroom.walk.vz), joy: __showroom.joyState() }));
  if (p1.spd > 2.2 && Math.hypot(p1.x - p0.x, p1.z - p0.z) > 2.0) break;
}
await page.evaluate(() => __showroom.clearJoy());
const dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
const walkOk = dist > 2.0 && p1.spd > 2.2 && p1.joy && p1.z > p0.z;

await page.screenshot({ path: outd + 'phone_walk.png', timeout: 180000 });

// look-drag: slide finger UP and hold; camera should look more UP (dir.y increases), and keep tilting
await page.evaluate(() => {
  const w = __showroom.walk;
  Object.assign(w, { pitch: 0, pitchT: 0, pitchRate: 0, yawRate: 0, vx: 0, vz: 0 });
});
const look = await page.evaluate(() => {
  const el = document.getElementById('gl');
  const ev = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 31, pointerType: 'touch',
    clientX: cx, clientY: cy, isPrimary: true, buttons: 1
  }));
  ev('pointerdown', 260, 520);
  ev('pointermove', 260, 360); // 160px UP
  return true;
});
const lookDir = () => page.evaluate(() => {
  const c = __showroom.camera;
  c.updateMatrixWorld(true);
  const e = c.matrixWorld.elements;
  return { dirY: -e[9], pitch: __showroom.walk.pitch };
});
const l0 = await lookDir();
await page.waitForTimeout(800);
const l1 = await lookDir();
await page.waitForTimeout(800);
const l2 = await lookDir();
await page.evaluate(() => {
  document.getElementById('gl').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31, pointerType: 'touch', isPrimary: true, buttons: 0 }));
});
const lookOk = (l1.dirY > l0.dirY + 0.04) && (l2.dirY > l1.dirY + 0.02);

await page.screenshot({ path: outd + 'phone_lookup.png', timeout: 180000 });

const report = { status: resp?.status(), logs, meta, walk: { p0, p1, dist, walkOk }, look: { l0, l1, l2, lookOk } };
const pass = !logs.length && String(meta.badge).includes('0.4.2') && /⚙/.test(meta.settingsBtn || '') && /Definições|Settings/.test(meta.settingsBtn || '') && walkOk && lookOk;
console.log(JSON.stringify({ pass, ...report }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
