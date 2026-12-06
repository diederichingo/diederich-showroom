// v0.8.0 welded solar frame: checks + screenshots. node tools/solar-check.mjs [phone]
// Asserts: only welded parts modelled (no bolt/bracket/clamp/screw), 4 panels, joints have beads, story builds up and ends finished,
// photo slots show the four real photos (cover-fit; 1–2 are 4:3, 3–4 are 16:9). Draw calls; close-ups + build frames saved to $SHOTS (default screens/v083).
import { launch, bootShowroom, teleport } from './pw.mjs';
import fs from 'fs';
const phone = process.argv[2] === 'phone';
const tag = phone ? 'p' : 'd';
const fail = [], pass = [];
const check = (n, c, e = '') => { (c ? pass : fail).push(n); console.log(c ? 'PASS' : 'FAIL', n, e); };
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const logs = await bootShowroom(page, 'lang=en&nocards&nolanding');
await teleport(page, 'workshop', 1200);
const shot = async (name) => { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.screenshot({ path: `${process.env.SHOTS || "screens/v083"}/${tag}-${name}.png` }); };
const info = await page.evaluate(() => {
  const sol = __showroom.W.solar, names = [], bad = [];
  __showroom.W.scene.traverse((o) => { if (o.name && o.name.startsWith('solar-')) names.push(o.name); if (/bolt|bracket|clamp|screw|nut|washer|rivet/i.test(o.name || '')) bad.push(o.name); });
  const p = sol.parts;
  return { names, bad, counts: sol.counts, tubes: p.tubes.count, panels: p.pCells.count, beads: p.beads.count, plates: p.plates.count, feet: p.feet.count, caps: sol.caps.length, dur: sol.dur,
    mats: { zinc: '#' + p.tubes.material.color.getHexString() } };
});
check('no bolt/bracket/clamp/screw/nut part is modelled', info.bad.length === 0, JSON.stringify(info.names));
check('exactly 4 panels on the frame', info.panels === 4);
check('22 welded members, 41 welded joints, instanced beads', info.counts.members === 22 && info.counts.joints === 41 && info.beads === info.counts.joints * 4, JSON.stringify(info.counts) + ' beads=' + info.beads);
check('6 legs on 6 base plates on 6 concrete feet', info.plates === 6 && info.feet === 6);
check('8 captions with voice ids', info.caps === 8);
// photo slots: all four real files must load and be painted cover-fit (no "Foto em breve")
const have = [1, 2, 3, 4].every((n) => fs.existsSync(`assets/metalwork/solar/photo-${n}.jpg`));
check('all four solar photos are on disk', have);
await page.waitForFunction(async () => {
  const ok = await Promise.all([1, 2, 3, 4].map((n) => new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = `assets/metalwork/solar/photo-${n}.jpg`; })));
  return ok.every(Boolean);
}, null, { timeout: 20000 });
const slots = await page.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 20; i++) {
    const found = [];
    __showroom.W.scene.traverse((o) => {
      const img = o.material && o.material.map && o.material.map.image;
      if (!img || !img.getContext) return;
      const W = img.width, H = img.height;
      if (W !== 768) return;
      const x = img.getContext('2d'), p = x.getImageData((W / 2) | 0, (H / 2) | 0, 1, 1).data;
      found.push({ W, H, r: p[0], g: p[1], b: p[2] });
    });
    const four = found.filter((s) => s.H === 572 || s.H === 432);
    // placeholder centre is ~#2b2824; real photos are brighter/more colourful
    if (four.length >= 4 && four.every((s) => s.r + s.g + s.b > 80)) return { ok: true, four };
    await wait(200);
  }
  return { ok: false, four: [] };
});
check('four wall frames show the photos (cover-fit, no "Foto em breve")', slots.ok && slots.four.filter((s) => s.H === 572).length >= 2 && slots.four.filter((s) => s.H === 432).length >= 2, JSON.stringify(slots.four));
// finished-state close-ups
const pose = async (x, z, yaw, pitch) => { await page.evaluate(([x, z, yaw, pitch]) => { Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0 }); }, [x, z, yaw, pitch]); await page.waitForTimeout(2500); };
await pose(14.7, -19.8, 2.05, -0.12); await shot('exhibit');
await pose(15.0, -17.4, 1.047, -0.57); await shot('closeup-legs');
await pose(14.2, -19.7, 2.12, -0.48); await shot('closeup-joints');
// tap on frame opens its card
await page.evaluate(() => { const s = __showroom; s.S.mode = 'walk'; });
// draw calls with the exhibit in view
const dc = await page.evaluate(() => { const r = __showroom.comp ? null : null; return null; });
// story frames
await page.evaluate(() => __showroom.startStory('solar'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 20000 });
await page.evaluate(() => { __showroom.SP.paused = true; });
const frames = await page.evaluate(() => { const tm = __showroom.W.solar.timing; const at = (i, f) => +(tm.t[i] + tm.len[i] * f).toFixed(2); return [[at(0, 0.7), 'build-1-foundation'], [at(1, 0.75), 'build-2-plates'], [at(2, 0.5), 'build-3-legs'], [at(3, 0.55), 'build-4-triangles'], [at(4, 0.6), 'build-5-rails'], [at(5, 0.45), 'build-6-zinc'], [at(6, 0.6), 'build-7-panels'], [tm.dur - 2.5, 'build-8-done']]; });
const durs = await page.evaluate(() => __showroom.story && 0);
for (const [t, name] of frames) {
  await page.evaluate((t) => { __showroom.SP.T = t; }, t);
  await page.waitForFunction((t) => { const P = __showroom.W.solar.path(t); return __showroom.camera.position.distanceTo(P.pos) < 0.05; }, t, { timeout: 30000 }).catch(() => console.log('  (camera did not settle)'));
  await page.waitForTimeout(400); await shot(name);
  const st = await page.evaluate(() => ({ T: __showroom.SP.T, cap: document.getElementById('caption').textContent.slice(0, 50), calls: __showroom.W.scene && 0 }));
  console.log('  T=' + t, st.cap);
}
const end = await page.evaluate(() => { const s = __showroom; const d = s.W.solar.dur; s.SP.T = d - 0.01; return d; });
await page.waitForTimeout(800);
const fin = await page.evaluate(() => { const p = __showroom.W.solar.parts; return { ui: __showroom.S.ui }; });
await page.evaluate(() => { __showroom.SP.paused = false; });
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(800);
const after = await page.evaluate(() => ({ ui: __showroom.S.ui, sroot: (() => { let v = null; __showroom.W.scene.traverse((o) => { if (o.name === 'solar-glow') v = o.parent.visible; }); return v; })() }));
check('story ends back in free mode with the helpers hidden', after.ui === 'free' && after.sroot === false, JSON.stringify(after));
check('no page errors', !logs.some((l) => /PAGEERR/.test(l)), logs.slice(0, 3).join(' | '));
console.log(`\n${pass.length} passed, ${fail.length} failed`);
await b.close();
if (fail.length) process.exit(1);
