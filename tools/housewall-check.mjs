// v0.9.2: house design wall. The big screen shows the real Roundhouse project (own scene + render target) with a
// looping sun; the four thumbnails are rendered from it; the "show an example" demo stays INSIDE the screen (no dome or
// ground plane leaking into the showroom at the camera-path step), and the screen goes back to its loop afterwards.
// node tools/housewall-check.mjs [phone]
import fs from 'fs';
import { launch } from './pw.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const phone = process.argv.includes('phone'); const SH = process.env.SHOTS || 'screens/v092/tests'; fs.mkdirSync(SH, { recursive: true });
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + (phone ? '[phone] ' : '[desktop] ') + n, d); };
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(BASE + 'index.html?nocards&_=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 }); await page.waitForFunction(() => window.__showroom && (!__showroom.warm || __showroom.warm().done), null, { timeout: 240000, polling: 500 }).catch(() => {});   // v0.9.10: wait for the start-up warm-up
await page.waitForSelector('#landing button[data-l="en"]', { timeout: 90000 }); await page.click('#landing button[data-l="en"]');
await page.waitForFunction(() => window.__showroom && __showroom.S.ui === 'free' && document.getElementById('journeyPick').classList.contains('show'), null, { timeout: 90000 });
await page.click('#jFree'); await page.waitForTimeout(600);
await page.evaluate(() => { __showroom.setMuted(true); __showroom.teleportPose({ x: -13.0, z: -22.5, yaw: -Math.PI / 2, pitch: 0.05 }, 'design'); }); await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 90000 });   // v0.9.10: glide
await page.waitForTimeout(3500);
const i0 = await page.evaluate(() => __showroom.animScreen());
check('wall screen renders its own scene into a render target', i0 && i0.frames > 0 && !i0.story, JSON.stringify(i0));
check('render target is small on phone, larger on desktop', phone ? i0.size[0] <= 512 && i0.every >= 0.1 : i0.size[0] <= 1024, JSON.stringify(i0.size));
check('the four thumbnails were rendered from the same scene', i0.thumbs === true);
const geo = await page.evaluate(() => { __showroom.W.anim.screen.setTime(0.3); const s = __showroom.W.anim.screen.scene;   // v0.9.10: the shadow only exists by day; the idle loop's time of day depends on how long the page has run, so pin it to day first
     let house = 0, shadow = 0; s.traverse((o) => { if (o.isMesh && o.visible && o.geometry && o.geometry.attributes.position) { if (o.matrixAutoUpdate === false) shadow++; else house++; } }); return { house, shadow }; });
check('screen scene holds the roundhouse model and its planar shadow', geo.house >= 6 && geo.shadow === 1, JSON.stringify(geo));
// sun cycle: day has a shadow, night has warm windows and no shadow
const cyc = await page.evaluate(() => { const s = __showroom.W.anim.screen; const d = s.setTime(0.3), n = s.setTime(0.78); return { d, n }; });
check('sun loop: daylight with shadow at midday, night with warm windows', cyc.d.day > 0.8 && cyc.n.night > 0.8 && cyc.n.lit > 0.8 && cyc.d.lit < 0.1, JSON.stringify(cyc));
await page.screenshot({ path: `${SH}/housewall-${phone ? 'p' : 'd'}.png` });
// the demo: nothing may be added to (or shown in) the showroom scene
const leak = () => page.evaluate(() => { const W = __showroom.W; let big = []; const cam = __showroom.camera.position;
  W.scene.traverse((o) => { if (!o.isMesh || !o.visible) return; let v = true; for (let p = o.parent; p; p = p.parent) if (p.visible === false) { v = false; break; } if (!v) return;
    const g = o.geometry, t = g && g.type; const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if ((t === 'SphereGeometry' && g.parameters.radius >= 0.8) || (m && m.side === 1 && t !== 'PlaneGeometry') || (t === 'CircleGeometry' && g.parameters.radius >= 1 && o.getWorldPosition(new o.position.constructor()).distanceTo(cam) < 10)) big.push(t + ':' + (g.parameters && g.parameters.radius)); });
  return { kids: W.scene.children.length, big }; });
const k0 = await leak();
await page.evaluate(() => __showroom.startStory('animation')); await page.waitForTimeout(1200);
for (const T of [3, 7, 13, 19]) {
  await page.evaluate((T) => { __showroom.SP.T = T; }, T); await page.waitForTimeout(1500);
  const k = await leak(), s = await page.evaluate(() => __showroom.animScreen());
  check(`demo T=${T}s: plays inside the screen (story drives it)`, s.story === true && s.frames > i0.frames, JSON.stringify(s));
  check(`demo T=${T}s: no dome / sky / ground plane in the showroom`, k.big.length === k0.big.length && k.kids === k0.kids, JSON.stringify({ k0, k }));
  if (T === 7) await page.screenshot({ path: `${SH}/housewall-camerapath-${phone ? 'p' : 'd'}.png` });
}
await page.evaluate(() => __showroom.endStory()); await page.waitForTimeout(1500);
const e = await page.evaluate(() => ({ ui: __showroom.S.ui, scr: __showroom.animScreen() }));
check('after the demo the screen is back on its own loop', e.scr.story === false, JSON.stringify(e));
check('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
