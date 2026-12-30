// Solar wall photos: node tools/solar-photos-check.mjs [phone]
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd';
const out = process.env.SHOTS || 'screens/solar-photos';
fs.mkdirSync(out, { recursive: true });
const pass = [], fail = [];
const check = (n, c, e = '') => { (c ? pass : fail).push(n); console.log(c ? 'PASS' : 'FAIL', n, e); };
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' } : { viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=pt&nocards&nolanding');
await teleport(page, 'workshop', 1200);
const ev = (f, a) => page.evaluate(f, a);
const frames = () => ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// Find a clear spot in front of the picture; for the overview, stand farther back facing the whole wall.
async function pose(i, overview = false) {
  const result = await ev(([i, overview, phone]) => {
    const s = __showroom, o = s.W.scene.getObjectByName('solar-photo-' + (i + 1));
    if (!o) return null;
    const c = o.getWorldPosition(s.camera.position.clone());
    const all = [1, 2, 3, 4].map((n) => s.W.scene.getObjectByName('solar-photo-' + n).getWorldPosition(s.camera.position.clone()));
    if (overview) { c.set(0, 0, 0); all.forEach((p) => c.add(p)); c.multiplyScalar(1 / 4); }
    const set = (d) => {
      const x = c.x + d, z = c.z, yaw = Math.PI / 2;
      const pitch = Math.atan2(c.y - s.camera.position.y, d);
      s.S.mode = 'walk';
      Object.assign(s.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
    };
    return { candidates: overview ? (phone ? [7, 8, 9, 10, 6, 5, 4.5, 4, 3.5, 3, 2.5, 2] : [3.5, 3, 4, 2.5, 2]) : [1.5, 1.2, 1.8, 2.2, 2.6, 3, 0.9, 3.5, 4], x: c.x, y: c.y, z: c.z };
  }, [i, overview, phone]);
  if (!result) throw new Error('missing solar photo ' + (i + 1));
  let chosen = null;
  for (const d of result.candidates) {
    const p = await ev(async ({ result, i, d, overview }) => {
      const phone = innerWidth < 641;
      document.getElementById('greet')?.classList.add('hidden');
      const s = __showroom, x = result.x + d, z = result.z, yaw = Math.PI / 2;
      const pitch = Math.atan2(result.y - s.camera.position.y, d);
      s.S.mode = 'walk';
      Object.assign(s.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
      document.getElementById('help')?.classList.add('hidden');
      s.camera.updateMatrixWorld();
      const points = [1, 2, 3, 4].map((n) => {
        const o = s.W.scene.getObjectByName('solar-photo-' + n), v = o.getWorldPosition(s.camera.position.clone()).project(s.camera);
        const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
        const h = s.pickAt(x, y), el = document.elementFromPoint(x, y);
        return { x, y, ok: !!h && h.solarPhoto === n - 1 && el === document.getElementById('gl') };
      });
      return { points, ok: overview ? (phone ? points.every((p) => p.ok) : points.every((p) => p.ok)) : points[i].ok };
    }, { result, i, d, overview });
    if (p.ok) { chosen = p.points[i]; break; }
    if (overview) {
      const score = p.points.filter((q) => q.ok).length;
      if (!chosen || score > chosen.score) chosen = { ...p.points[i], score, d };
    }
  }
  if (!chosen) throw new Error('no clickable view of solar photo ' + (i + 1));
  if (overview && chosen.d) {
    await ev(({ result, chosen }) => {
      const s = __showroom, d = chosen.d, yaw = Math.PI / 2, pitch = Math.atan2(result.y - s.camera.position.y, d);
      Object.assign(s.walk, { x: result.x + d, z: result.z, yaw, yawT: yaw, pitch, pitchT: pitch });
    }, { result, chosen });
  }
  await frames();
  await page.waitForTimeout(250);
  return await ev((i) => {
    const s = __showroom, o = s.W.scene.getObjectByName('solar-photo-' + (i + 1));
    s.camera.updateMatrixWorld();
    const v = o.getWorldPosition(s.camera.position.clone()).project(s.camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  }, i);
}

const tap = async (x, y) => { if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
const press = async (sel) => { if (phone) await page.locator(sel).tap(); else await page.locator(sel).click(); };
const state = () => ev(() => {
  const s = __showroom, r = document.getElementById('photoView'), open = !!r && !r.classList.contains('hidden');
  const rect = (e) => { if (!e) return null; const a = e.getBoundingClientRect(); return { x: a.x, y: a.y, w: a.width, h: a.height }; };
  const im = r && r.querySelector('img');
  return { open, src: im ? im.getAttribute('src') || '' : '', nw: im ? im.naturalWidth : 0, nh: im ? im.naturalHeight : 0,
    card: rect(r && r.querySelector('.pvCard')), image: rect(im), title: document.getElementById('pvTitle')?.textContent,
    caption: document.getElementById('pvCaption')?.textContent, count: r?.querySelector('.pvCount')?.textContent,
    close: r?.querySelector('.pvClose')?.getAttribute('aria-label'),
    blur: r ? getComputedStyle(r).backdropFilter || getComputedStyle(r).webkitBackdropFilter : '',
    bg: r ? getComputedStyle(r).backgroundColor : '',
    ui: s.S.ui, camera: [...s.camera.position.toArray(), ...s.camera.quaternion.toArray()], vw: innerWidth, vh: innerHeight };
});
const same = (a, b) => a.ui === b.ui && a.camera.every((v, i) => Math.abs(v - b.camera[i]) < 0.002);
async function opened(i) {
  await page.waitForFunction((i) => {
    const r = document.getElementById('photoView'), im = r && r.querySelector('img');
    return r && !r.classList.contains('hidden') && im.complete && im.naturalWidth > 0 && (im.getAttribute('src') || '').endsWith('photo-' + (i + 1) + '.jpg');
  }, i, { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => {
    const r = document.getElementById('photoView');
    return r && !r.classList.contains('hidden') && getComputedStyle(r).opacity === '1' && r.getAnimations({ subtree: true }).every((a) => a.playState === 'finished' || a.playState === 'idle');
  }, null, { timeout: 15000, polling: 200 }).catch(() => console.log('animation did not finish'));
  await frames();
  return state();
}
async function closed() { await page.waitForTimeout(350); return state(); }
const shot = (name) => page.screenshot({ path: out + '/' + tag + '-' + name + '.jpg', type: 'jpeg', quality: 85, timeout: 120000 });

check('viewer is not created before opening', await ev(() => !document.getElementById('photoView')));
check('four solar pictures are tagged', await ev(() => [1, 2, 3, 4].every((n) => !!__showroom.W.scene.getObjectByName('solar-photo-' + n))));
await pose(0, true);
await page.waitForTimeout(1000);
await shot('wall');

for (let i = 0; i < 4; i++) {
  const p = await pose(i);
  const before = await state();
  await tap(p.x, p.y);
  const a = await opened(i);
  const n = 'photo ' + (i + 1);
  check(n + ' opens on the first ' + (phone ? 'tap' : 'click'), a.open && a.src.endsWith('photo-' + (i + 1) + '.jpg') && a.count === (i + 1) + ' / 4');
  check(n + ' uses the full-resolution file', a.nw === 1024 && a.nh === (i < 2 ? 768 : 576), a.nw + 'x' + a.nh);
  const large = phone
    ? Math.abs(a.card.w / a.vw - 0.9) < 0.015 && a.image.w > a.vw * 0.85 && a.card.h < a.vh * 0.9
    : a.card.h <= a.vh * 0.81 && a.card.h >= a.vh * 0.7 && a.card.w < a.vw * 0.92;
  const centred = Math.abs(a.card.x + a.card.w / 2 - a.vw / 2) < 3 && Math.abs(a.card.y + a.card.h / 2 - a.vh / 2) < 3;
  check(n + ' is large and centred, not full screen', large && centred, JSON.stringify({ card: a.card, image: a.image }));
  check(n + ' has Portuguese caption and close button', a.title === 'Estrutura solar soldada' && !!a.caption && a.close === 'Fechar' && /[a-z]/i.test(a.caption), a.caption);
  check(n + ' has a dimmed blurred backdrop', a.blur.includes('blur') && a.bg.startsWith('rgba'), a.bg + ' ' + a.blur);
  if (i === 0) {
    await shot('open');
    const top = await ev(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !!e.closest('#photoView .pvCard'); });
    check('opened photo is in the foreground', top);
  }

  await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW');
  await tap(a.image.x + a.image.w / 2, a.image.y + a.image.h / 2);
  await frames();
  const during = await state();
  check(n + ' keeps the camera still while open', during.open && same(before, during), JSON.stringify({ before: before.camera, after: during.camera }));

  const method = i % 3;
  if (method === 0) await press('#photoView .pvClose');
  else if (method === 1) await tap(8, a.vh / 2);
  else await page.keyboard.press('Escape');
  const after = await closed();
  check(n + ' closes with ' + ['×', 'outside tap', 'Escape'][method] + ' without moving', !after.open && same(before, after), JSON.stringify({ ui: after.ui, open: after.open }));
}

// navigation and language
{
  const p = await pose(0);
  await tap(p.x, p.y); await opened(0);
  const before = await state();
  await press('#photoView .pvNext');
  check('next arrow', (await opened(1)).count === '2 / 4');
  await press('#photoView .pvPrev');
  check('previous arrow', (await opened(0)).count === '1 / 4');
  await page.keyboard.press('ArrowLeft');
  check('keyboard wraps to the last photo', (await opened(3)).count === '4 / 4');

  const a = await state(), y = a.image.y + a.image.h / 2, x1 = a.image.x + a.image.w * 0.8, x2 = a.image.x + a.image.w * 0.2;
  if (phone) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] });
    for (let k = 1; k <= 5; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * k / 5, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(x1, y); await page.mouse.down(); await page.mouse.move(x2, y, { steps: 5 }); await page.mouse.up();
  }
  check('swipe goes to the next photo', (await opened(0)).count === '1 / 4');
  await ev(() => document.querySelector('#lang button[data-l="en"]').click());
  const en = await state();
  check('English caption', en.title === 'Welded solar frame' && en.caption === 'Welded frames on their concrete bases' && en.close === 'Close', en.caption);
  await ev(() => document.querySelector('#lang button[data-l="pt"]').click());
  const pt = await state();
  check('camera unchanged during navigation', same(before, pt));
  await page.keyboard.press('Escape');
  check('closed viewer is empty', !(await closed()).open);
  const x0 = (await state()).camera;
  await page.keyboard.down('KeyS');
  try {
    // Slow rendering caps movement per frame; hold the key until the visitor actually moves.
    await page.waitForFunction((x0) => Math.hypot(__showroom.camera.position.x - x0[0], __showroom.camera.position.z - x0[2]) > 0.1, x0, { timeout: 15000, polling: 200 }).catch(() => {});
  } finally { await page.keyboard.up('KeyS'); }
  await frames();
  const x1c = (await state()).camera;
  check('walking works again after closing', Math.hypot(x1c[0] - x0[0], x1c[2] - x0[2]) > 0.05, JSON.stringify({ x0, x1c }));
}

check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 5).join(' | '));
console.log('\n' + pass.length + ' passed, ' + fail.length + ' failed');
await b.close();
process.exit(fail.length ? 1 : 0);
