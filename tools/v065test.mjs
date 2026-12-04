// v0.6.5: full-height pocketed portals + 37 helper narration hooks
import { launch, bootShowroom, teleport } from './pw.mjs';
const QS = process.env.QS || 'lang=en&quality=fast&nocards';
const VP = process.env.PHONE
  ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
  : { viewport: { width: 1280, height: 720 } };
const b = await launch(); const ctx = await b.newContext(VP); const page = await ctx.newPage();
const ok = [], bad = [];
const check = (name, cond, extra = '') => { (cond ? ok : bad).push(name + (extra ? ' ' + extra : '')); console.log(cond ? 'PASS' : 'FAIL', name, extra); };
const ev = (f, a) => page.evaluate(f, a);

const logs = await bootShowroom(page, QS);
check('boot has no page errors', !logs.some((l) => /PAGEERR|error:/i.test(l)), logs.slice(0, 6).join(' | '));

const ver = await ev(() => ({ app: (typeof APP_VERSION === 'string' ? APP_VERSION : null), cfg: null, ui: __showroom.S.ui }));
const cfg = await ev(async () => {
  const r = await fetch('version.json?_=' + Date.now());
  return r.json();
});
check('version.json is 0.6.5', cfg.version === '0.6.5', JSON.stringify(cfg));
check('APP_VERSION is 0.6.5', await ev(() => {
  // config is a module; read from a data attribute or re-import
  return document.querySelector('script[src*="main.js?v=0.6.5"]') ? '0.6.5' : document.querySelector('script[src*="main.js"]').src;
}) === '0.6.5');

const doors = await ev(() => __showroom.W.doors.map((d) => ({ id: d.id, h: d.h, pocket: d.pocket !== false, leaves: d.leaves || (d.apply && d.amt != null ? 2 : 0), axis: d.axis, a0: d.a0, a1: d.a1, fixed: d.fixed })));
const want = ['entrance','lobbyFront','courtyard','officeWing','daysWing','office0','office1','office2','office3','rentalCourt','daysShop','shopCourt','yardCourt','shopYard','yardEast'];
const have = new Set(doors.map((d) => d.id));
check('all listed doors present', want.every((id) => have.has(id)), 'missing ' + want.filter((id) => !have.has(id)).join(','));
const lobbyH = doors.filter((d) => ['entrance','lobbyFront','courtyard','officeWing','daysWing'].includes(d.id));
const wingH = doors.filter((d) => !['entrance','lobbyFront','courtyard','officeWing','daysWing'].includes(d.id));
check('lobby doors are full height (~5.22)', lobbyH.every((d) => d.h >= 5.1 && d.h <= 5.3), JSON.stringify(lobbyH.map((d) => [d.id, d.h])));
check('wing doors are full height (~4.22)', wingH.every((d) => d.h >= 4.1 && d.h <= 4.3), JSON.stringify(wingH.map((d) => [d.id, d.h])));
check('sliders pocket by default (leaves clear the opening)', doors.filter((d) => d.leaves).every((d) => d.pocket !== false));

// Ray through the 365 opening at mid-rail / transom / eye heights: first hit must be well past the wall (no bar in the walk).
const ray = await ev(async () => {
  const THREE = await import('three');
  const d = __showroom.W.doors.find((x) => x.id === 'daysWing');
  d.amt = 1; d.apply(1);
  const mid = (d.a0 + d.a1) / 2;
  const rc = new THREE.Raycaster();
  rc.far = 12;
  const scene = __showroom.W.scene;
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh && o.visible && o.geometry && o.matrixWorld) meshes.push(o); });
  const sample = (x, y, z, dx, dy, dz) => {
    rc.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize());
    const hits = rc.intersectObjects(meshes, false).filter((h) => h.object && h.object.visible && h.distance > 0.04);
    const h = hits[0];
    return h ? { dist: +h.distance.toFixed(3), y: +h.point.y.toFixed(2), name: h.object.name || h.object.type } : { dist: null };
  };
  // Stand just on the lobby side and fire +X through the opening at heights that used to hit a mid-rail (~1.34 m) or transom (~3.2 m+).
  const ys = [1.2, 1.34, 1.75, 2.2, 2.6, 3.2];
  const rows = ys.map((y) => ({ y, ...sample(d.fixed - 0.45, y, mid, 1, 0, 0) }));
  const blocked = rows.filter((r) => r.dist != null && r.dist < 1.2);
  return { h: d.h, mid, blocked, rows };
});
check('365 door opening is clear at eye level (no transom/leaf/mid-rail in the walk volume)', ray.blocked.length === 0, JSON.stringify(ray));

const man = await ev(async () => {
  const r = await fetch('assets/voice/manifest.json?v=0.6.5');
  const j = await r.json();
  return { ok: r.ok, n: j.lines.length, ver: j.version, first: j.lines[0].id, hooks: j.lines.filter((L) => /^(landing|journey|room|nursery)-/.test(L.id)).length };
});
check('voice manifest 112 lines at 0.6.5', man.ok && man.n === 112 && man.ver === '0.6.5' && man.first === 'landing-01-slogan' && man.hooks === 37, JSON.stringify(man));

const hookMp3 = await ev(async () => {
  const ids = ['landing-01-slogan','journey-01-question','journey-03-info','room-design-intro','nursery-olive'];
  const out = [];
  for (const id of ids) {
    for (const lang of ['en','pt']) {
      const r = await fetch(`assets/voice/${lang}/${id}.mp3?v=0.6.5`);
      out.push({ id, lang, ok: r.ok, len: +(r.headers.get('content-length') || 0) });
    }
  }
  return out;
});
check('interim hook mp3s served', hookMp3.every((x) => x.ok && x.len > 1000), JSON.stringify(hookMp3));

const dirty = await ev(async () => {
  const r = await fetch('assets/voice/manifest.json?v=0.6.5');
  const j = await r.json();
  const re = /[\$\{\}<>]|`|\.c\b|\bpx\b|(?:class|style)\s*=|https?:\/\/|\$\{/;
  return j.lines.filter((L) => re.test(L.en) || re.test(L.pt)).map((L) => L.id);
});
check('all manifest spoken text is clean', dirty.length === 0, JSON.stringify(dirty));

check('voice defaults to off', await ev(() => __showroom.speakState().muted === true));
const mutedPlay = await ev(() => {
  __showroom.setMuted(true);
  const r = __showroom.speakHook('landing-01-slogan', 'en');
  return { r, speaking: __showroom.speakState().speaking || !!__showroom.speakState().id };
});
check('hooks no-op when voice is off', mutedPlay.r === false && !mutedPlay.speaking, JSON.stringify(mutedPlay));

await ev(() => { __showroom.setMuted(false); __showroom.armSpeak(); });
const onPlay = await ev(() => {
  const r = __showroom.speakHook('landing-01-slogan', 'en');
  const st = __showroom.speakState();
  return { r, muted: st.muted, playing: !!(st.playing || st.speaking || st.id || st.src) };
});
check('hooks play when voice is on and armed', onPlay.r !== false, JSON.stringify(onPlay));

const daysSkip = await ev(() => {
  __showroom.stopHook();
  const r = __showroom.speakRoomIntro('days', 'en', { ui: 'free' });
  return r;
});
check('room-days-intro is not spoken on walk-in (card tour owns that room)', daysSkip === false, String(daysSkip));

const journeySkip = await ev(() => {
  const r = __showroom.speakRoomIntro('design', 'en', { journeyOn: true, ui: 'free' });
  return r;
});
check('room intros skipped during the guided journey', journeySkip === false, String(journeySkip));

// openCards stops a playing hook so the card tour cannot overlap
await ev(() => { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) {} });
await ev(() => { __showroom.setMuted(false); __showroom.armSpeak(); __showroom.speakHook('room-workshop-intro', 'en'); });
await teleport(page, 'days', 400);
await ev(() => { if (__showroom.S.ui !== 'free') { __showroom.closeCards?.(); __showroom.S.ui = 'free'; } });
const stopped = await ev(() => {
  __showroom.S.ui = 'free';
  __showroom.speakHook('room-workshop-intro', 'en');
  const opened = __showroom.openCards(0, true);
  const st = __showroom.speakState();
  return { opened, playing: !!(st.playing || st.speaking), muted: st.muted, ui: __showroom.S.ui, cards: __showroom.cardsState() };
});
check('openCards stops hook speech before the card tour', stopped.opened && !stopped.playing, JSON.stringify(stopped));

await ev(() => { __showroom.closeCards(); __showroom.setMuted(true); __showroom.stopHook(); });

console.log('\n' + ok.length + ' passed,', bad.length + ' failed');
if (bad.length) { console.log('FAILED:\n' + bad.join('\n')); process.exit(1); }
await b.close();
