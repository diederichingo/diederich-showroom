// v0.8.5 (AP-16): guided House process tour. Camera walks from sign to sign (the idea, a look at the model on the table,
// measuring, the design, the 3D model) with the voice at each stage, returns to the empty raised platform where the
// Roundhouse project builds itself (roof last), then stops at the drawing board: "Want to walk inside? This is the 3D model."
// The caller shows a ~4 s countdown with a "Stay here" button and then opens the 3D walkthrough. No step numbers anywhere.
import * as THREE from 'three';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const TRAVEL = 3.4, BEAT = 0.9;
const BUILD_HOLD = 2.4;   // v0.9.5 draft: extra seconds the camera stays on the FINISHED house (roof on) before it moves to the drawing board; the build itself keeps its old pace

export function createHouseTour(rh, o = {}) {
  const PLAT = o.platform || 0;
  // stops: camera position + look target (world). 'build' = orbit the platform while the model builds itself.
  const STOPS = [
    { id: 'tour-01-idea', cam: [-17.7, 1.7, -7.2], look: [-20.8, 1.8, -5.3], base: 6.5, fov: 52 },
    { id: 'tour-02-model', cam: [-14.4, 1.6, -8.1], look: [-16.3, 0.95, -6.5], base: 5.5, fov: 48 },
    { id: 'tour-03-measure', cam: [-17.7, 1.7, -12.9], look: [-20.8, 1.8, -14.7], base: 6.5, fov: 52 },
    { id: 'tour-04-design', cam: [-17.4, 1.75, -24.0], look: [-20.9, 1.95, -24.0], base: 7.5, fov: 66 },
    { id: 'tour-05-3d', cam: [-12.9, 1.7, -20.9], look: [-9.55, 1.6, -22.5], base: 7.5, fov: 55 },   // v0.8.8: the 3D screen moved 5 m south with the smaller hall
    { id: 'tour-06-build', build: true, base: 16 },
    { id: 'tour-07-enter', cam: [-12.7, 2.05, -11.45], look: [-12.7, 0.93, -13.1], base: 5.5, fov: 50 },
  ];
  const tour = { caps: [], dur: 60, keepEnd: true, onEnd: null, setLang: () => {} };
  let seg = [];   // timeline: [{ k, t0, t1, from, to }]
  function buildPose(u) {   // orbit around the platform during the build
    const P = rh.path(u * rh.dur); return { pos: P.pos.clone().add(new THREE.Vector3(0, PLAT, 0)), look: P.look.clone().add(new THREE.Vector3(0, PLAT * 0.8, 0)), fov: P.fov };
  }
  function stopPose(s, u = 0) { return s.build ? buildPose(u) : { pos: V(s.cam), look: V(s.look), fov: s.fov || 55 }; }
  tour.setTiming = function ({ voice, lang } = {}) {
    if (rh.setTiming) rh.setTiming.call(rh, { voice: false, caps: rh.caps });   // silent build timeline, mapped onto the build stop
    const caps = this.caps || []; seg = []; let t = 0.4;
    STOPS.forEach((s, i) => {
      const c = caps.find((x) => x.id === s.id) || {}; const spoken = voice && c.audioSec && c.audioSec[lang || 'en'];
      const travel = i === 0 ? 2.6 : TRAVEL;
      seg.push({ k: 'move', t0: t, t1: t + travel, a: i - 1, b: i }); t += travel;
      const dwell = Math.max(s.base, spoken ? spoken + BEAT : 0) + (s.build ? BUILD_HOLD : 0);
      c.t = t - 0.3; seg.push({ k: 'stay', t0: t, t1: t + dwell, a: i, b: i }); t += dwell;
    });
    this.dur = t + 0.6; return this.dur;
  };
  let buildT0 = 0, buildT1 = 1;
  tour.apply = function (T) {
    const bs = seg.find((x) => x.k === 'stay' && STOPS[x.a].build);
    if (bs) { buildT0 = bs.t0 - 0.6; buildT1 = bs.t1 - 1.2 - BUILD_HOLD; }   // v0.9.5: the build ends BUILD_HOLD s before the stop does
    // the centre is EMPTY until the build stop; then it builds (roof last) and stays built
    const u = bs ? Math.max(0, Math.min(1, (T - buildT0) / (buildT1 - buildT0))) : 1;
    rh.apply(T <= 0.001 ? 0 : u * rh.dur);
  };
  tour.path = function (T) {
    const s = seg.find((x) => T >= x.t0 && T < x.t1) || seg[seg.length - 1];
    if (!s) return stopPose(STOPS[0]);
    const k = (T - s.t0) / Math.max(0.001, s.t1 - s.t0);
    if (s.k === 'stay') { const st = STOPS[s.a]; if (st.build) return buildPose(Math.min(1, (T - buildT0) / (buildT1 - buildT0))); const p = stopPose(st); p.pos.y += Math.sin(k * Math.PI) * 0.04; return p; }
    if (s.a < 0) return stopPose(STOPS[0]);
    const A = STOPS[s.a].build ? buildPose(1) : stopPose(STOPS[s.a]), B = STOPS[s.b].build ? buildPose(0) : stopPose(STOPS[s.b]), e = sm(k);
    return { pos: A.pos.clone().lerp(B.pos, e), look: A.look.clone().lerp(B.look, e), fov: A.fov + (B.fov - A.fov) * e };
  };
  // where the visitor stands after the tour (at the drawing board, eye height)
  tour.endPose = () => ({ pos: new THREE.Vector3(-12.7, 1.75, -11.35), look: new THREE.Vector3(-12.7, 0.95, -13.1) });
  tour.end = function (skip) { if (!skip && this.onEnd) this.onEnd(); };
  tour.stops = STOPS;
  return tour;
}
