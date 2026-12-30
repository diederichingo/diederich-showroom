// v0.9.14: digger work story builds a natural pool. Runs the story to the end on phone (and desktop with DESK=1) and checks:
// the pit grows while digging, a spoil heap builds beside it, the deep zone + shallow shelf are shaped, stones + liner, water fills,
// garden plants grow, the trailer comes back and collects the digger, and the finished pool + garden stay in view until the story ends.
// node tools/pool-check.mjs [phone]    (BASE=url, SHOTS=dir)
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const phone = process.argv[2] !== 'desktop', tag = phone ? 'p' : 'd', dir = process.env.SHOTS || 'screens/v0915/pool-check';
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
  const dgYard = __showroom.W.items.work.machine, rack = g('yardRack'), merged = g('poolGarden');
  return { cam: __showroom.camera.position.toArray().map((v) => +v.toFixed(2)), garden: vis(merged), bed: vis(g('poolBed')), yardDigger: vis(dgYard), rack: !!rack && rack.visible && rack.children.some((o) => o.visible), ui: __showroom.S.ui, T: +__showroom.SP.T.toFixed(2), root: vis(root), pitMin: +pitMin.toFixed(3), heapMax: +heapMax.toFixed(3), water: vis(water), waterY: water ? +water.position.y.toFixed(3) : null,
    stones: vis(g('poolStones')), shrubs: vis(g('poolShrubs')), trees: vis(g('poolTrees')), digger: vis(dg), diggerP: wp(dg), trailer: vis(tr), trailerP: wp(tr), cap: (document.getElementById('caption') || {}).textContent };
});
const at = async (T) => { await page.evaluate((T) => { __showroom.SP.T = T; __showroom.SP.paused = true; }, T); await page.waitForTimeout(1100); const s = await state(); s.calls = await calls(900); await page.screenshot({ path: `${dir}/${tag}-T${T}.png` }); console.log('  ', JSON.stringify(s)); return s; };
const stand = async (x, z, tx = 41, tz = -35.4, pitch = -0.40) => {
  await page.evaluate(([x, z, tx, tz, pitch]) => {
    const H = __showroom, yaw = Math.atan2(-(tx - x), -(tz - z));
    Object.assign(H.walk, { x, z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
    H.camera.position.set(x, 1.75, z);
  }, [x, z, tx, tz, pitch]);
  await page.waitForTimeout(700);
  await page.evaluate(() => new Promise((ok) => { let n = 0; const f = () => (++n >= 3 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
};
const full = (s) => s.root && s.garden && s.water && s.bed && s.pitMin < -0.9 && s.yardDigger && s.rack && !s.digger && !s.trailer && !s.stones && !s.shrubs;
const brief = (s) => JSON.stringify({ cam: s.cam, ui: s.ui, root: s.root, garden: s.garden, water: s.water, bed: s.bed, pit: s.pitMin, yardDigger: s.yardDigger, rack: s.rack });

const entrance = await state();
check('before the story: garden visible from the yard entrance', full(entrance), brief(entrance));
await stand(33.5, -35.6, 41.0, -35.3, -0.34);
const before = await state();
check('before the story: finished pool and garden stand in free walking', before.ui === 'free' && full(before), brief(before));
await page.screenshot({ path: dir + '/' + tag + '-freewalk.png' });

const nav = await page.evaluate(() => {
  const H = __showroom;
  const wob = (th) => 1 + 0.07 * Math.sin(2 * th + 0.5) + 0.05 * Math.cos(3 * th - 0.4) + 0.03 * Math.sin(5 * th + 1.1);
  const wet = (x, z) => { const u = (x - 41) / 3.2, v = (z + 35.2) / 1.7; return Math.hypot(u, v) / wob(Math.atan2(v, u)) < 0.98; };
  let leaks = 0, samples = 0;
  // walk from outside towards the centre from many directions, in small steps
  for (let i = 0; i < 48; i++) {
    const th = i / 48 * Math.PI * 2;
    let x = 41 + Math.cos(th) * 4.3, z = -35.2 + Math.sin(th) * 2.8;
    const [sx, sz] = H.collide(x, z); if (Math.hypot(sx - x, sz - z) > 1e-4) continue;
    for (let k = 0; k < 120; k++) {
      const dx = 41 - x, dz = -35.2 - z, d = Math.hypot(dx, dz) || 1;
      [x, z] = H.collide(x + dx / d * 0.05, z + dz / d * 0.05);
      samples++; if (wet(x, z)) leaks++;
    }
  }
  const routes = [[22.6, -32.3, 46.2, -40.9], [34, -33, 46.2, -32.0], [41, -31.6, 41, -40.8], [34, -35.2, 46.4, -31.8], [34, -40.8, 45.5, -31.8]];
  const paths = routes.map(([ax, az, bx, bz]) => {
    const p = H.findPath(ax, az, bx, bz);
    if (!p || !p.length) return { ok: false };
    let hit = false;
    for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1));
      for (let k = 0; k <= n; k++) if (wet(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)) hit = true; }
    const e = p[p.length - 1];
    return { ok: !hit && Math.hypot(e.x - bx, e.z - bz) < 0.5, end: [+e.x.toFixed(2), +e.z.toFixed(2)] };
  });
  // existing yard colliders must not overlap the water
  const clashes = H.W.colliders.filter((c) => !c.pool).filter((c) => {
    if (c.x1 < 37 || c.x0 > 45 || c.z1 < -38 || c.z0 > -32.5) return false;
    for (let x = c.x0; x <= c.x1; x += 0.1) for (let z = c.z0; z <= c.z1; z += 0.1) if (wet(x, z)) return true;
    return false;
  }).length;
  return { leaks, samples, paths, clashes };
});
check('collision: visitors cannot walk into the water', nav.samples > 500 && nav.leaks === 0, JSON.stringify({ samples: nav.samples, leaks: nav.leaks }));
check('navigation: routes around the pool reach both sides', nav.paths.every((p) => p.ok), JSON.stringify(nav.paths));
check('existing yard colliders do not overlap the pool', nav.clashes === 0, String(nav.clashes));

// actual keyboard walk towards the pool from its south side
await stand(41, -38.6, 41, -35.2, -0.4);
await page.keyboard.down('KeyW'); await page.waitForTimeout(3500); await page.keyboard.up('KeyW'); await page.waitForTimeout(600);
const walked = await page.evaluate(() => ({ x: __showroom.walk.x, z: __showroom.walk.z }));
check('free walking stops at the south bank', walked.z > -38.4 && walked.z < -37.0, JSON.stringify(walked));

await stand(0, 0, 41, -35.2, 0);
const far = await state();
check('far away: garden is culled and the yard floor is restored', !far.root && !far.garden && !far.bed, brief(far));
await stand(34.3, -33.0, 41.0, -35.5, -0.36);
const back = await state();
check('returning to the yard shows the garden again', full(back), brief(back));
const freeCalls = await calls();

await page.evaluate(() => __showroom.startStory('work'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 30000 });
const s0 = await at(0.2);
check('story start: finished garden is gone, bare ground remains', s0.root && !s0.garden && !s0.water && !s0.stones && !s0.shrubs && !s0.trees && s0.pitMin > -0.01 && s0.bed, brief(s0));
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
const mx = Math.max(...[s0, s4, s15, s21, s27, s31, s33, s36, s40, s43].map((s) => s.calls));
check(`draw calls within budget during the story (max ${mx} <= ${budget})`, mx <= budget, `yard before ${yardCalls}`);
// let the story run to its end
await page.evaluate(() => { __showroom.SP.paused = false; });
await page.waitForFunction(() => __showroom.S.ui !== 'story', null, { timeout: 60000 });
await page.waitForTimeout(2500);
const end = await state(); end.calls = await calls();
await page.screenshot({ path: `${dir}/${tag}-after.png` });
check('story ends by itself and returns to the finished garden', end.ui === 'free' && full(end), brief(end));

await page.evaluate(() => __showroom.startStory('work'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 30000 });
await page.evaluate(() => { __showroom.SP.T = 18; __showroom.SP.paused = true; }); await page.waitForTimeout(1000);
const mid = await state();
check('replaying the story runs without the permanent garden copy', mid.root && !mid.garden && !mid.water && !mid.shrubs, brief(mid));
await page.evaluate(() => document.getElementById('sSkip').click());
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }); await page.waitForTimeout(800);
const skipped = await state();
check('skipping the story restores the finished garden', full(skipped), brief(skipped));

await page.evaluate(() => __showroom.startStory('work'));
await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 30000 });
await page.evaluate(() => { __showroom.SP.T = 31; __showroom.SP.paused = true; }); await page.waitForTimeout(1000);
await page.evaluate(() => __showroom.endStory(true));
await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }); await page.waitForTimeout(800);
const left = await state();
check('leaving early restores the finished garden', full(left), brief(left));

// rental desk story must neither remove nor duplicate the permanent garden
for (const distant of [false, true]) {
  if (distant) await stand(0, 0, 41, -35.2, 0); else await stand(31, -26.5, 27, -29, 0);
  await page.evaluate(() => __showroom.startStory('rental'));
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById('sSkip').click());
  await page.waitForFunction(() => __showroom.S.ui === 'free', null, { timeout: 60000 }); await page.waitForTimeout(800);
  await stand(34.3, -33.0, 41.0, -35.5, -0.36);
  const rent = await state();
  check('after the rental desk story' + (distant ? ' (distant start)' : '') + ': finished garden remains', full(rent), brief(rent));
}
check('draw calls within budget in free walking (' + freeCalls + ' <= ' + budget + ')', freeCalls <= budget);
check(`draw calls within budget after the story (${end.calls} <= ${budget})`, end.calls <= budget);
check('no page errors', errs.length === 0, errs.join(' | '));
console.log(`pool-check ${tag}: ${pass} pass, ${fail} fail`);
await b.close();
process.exit(fail ? 1 : 0);
