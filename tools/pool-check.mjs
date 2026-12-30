// v0.9.14: digger work story builds a natural pool. Runs the story to the end on phone (and desktop with DESK=1) and checks:
// the pit grows while digging, a spoil heap builds beside it, the deep zone + shallow shelf are shaped, stones + liner, water fills,
// garden plants grow, the trailer comes back and collects the digger, and the finished pool + garden stay in view until the story ends.
// node tools/pool-check.mjs [phone]    (BASE=url, SHOTS=dir)
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const phone = process.argv[2] !== 'desktop', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v0914/pool-check';
fs.mkdirSync(dir, { recursive: true });
const b = await launch();
const ctx = await b.newContext(phone ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
await ctx.addInitScript(() => { const st = { calls: 0 }; window.__perf = st; const wrap = (P) => { for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[fn]; if (o) P[fn] = function (...a) { st.calls++; return o.apply(this, a); }; } }; if (window.WebGL2RenderingContext) wrap(WebGL2RenderingContext.prototype); });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
let pass = 0, fail = 0; const check = (n, ok, d = '') => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' ' + d : '')); };
await bootShowroom(page, 'nocards&lang=en');
await page.evaluate(() => { __showroom.setMuted && __showroom.setMuted(true); __showroom.teleportTo('work'); });
await page.waitForFunction(() => __showroom.S.ui === 'free' && __showroom.S.preset === 'work', null, { timeout: 120000 }); await page.waitForTimeout(1500);
const calls = (ms = 1200) => page.evaluate((ms) => new Promise((ok) => { const p = window.__perf; let f = 0; const c0 = p.calls, s = performance.now(); const step = () => { f++; if (performance.now() - s < ms) requestAnimationFrame(step); else ok(Math.round((p.calls - c0) / f)); }; requestAnimationFrame(step); }), ms);
const yardCalls = await calls();
const state = () => page.evaluate(() => {
  const sc = __showroom.W.scene, g = (n) => sc.getObjectByName(n);
  const root = g('poolStory'), terr = g('poolTerrain'), water = g('poolWater'), dg = g('poolDigger'), tr = g('poolTrailer');
  const vis = (o) => { if (!o) return false; for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  let pitMin = 0, heapMax = 0, shelf = 0;
  if (terr) { const p = terr.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); pitMin = Math.min(pitMin, y); if (x > 44.2 && x < 46.9 && z > -37.6 && z < -33.0) heapMax = Math.max(heapMax, y); } }
  const wp = (o) => o ? o.getWorldPosition(o.position.clone()).toArray().map((v) => +v.toFixed(2)) : null;
  return { ui: __showroom.S.ui, T: +__showroom.SP.T.toFixed(2), root: vis(root), pitMin: +pitMin.toFixed(3), heapMax: +heapMax.toFixed(3), water: vis(water), waterY: water ? +water.position.y.toFixed(3) : null,
    stones: vis(g('poolStones')), shrubs: vis(g('poolShrubs')), trees: vis(g('poolTrees')), digger: vis(dg), diggerP: wp(dg), trailer: vis(tr), trailerP: wp(tr), cap: (document.getElementById('caption') || {}).textContent };
});
const at = async (T) => { await page.evaluate((T) => { __showroom.SP.T = T; __showroom.SP.paused = true; }, T); await page.waitForTimeout(1100); const s = await state(); s.calls = await calls(900); await page.screenshot({ path: `${dir}/${tag}-T${T}.png` }); console.log('  ', JSON.stringify(s)); return s; };
await page.evaluate(() => __showroom.startStory('work'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 30000 });
const s4 = await at(4), s15 = await at(15), s21 = await at(21), s27 = await at(27), s31 = await at(31), s33 = await at(32.8), s36 = await at(36), s40 = await at(40.4), s43 = await at(43.6);
check('story terrain visible while the story plays', s4.root && s21.root);
check('digging: pit grows (T15 deeper than start, T21 deeper than T15)', s15.pitMin < s4.pitMin - 0.15 && s21.pitMin < s15.pitMin - 0.15, `${s4.pitMin} -> ${s15.pitMin} -> ${s21.pitMin}`);
check('digging: pit reaches a real depth (>= 0.8 m)', s21.pitMin <= -0.8, String(s21.pitMin));
check('digging: spoil heap builds beside the pool', s21.heapMax > s4.heapMax + 0.4, `${s4.heapMax} -> ${s21.heapMax}`);
check('shaping: deep zone kept', s27.pitMin <= -0.9, String(s27.pitMin));
check('lining: stone edge in place before the water', s31.stones && !s36.stones === false, `stones31 ${s31.stones}`);
check('filling: water rises from the bottom', s33.water && s36.water && s36.waterY > s33.waterY + 0.3, `${s33.waterY} -> ${s36.waterY}`);
check('planting: shrubs and trees grown by the end', s43.shrubs && s43.trees, `shrubs ${s43.shrubs} trees ${s43.trees}`);
check('finished pool: water at the top', s43.water && s43.waterY > -0.2, String(s43.waterY));
check('departure: trailer back to collect the digger', s40.trailer && s40.digger && Math.abs(s40.diggerP[0] - s40.trailerP[0]) < 2.2, `digger ${s40.diggerP} trailer ${s40.trailerP}`);
check('departure: digger and trailer gone, pool + garden still in view', !s43.digger && !s43.trailer && s43.root && s43.water && s43.shrubs, `digger ${s43.digger} trailer ${s43.trailer}`);
const budget = phone ? 333 : 737;
const mx = Math.max(...[s4, s15, s21, s27, s31, s33, s36, s40, s43].map((s) => s.calls));
check(`draw calls within budget during the story (max ${mx} <= ${budget})`, mx <= budget, `yard before ${yardCalls}`);
// let the story run to its end
await page.evaluate(() => { __showroom.SP.paused = false; });
await page.waitForFunction(() => __showroom.S.ui !== 'story', null, { timeout: 60000 });
await page.waitForTimeout(2500);
const end = await state(); end.calls = await calls();
await page.screenshot({ path: `${dir}/${tag}-after.png` });
check('story ends by itself and returns to the yard', end.ui === 'free' && !end.root, JSON.stringify({ ui: end.ui, root: end.root }));
check(`draw calls within budget after the story (${end.calls} <= ${budget})`, end.calls <= budget);
check('no page errors', errs.length === 0, errs.join(' | '));
console.log(`pool-check ${tag}: ${pass} pass, ${fail} fail`);
await b.close();
process.exit(fail ? 1 : 0);
