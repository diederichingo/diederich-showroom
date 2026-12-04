// v0.6.5 first-person walk-through shots of every room door, desktop + phone.
import { launch, bootShowroom } from './pw.mjs';
import fs from 'fs';

const TAG = process.env.TAG || 'local';
const OUT = process.env.OUTD || 'screens/v065';
const VIEWS = (process.env.VIEWS || 'desktop,phone').split(',');
const VP = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  phone: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
fs.mkdirSync(OUT, { recursive: true });

// Primary approach is the public / lobby / corridor side. side is the sign of (visitor coord - wall).
// For an axis-x door the wall is at z=fixed; side +1 stands at greater z and looks toward -Z (yaw 0).
const DOORS = [
  { id: 'entrance',    side: +1, label: 'entrance' },
  { id: 'lobbyFront',  side: +1, label: 'lobbyfront' },
  { id: 'courtyard',   side: +1, label: 'courtyard' },
  { id: 'officeWing',  side: +1, label: 'officewing' },
  { id: 'daysWing',    side: -1, label: 'days' },
  { id: 'office0',     side: +1, label: 'office0' },
  { id: 'office1',     side: +1, label: 'office1' },
  { id: 'office2',     side: +1, label: 'office2' },
  { id: 'office3',     side: +1, label: 'office3' },
  { id: 'rentalCourt', side: +1, label: 'rentalcourt' },
  { id: 'daysShop',    side: +1, label: 'daysshop' },
  { id: 'shopCourt',   side: -1, label: 'shopcourt' },
  { id: 'yardCourt',   side: -1, label: 'yardcourt' },
  { id: 'shopYard',    side: +1, label: 'shopyard' },
  { id: 'yardEast',    side: -1, label: 'yardeast' },
];

function poseOf(d, side, dist, yawFlip = false) {
  const mid = (d.a0 + d.a1) / 2;
  let x, z, yaw;
  if (d.axis === 'x') {
    x = mid;
    z = d.fixed + side * dist;
    yaw = side > 0 ? 0 : Math.PI;
  } else {
    x = d.fixed + side * dist;
    z = mid;
    yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  if (yawFlip) yaw += Math.PI;
  return { x, z, yaw };
}

const b = await launch();
for (const v of VIEWS) {
  const o = VP[v];
  const ctx = await b.newContext({ viewport: o.viewport, deviceScaleFactor: o.deviceScaleFactor, isMobile: o.isMobile, hasTouch: o.hasTouch });
  const page = await ctx.newPage();
  const logs = await bootShowroom(page, (v === 'phone' ? 'lang=en&quality=fast&touch=1&nocards' : 'lang=en&quality=fast&nocards'));
  if (logs.length) console.log(v, 'boot logs', logs.slice(0, 8));
  await page.evaluate(() => {
    try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {}
    __showroom.setMuted(true);
    ['help', 'btnStart', 'jBar', 'toast', 'card', 'rooms', 'roomBar', 'nav', 'topbar', 'hud', 'badge'].forEach((id) => document.getElementById(id)?.classList.add('hidden'));
    document.querySelectorAll('#rooms, .rooms, #pills, .pills, header, #bar, #top').forEach((el) => el.classList.add('hidden'));
    document.body.classList.add('guiding');
  });

  const poseDoor = async (id, side, dist) => {
    const ok = await page.evaluate(({ id, side, dist }) => {
      const d = __showroom.W.doors.find((x) => x.id === id);
      if (!d) return false;
      const mid = (d.a0 + d.a1) / 2;
      let x, z, yaw;
      if (d.axis === 'x') { x = mid; z = d.fixed + side * dist; yaw = side > 0 ? 0 : Math.PI; }
      else { x = d.fixed + side * dist; z = mid; yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2; }
      d.amt = 1; d.apply(1);
      Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0 });
      __showroom.S.mode = 'walk';
      if (__showroom.S.ui === 'cards') __showroom.closeCards();
      __showroom.S.ui = 'free';
      __showroom.camera.position.set(x, 1.75, z);
      return true;
    }, { id, side, dist });
    if (!ok) throw new Error('missing door ' + id);
    await page.waitForTimeout(280);
    // keep the leaves fully open if the tick started closing
    await page.evaluate((id) => {
      const d = __showroom.W.doors.find((x) => x.id === id);
      if (d) { d.amt = 1; d.apply(1); }
    }, id);
    await page.waitForTimeout(120);
  };

  const shot = (name) => page.screenshot({ path: `${OUT}/${TAG}_${v}_${name}.png` });

  for (const D of DOORS) {
    await poseDoor(D.id, D.side, 2.15);
    await shot(`${D.label}_approach`);
    await poseDoor(D.id, D.side, 0.12);
    await shot(`${D.label}_threshold`);
    await poseDoor(D.id, D.side, -1.15);
    await shot(`${D.label}_through`);
    console.log('shot', v, D.label);
  }

  // days door also from inside the room, walking out (Tom's reported approach is in; this is the other way)
  await poseDoor('daysWing', +1, 2.15);
  await shot('days_frominside_approach');
  await poseDoor('daysWing', +1, 0.12);
  await shot('days_frominside_threshold');

  // Roundhouse is a 2 m viewer on the Design wall, not a walk-through portal — document only.
  await page.evaluate(() => {
    const x = -12.6, z = -7.4, yaw = 0;
    Object.assign(__showroom.walk, { x, z, yaw, yawT: yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0 });
    __showroom.S.mode = 'walk'; __showroom.S.ui = 'free';
    __showroom.camera.position.set(x, 1.75, z);
  });
  await page.waitForTimeout(400);
  await shot('roundhouse_viewer');

  await ctx.close();
}
await b.close();
console.log('wrote', OUT);
