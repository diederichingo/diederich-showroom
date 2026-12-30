// v0.9.12: guided House process tour. Opens on the headline, glides along the ten stations on the west wall (js/rooms/house-chain.js),
// shows all ten panels, watches the supervised assembly of the Roundhouse project (roof last), then stops at the drawing board.
// The caller shows a ~4 s countdown with a "Stay here" button and then opens the 3D walkthrough.
import * as THREE from 'three';
import { CHAIN, BANNER, stationZ } from './house-chain.js?v=0.9.15';

const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const TRAVEL = 2.2, LONG = 3.6, BEAT = 0.9, BUILD_HOLD = 2.4, FINAL_PANEL = 5.5;
const IDS = ['chain-01-idea', 'chain-02-listen', 'chain-03-sketch', 'chain-04-measure', 'chain-05-3d', 'chain-06-drawings', 'chain-07-materials', 'chain-08-plan', 'chain-09-manage', 'chain-10-build'];

export function createHouseTour(rh, o = {}) {
  const PLAT = o.platform || 0;
  const portrait = () => typeof innerWidth !== 'undefined' && innerWidth / innerHeight < 1;
  const STOPS = IDS.map((id, i) => ({ id, i, base: 5.2 }));
  STOPS[9].build = true; STOPS[9].base = 16;
  STOPS.push({ id: 'tour-07-enter', i: -1, base: 5.5 });
  const tour = { caps: [], dur: 60, keepEnd: true, onEnd: null, setLang: () => {} };
  let seg = [], buildT0 = 0, buildT1 = 1;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function buildPose(u) { const P = rh.path(u * rh.dur); return { pos: P.pos.clone().add(V(0, PLAT, 0)), look: P.look.clone().add(V(0, PLAT * 0.8, 0)), fov: P.fov }; }
  function headPose() { const p = portrait(); return { pos: V(BANNER.x, 2.3, BANNER.z + (p ? 7.4 : 6.5)), look: V(BANNER.x, BANNER.y - (p ? 0.6 : 1.2), BANNER.z), fov: p ? 42 : 55 }; }
  function stopPose(s, wall = false) {
    if (s.build && !wall) return buildPose(0);
    if (s.i < 0) return { pos: V(-12.7, 2.05, -11.45), look: V(-12.7, 0.93, -13.1), fov: 50 };
    const z = stationZ(s.i), p = portrait();
    // keep the station clear of the caption (top on a phone, bottom on desktop)
    return p ? { pos: V(CHAIN.x + 3.3, 1.7, z), look: V(CHAIN.x, CHAIN.y + 0.12, z), fov: 42 } : { pos: V(CHAIN.x + 3.0, 1.7, z + 0.3), look: V(CHAIN.x, CHAIN.y - 0.3, z), fov: 58 };
  }
  tour.setTiming = function ({ voice, lang } = {}) {
    if (rh.setTiming) rh.setTiming.call(rh, { voice: false, caps: rh.caps });
    const caps = this.caps || []; seg = []; let t = 0.4;
    STOPS.forEach((s, i) => {
      const c = caps.find((x) => x.id === s.id) || {}; const txt = c[lang || 'en'] || c.en || '';
      const spoken = voice && c.voice !== false && c.audioSec && c.audioSec[lang || 'en'];
      const travel = i === 0 ? 5.4 : s.i < 0 ? LONG : TRAVEL;
      seg.push({ k: 'move', t0: t, t1: t + travel, a: i - 1, b: i }); t += travel;
      const read = Math.max(s.base, txt.length / 17 + 1.2);
      const dwell = (spoken ? Math.max(s.base, spoken + BEAT) : read) + (s.build ? BUILD_HOLD : 0);
      c.t = t - 0.3;
      s.panel = { t0: t, t1: t + (s.build ? FINAL_PANEL : dwell) };
      if (s.build) {
        // Show the tenth panel on the wall before moving to the assembly.
        seg.push({ k: 'panel', t0: t, t1: t + FINAL_PANEL, a: i, b: i }); t += FINAL_PANEL;
        seg.push({ k: 'toBuild', t0: t, t1: t + LONG, a: i, b: i }); t += LONG;
        s.buildStart = t;
      }
      seg.push({ k: 'stay', t0: t, t1: t + dwell, a: i, b: i });
      if (s.build) { buildT0 = t - 0.6; buildT1 = t + dwell - 1.2 - BUILD_HOLD; }
      t += dwell;
    });
    this.dur = t + 0.6; return this.dur;
  };
  tour.apply = function (T) { const u = Math.max(0, Math.min(1, (T - buildT0) / (buildT1 - buildT0))); rh.apply(T <= 0.001 ? 0 : u * rh.dur); };
  tour.path = function (T) {
    const s = seg.find((x) => T >= x.t0 && T < x.t1) || seg[seg.length - 1];
    if (!s) return stopPose(STOPS[0]);
    const k = (T - s.t0) / Math.max(0.001, s.t1 - s.t0);
    if (s.k === 'panel' || s.k === 'toBuild') {
      const A = stopPose(STOPS[s.a], true);
      if (s.k === 'panel') { A.pos.x -= Math.sin(k * Math.PI) * 0.08; return A; }
      const B = buildPose(0), e = sm(k), pos = A.pos.clone().lerp(B.pos, e);
      pos.y += Math.sin(k * Math.PI) * 0.6;
      return { pos, look: A.look.clone().lerp(B.look, e), fov: A.fov + (B.fov - A.fov) * e };
    }
    if (s.k === 'stay') { const st = STOPS[s.a]; if (st.build) return buildPose(Math.min(1, (T - buildT0) / (buildT1 - buildT0))); const p = stopPose(st); p.pos.x -= Math.sin(k * Math.PI) * 0.08; return p; }
    if (s.a < 0) { const A = headPose(), B = stopPose(STOPS[0]), e = sm((k - 0.45) / 0.55); return { pos: A.pos.lerp(B.pos, e), look: A.look.lerp(B.look, e), fov: A.fov + (B.fov - A.fov) * e }; }
    const A = STOPS[s.a].build ? buildPose(1) : stopPose(STOPS[s.a]), B = stopPose(STOPS[s.b]), e = sm(k);
    const pos = A.pos.clone().lerp(B.pos, e);
    if (STOPS[s.b].build) pos.y += Math.sin(k * Math.PI) * 0.6;
    if (STOPS[s.a].build) pos.y -= Math.sin(k * Math.PI) * 0.7;   // pass under the banner   // glide over the empty platform
    return { pos, look: A.look.clone().lerp(B.look, e), fov: A.fov + (B.fov - A.fov) * e };
  };
  tour.endPose = () => ({ pos: V(-12.7, 1.75, -11.35), look: V(-12.7, 0.95, -13.1) });
  tour.end = function (skip) { if (!skip && this.onEnd) this.onEnd(); };
  tour.stops = STOPS;
  return tour;
}
