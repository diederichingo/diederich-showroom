// v0.9.0 shots + flicker check. node tools/_shots090.mjs
import fs from 'fs';
import { launch, bootShowroom } from './pw.mjs';
const dir = 'screens/v090'; fs.mkdirSync(dir, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const b = await launch();

function poseWalk(page, pos, look) {
  return page.evaluate(([pos, look]) => {
    const s = __showroom;
    const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2];
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    Object.assign(s.walk, { x: pos[0], z: pos[2], yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, yawRate: 0, pitchRate: 0 });
    s.S.mode = 'walk'; s.S.ui = 'free';
    s.camera.position.set(pos[0], pos[1], pos[2]);
    s.camera.lookAt(look[0], look[1], look[2]);
  }, [pos, look]);
}

async function phonePage() {
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en&nocards&nolanding');
  return { ctx, page };
}

// ---- required phone shots ----
{
  const { ctx, page } = await phonePage();
  await page.evaluate(() => __showroom.teleportTo('platform'));
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${dir}/idle-room-p.png`, timeout: 60000, animations: 'disabled' });
  // close view of figures + board
  await poseWalk(page, [-13.4, 1.7, -30.6], [-15.0, 1.55, -33.0]);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${dir}/close-figures-board-p.png`, timeout: 60000, animations: 'disabled' });
  // story step 1
  await page.evaluate(() => { __showroom.armSpeak(); __showroom.startStory('platform'); });
  await page.waitForFunction(() => __showroom.S.ui === 'story', null, { timeout: 8000 });
  await page.evaluate(() => {
    const st = __showroom.stories().platform;
    __showroom.SP.T = st.timing.t[0] + st.timing.len[0] * 0.7;
    __showroom.SP.paused = true;
    st.apply(__showroom.SP.T);
    __showroom.applyLang();
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/story-step1-p.png`, timeout: 60000, animations: 'disabled' });
  const cap1 = await page.evaluate(() => document.getElementById('caption').textContent);
  // comparison end (step 6, late, when the new board line is on)
  await page.evaluate(() => {
    const st = __showroom.stories().platform;
    __showroom.SP.T = st.timing.t[6] + st.timing.len[6] * 0.85;
    __showroom.SP.paused = true;
    st.apply(__showroom.SP.T);
    __showroom.applyLang();
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/story-compare-end-p.png`, timeout: 60000, animations: 'disabled' });
  const cap7 = await page.evaluate(() => document.getElementById('caption').textContent);
  console.log('caps', JSON.stringify({ cap1, cap7 }));
  await ctx.close();
}

// ---- flicker after-fix: drive walk, hide pulsing markers, measure diffs ----
async function flicker(phone) {
  const ctx = await b.newContext(phone
    ? { viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await bootShowroom(page, 'lang=en&nocards&nolanding');
  await page.evaluate(() => __showroom.teleportTo('platform'));
  await page.waitForTimeout(2200);
  await page.evaluate(() => { document.body.classList.add('story'); }); // hide some chrome
  const views = [
    { name: 'overview', pos: [-11.2, 1.75, -28.6], look: [-15.0, 1.5, -33.0] },
    { name: 'figures-board', pos: [-13.2, 1.7, -30.4], look: [-15.0, 1.5, -33.0] },
    { name: 'board-close', pos: [-14.2, 1.85, -31.4], look: [-15.2, 2.0, -33.6] },
    { name: 'wall-sign', pos: [-14.5, 1.8, -30.5], look: [-16.2, 2.5, -27.2] },
  ];
  const tag = phone ? 'after-p' : 'after-d';
  const out = `${dir}/flicker-${tag}`; fs.mkdirSync(out, { recursive: true });
  const report = [];
  for (const v of views) {
    const bufs = [];
    for (let i = 0; i < 6; i++) {
      const pos = [v.pos[0] + i * 0.01, v.pos[1] + (i % 2 ? 0.005 : 0), v.pos[2]];
      await poseWalk(page, pos, v.look);
      await page.waitForTimeout(120);
      const buf = await page.screenshot({ type: 'png', animations: 'disabled' });
      bufs.push(buf);
      if (i === 0 || i === 5) fs.writeFileSync(`${out}/${v.name}-${i}.png`, buf);
    }
    report.push({ view: v.name, n: bufs.length });
  }
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  await ctx.close();
  return out;
}

const dOut = await flicker(false);
const pOut = await flicker(true);
console.log('flicker dirs', dOut, pOut);
await b.close();
