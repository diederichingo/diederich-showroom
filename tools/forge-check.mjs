// v0.8.2/v0.8.4 smithing forge: checks + screenshots. node tools/forge-check.mjs [phone]   (SHOTS dir, default screens/v084)
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const phone = process.argv[2] === 'phone', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v084';
fs.mkdirSync(dir, { recursive: true });
const fail = [], pass = [];
const check = (n, c, e = '') => { (c ? pass : fail).push(n); console.log(c ? 'PASS' : 'FAIL', n, e); };
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'workshop', 1200);
const shot = async (name) => { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.screenshot({ path: `${dir}/${name}-${tag}.png`, timeout: 60000, animations: 'disabled' }); };
const pose = async (x, z, yaw, pitch) => { await page.evaluate(([x, z, yaw, pitch]) => { Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]); await page.waitForTimeout(2500); };
const info = await page.evaluate(() => { const f = __showroom.W.forge, names = []; __showroom.W.scene.traverse((o) => { if (o.name && o.name.startsWith('forge-')) names.push(o.name); });
  return { names, caps: (f.caps || []).length, dur: f.dur, hasHood: names.includes('forge-hood'), coals: f.parts.coals.count, flames: f.parts.flames.count, oldPillar: false }; });
check('forge hearth parts built (hood, coals, flames, embers, story root)', ['forge-hood', 'forge-coals', 'forge-flames', 'forge-embers', 'forge-story'].every((n) => info.names.includes(n)), info.names.join(','));
check('7 captions with voice ids for the forge story', info.caps === 7);
// v0.8.4 Tom's phone flow: Workshop preset, then the FLOATING Start button -> forge story, camera starts at the fire
{
  await page.waitForFunction(() => { const bb = document.getElementById('btnStart'); return !bb.classList.contains('hidden'); }, null, { timeout: 8000 }).catch(() => {});
  const b0 = await page.evaluate(() => { const bb = document.getElementById('btnStart'); return { hidden: bb.classList.contains('hidden'), id: bb.dataset.id, x: __showroom.camera.position.x, z: __showroom.camera.position.z }; });
  check('Workshop preset: floating Start button = forge story', !b0.hidden && b0.id === 'forge', JSON.stringify(b0));
  await page.click('#btnStart');
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
  const st0 = await page.evaluate(() => { const s = __showroom; const P = s.W.forge.path(1.0); return { cur: s.SP.cur, lookX: +P.look.x.toFixed(2), lookY: +P.look.y.toFixed(2) }; });
  check('floating Start runs the forge story and the camera starts at the fire', st0.cur === 'forge' && st0.lookX > 19.5 && st0.lookY < 1.1, JSON.stringify(st0));
  const teeth = await page.evaluate(() => __showroom.W.forge.parts.spr.userData.teeth);
  check('sprocket has 16-24 teeth', teeth >= 16 && teeth <= 24, String(teeth));
  await page.evaluate(() => __showroom.endStory(true));
  await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 20000 });
  await page.waitForTimeout(600);
}
// walking: at the hearth the start button must offer the forge story
await pose(16.6, -17.5, -Math.PI / 2, -0.12);
await page.waitForFunction(() => __showroom.camera.position.x > 16.3, null, { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1200);
const btn = await page.evaluate(() => { const bb = document.getElementById('btnStart'); return { hidden: bb.classList.contains('hidden'), id: bb.dataset.id }; });
check('Start-the-process button at the hearth = forge story', !btn.hidden && btn.id === 'forge', JSON.stringify(btn));
await shot('forge-idle');
await pose(17.9, -14.6, -1.9, -0.2); await shot('forge-idle-side');
// the story
await page.evaluate(() => __showroom.startStory('forge'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
await page.evaluate(() => { __showroom.SP.paused = true; });
const tm = await page.evaluate(() => { const t = __showroom.W.forge.timing; return { t: t.t, len: t.len, dur: t.dur }; });
const P = 0.62, h0 = tm.t[4] + tm.len[4] * 0.12;
const at = (i, f) => +(tm.t[i] + tm.len[i] * f).toFixed(2);
const frames = [[at(0, 0.6), 'forge-1-hearth'], [at(1, 0.8), 'forge-2-fire'], [at(2, 0.85), 'forge-3-heating'], [at(3, 0.55), 'forge-4-carry'], [+(h0 + 2 * P + 0.33 * P).toFixed(2), 'forge-5-hammer-raised'], [+(h0 + 3 * P + 0.8 * P + 0.14).toFixed(2), 'forge-5-hammer-strike-sparks'], [+(h0 + 8 * P + 0.5 * P).toFixed(2), 'forge-5b-hammer-mid'], [at(5, 0.8), 'forge-6-sprocket'], [tm.dur - 2.2, 'forge-7-done']];
for (const [t, name] of frames) {
  await page.evaluate((t) => { __showroom.SP.T = t; }, t);
  await page.waitForFunction((t) => { const Q = __showroom.W.forge.path(t); return __showroom.camera.position.distanceTo(Q.pos) < 0.05; }, t, { timeout: 30000 }).catch(() => console.log('  (camera did not settle)'));
  await page.waitForTimeout(400); await shot(name);
  const st = await page.evaluate(() => { const p = __showroom.W.forge.parts; return { cap: document.getElementById('caption').textContent.slice(0, 48), bar: p.bar.visible, spr: p.spr.visible, ham: p.hammer.visible, em: +p.bar.material.emissive.r.toFixed(2) }; });
  console.log('  T=' + t, name, JSON.stringify(st));
}
const s6 = await page.evaluate(() => { const p = __showroom.W.forge.parts; return { bar: p.bar.visible, spr: p.spr.visible }; });
check('story ends with a sprocket (the bar is gone, the toothed disc exists)', s6.spr === true && s6.bar === false, JSON.stringify(s6));
{ // close-up: the sprocket fills a good part of the frame and has cooled to dark steel
  await page.evaluate((t) => { __showroom.SP.T = t; }, tm.dur - 2.0);
  await page.waitForTimeout(1500);
  const cu = await page.evaluate(() => { const s = __showroom, sp = s.W.forge.parts.spr, cam = s.camera; const bb = new s.camera.position.constructor(); sp.getWorldPosition(bb); const d = cam.position.distanceTo(bb); const ang = 2 * Math.atan(0.135 / d) * 180 / Math.PI; const Q = s.W.forge.path(s.SP.T); return { T: +s.SP.T.toFixed(2), dur: +s.W.forge.dur.toFixed(2), cam: [cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(2)), q: [Q.pos.x, Q.pos.y, Q.pos.z].map((v) => +v.toFixed(2)), sp: [bb.x, bb.y, bb.z].map((v) => +v.toFixed(2)), d: +d.toFixed(2), fracH: +(ang / cam.fov).toFixed(2), em: +sp.material.emissive.r.toFixed(2), col: +sp.material.color.r.toFixed(2) }; });
  check('final close-up: sprocket spans > 30% of the view height', cu.fracH > 0.3, JSON.stringify(cu));
  check('final sprocket has cooled to dark steel (no glow)', cu.em < 0.05 && cu.col < 0.45, JSON.stringify(cu));
  await shot('forge-8-sprocket-closeup');
}
await page.evaluate(() => { const s = __showroom; s.SP.T = s.W.forge.dur - 0.01; });
await page.waitForTimeout(800);
await page.evaluate(() => { __showroom.SP.paused = false; });
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(800);
const after = await page.evaluate(() => ({ ui: __showroom.S.ui, root: __showroom.W.forge.root.visible }));
check('story ends back in free mode with the story props hidden', after.ui === 'free' && after.root === false, JSON.stringify(after));
check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
console.log(`\n${pass.length} passed, ${fail.length} failed`);
await b.close();
if (fail.length) process.exit(1);
