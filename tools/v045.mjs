// v0.4.5: entrance fountains share one colour; courtyard bubblers flow down the row.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const BASE = process.env.URL || 'http://127.0.0.1:8765/index.html?lang=pt';
const outd = '/workspace/diederich-showroom/screens/v045/';
fs.mkdirSync(outd, { recursive: true });

const PAL = [0xff5a5a, 0x54e07a, 0x5aa8ff, 0xffe566, 0xc070ff];
const hexEq = (a, b) => (a >>> 0) === (b >>> 0);

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function fx(page) {
  return page.evaluate(() => {
    const hex = (c) => (c && typeof c.getHex === 'function') ? c.getHex() : null;
    const out = { fountain: null, bubblers: null };
    __showroom.W.scene.traverse((o) => {
      const u = o.material && o.material.uniforms;
      if (!u) return;
      if (u.uCol0 && u.uCol1 && !out.fountain) out.fountain = { c0: hex(u.uCol0.value), c1: hex(u.uCol1.value) };
      if (u.uCols && u.uCols.value && u.uCols.value.length === 5 && !out.bubblers) out.bubblers = u.uCols.value.map(hex);
    });
    return { badge: document.getElementById('badge')?.textContent, ...out, ui: __showroom.S.ui };
  });
}

async function poseWalk(page, x, z, yaw, pitch) {
  await page.evaluate(({ x, z, yaw, pitch }) => {
    const h = document.getElementById('help'); if (h) h.classList.add('hidden');
    Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
    __showroom.S.mode = 'walk'; __showroom.S.ui = 'free';
  }, { x, z, yaw, pitch });
  await page.waitForTimeout(1200);
}

async function run(name, vp, touch) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: touch ? 2 : 1, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  const resp = await page.goto(BASE + (touch ? '&touch=1' : '') + '&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => window.__showroom && __showroom.S && __showroom.S.ui === 'free', null, { timeout: 90000 });
  const a = await fx(page);
  await page.waitForTimeout(800);
  const b = await fx(page);

  await poseWalk(page, 3.45, -13.1, 0.28, -0.22);
  await page.screenshot({ path: `${outd}${name}_courtyard_pool.png`, timeout: 180000 });

  if (!touch) {
    await page.evaluate(() => {
      const h = document.getElementById('help'); if (h) h.classList.add('hidden');
      __showroom.S.ui = 'shot';
      const c = __showroom.camera;
      c.position.set(0, 2.05, 16.4);
      c.lookAt(0, 0.45, 9.4);
      c.fov = 58;
      c.updateProjectionMatrix();
    });
  } else {
    await page.evaluate(() => {
      const h = document.getElementById('help'); if (h) h.classList.add('hidden');
      __showroom.S.ui = 'shot';
      const c = __showroom.camera;
      c.position.set(8.2, 1.95, 15.1);
      c.lookAt(-2.2, 0.55, 9.5);
      c.fov = 72;
      c.updateProjectionMatrix();
    });
  }
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${outd}${name}_entrance_fountains.png`, timeout: 180000 });

  await ctx.close();
  const sameA = a.fountain && hexEq(a.fountain.c0, a.fountain.c1);
  const sameB = b.fountain && hexEq(b.fountain.c0, b.fountain.c1);
  const bubOk = Array.isArray(a.bubblers) && a.bubblers.length === 5
    && a.bubblers.every((c, i) => hexEq(c, PAL[i]));
  const badgeOk = String(a.badge).includes('0.4.5');
  return { name, status: resp?.status(), logs, badge: a.badge, a, b, sameA, sameB, bubOk, badgeOk };
}

const desktop = await run('desktop', { width: 1280, height: 720 }, false);
const phone = await run('phone', { width: 390, height: 844 }, true);
const pass = [desktop, phone].every((r) => r.status === 200 && !r.logs.length && r.sameA && r.sameB && r.bubOk && r.badgeOk);
console.log(JSON.stringify({ pass, desktop, phone }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
