// Phone-size tests for v0.4.1: joystick hold, look-drag hold, basket accumulation.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/var/tmp/sand-playwright-runtime/e475354b50b85e1ccaaee58fec3d0e33/node_modules/');
const { chromium } = require('playwright-core');
const dir = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1255/';
const exe = fs.readdirSync(dir).map(d => `${dir}${d}/chrome-headless-shell`).find(p => fs.existsSync(p));
const BASE = process.env.URL || 'http://127.0.0.1:8765/index.html?help=1&lang=pt&touch=1&quality=fast';
const outd = '/workspace/diederich-showroom/screens/v041/';
fs.mkdirSync(outd, { recursive: true });

const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => logs.push('PAGEERR ' + e.message));

const resp = await page.goto(BASE, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForFunction(() => window.__showroom, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const badge0 = await page.evaluate(() => document.getElementById('badge')?.textContent);

await page.evaluate(() => { __showroom.goPreset('nursery'); });
await page.waitForFunction(() => __showroom.S.ui === 'free' && __showroom.S.mode === 'walk', null, { timeout: 90000 });
await page.waitForTimeout(800);

// --- joystick: touch, slide forward-right, HOLD still for 2s, camera must keep moving/turning ---
const joyBox = await page.locator('#joy').boundingBox();
if (!joyBox) throw new Error('joystick not visible');
const jx = joyBox.x + joyBox.width * 0.78, jy = joyBox.y + joyBox.height * 0.22;
const held = await page.evaluate(({ x, y }) => {
  const el = document.getElementById('joy');
  const r = el.getBoundingClientRect();
  const ev = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 11, pointerType: 'touch',
    clientX: cx, clientY: cy, isPrimary: true, buttons: 1
  }));
  ev('pointerdown', r.left + r.width / 2, r.top + r.height / 2);
  ev('pointermove', x, y);
  return __showroom.joyState();
}, { x: jx, y: jy });
const j0 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, yaw: __showroom.walk.yaw, joy: __showroom.joyState() }));
await page.waitForTimeout(2500);
const j1 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, yaw: __showroom.walk.yaw, joy: __showroom.joyState() }));
await page.waitForTimeout(2500);
const j2 = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z, yaw: __showroom.walk.yaw, joy: __showroom.joyState() }));
await page.evaluate(() => { const el = document.getElementById('joy'); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 11, pointerType: 'touch', isPrimary: true, buttons: 0 })); });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const joyMove1 = dist(j0, j1), joyMove2 = dist(j1, j2), joyYaw1 = Math.abs(j1.yaw - j0.yaw), joyYaw2 = Math.abs(j2.yaw - j1.yaw);
const joyOk = !!held && !!j1.joy && !!j2.joy && joyMove2 > 0.08 && joyYaw2 > 0.03 && joyMove2 >= joyMove1 * 0.5;

await page.screenshot({ path: outd + 'phone_joy_hold.png', timeout: 180000 });

// --- look-drag: slide left on the screen (away from joystick) and HOLD, yaw keeps changing ---
await page.waitForTimeout(400);
const lx0 = 280, ly0 = 420, lx1 = 90, ly1 = 420;
const lookHeld = await page.evaluate(({ x0, y0, x1, y1 }) => {
  const el = document.getElementById('gl');
  const ev = (type, cx, cy) => el.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 21, pointerType: 'touch',
    clientX: cx, clientY: cy, isPrimary: true, buttons: 1
  }));
  ev('pointerdown', x0, y0);
  ev('pointermove', x1, y1);
  return true;
}, { x0: lx0, y0: ly0, x1: lx1, y1: ly1 });
const l0 = await page.evaluate(() => __showroom.walk.yaw);
await page.waitForTimeout(2500);
const l1 = await page.evaluate(() => __showroom.walk.yaw);
await page.waitForTimeout(2500);
const l2 = await page.evaluate(() => __showroom.walk.yaw);
await page.evaluate(() => { const el = document.getElementById('gl'); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 21, pointerType: 'touch', isPrimary: true, buttons: 0 })); });
const lookYaw1 = Math.abs(l1 - l0), lookYaw2 = Math.abs(l2 - l1);
const lookOk = lookYaw2 > 0.04 && lookYaw2 >= lookYaw1 * 0.4;

await page.screenshot({ path: outd + 'phone_look_hold.png', timeout: 180000 });

// --- basket: add 3 different plants, count === 3; add first again, qty 2, total 4 ---
const basket = await page.evaluate(() => {
  __showroom.clearBasket();
  __showroom.addToBasket('plant_olive');
  __showroom.addToBasket('plant_fig');
  __showroom.addToBasket('plant_lavender');
  const after3 = { count: __showroom.bCount(), items: { ...__showroom.basket() }, badge: document.getElementById('basketN').textContent, hidden: document.getElementById('basketN').classList.contains('hidden') };
  __showroom.addToBasket('plant_olive');
  return { after3, after4: { count: __showroom.bCount(), items: { ...__showroom.basket() }, badge: document.getElementById('basketN').textContent } };
});
const basketOk = basket.after3.count === 3 && basket.after3.badge === '3' && !basket.after3.hidden
  && basket.after4.count === 4 && basket.after4.items.plant_olive === 2;

const viaCard = await page.evaluate(async () => {
  __showroom.clearBasket();
  for (const id of ['plant_olive', 'plant_fig', 'plant_rosemary']) {
    __showroom.zoomTo(id, 0);
    await new Promise((r) => setTimeout(r, 200));
    document.getElementById('cardBasket').click();
  }
  return { count: __showroom.bCount(), badge: document.getElementById('basketN').textContent, items: { ...__showroom.basket() } };
});
await page.waitForTimeout(400);
await page.screenshot({ path: outd + 'phone_basket.png', timeout: 180000 });

const report = {
  status: resp?.status(), badge: badge0, logs,
  joy: { held, j0, j1, j2, joyMove1, joyMove2, joyYaw1, joyYaw2, ok: joyOk },
  look: { l0, l1, l2, lookYaw1, lookYaw2, ok: lookOk, lookHeld },
  basket, viaCard, basketOk, viaCardOk: viaCard.count === 3 && viaCard.badge === '3',
};
const pass = !logs.length && joyOk && lookOk && report.basketOk && report.viaCardOk && String(badge0).includes('0.4.1');
console.log(JSON.stringify({ pass, ...report }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);
