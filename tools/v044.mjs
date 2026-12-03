// v0.4.4: desktop + phone screenshots of courtyard pool and entrance fountains; no console errors.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const BASE = process.env.URL || 'http://127.0.0.1:8765/index.html?lang=pt';
const outd = '/workspace/diederich-showroom/screens/v044/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function pose(page, x, z, yaw, pitch) {
  await page.evaluate(({ x, z, yaw, pitch }) => {
    const w = __showroom.walk;
    Object.assign(w, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
    __showroom.S.mode = 'walk';
    __showroom.S.ui = 'free';
    const h = document.getElementById('help'); if (h) h.classList.add('hidden');
  }, { x, z, yaw, pitch });
  await page.waitForTimeout(1600);
}

async function run(name, vp, touch) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  const url = BASE + (touch ? '&touch=1' : '');
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S && __showroom.S.ui === 'free', null, { timeout: 90000 });
  await page.waitForTimeout(400);
  const badge = await page.evaluate(() => document.getElementById('badge')?.textContent);

  // Long courtyard pool from the south walkway (receção side), slight 3/4
  await pose(page, 3.45, -13.1, 0.28, -0.22);
  const cam1 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, yaw: __showroom.walk.yaw, ui: __showroom.S.ui, mode: __showroom.S.mode }));
  await page.screenshot({ path: `${outd}${name}_courtyard_pool.png`, timeout: 180000 });

  // Closer lily cluster
  await pose(page, 3.55, -22.3, Math.PI / 2, -0.55);
  await page.screenshot({ path: `${outd}${name}_courtyard_lilies.png`, timeout: 180000 });

  // Entrance fountains from the south forecourt, looking north at both basins.
  // Portrait FOV is too tight at walking distance, so freeze the camera and widen slightly.
  await page.evaluate((tall) => {
    const h = document.getElementById('help'); if (h) h.classList.add('hidden');
    __showroom.S.ui = 'shot';
    const c = __showroom.camera;
    c.position.set(0, 2.05, tall ? 17.4 : 16.4);
    c.lookAt(0, 0.45, 9.4);
    c.fov = tall ? 92 : 58;
    c.updateProjectionMatrix();
  }, vp.height > vp.width);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${outd}${name}_entrance_fountains.png`, timeout: 180000 });

  const fx = await page.evaluate(() => {
    __showroom.setQuality('fast');
    return { hasSetQ: typeof __showroom.W.setQuality === 'function', badge: document.getElementById('badge')?.textContent, ui: __showroom.S.ui };
  });
  await page.waitForTimeout(600);

  await ctx.close();
  return { name, status: resp?.status(), badge, logs, fx, cam1 };
}

const desktop = await run('desktop', { width: 1280, height: 720 }, false);
const phone = await run('phone', { width: 390, height: 844 }, true);
const pass = [desktop, phone].every((r) => r.status === 200 && !r.logs.length && String(r.badge).includes('0.4.4'));
console.log(JSON.stringify({ pass, desktop, phone }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
