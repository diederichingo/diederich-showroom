import * as THREE from 'three';
import { DATA_ROOMS, POSES, JOURNEY_STOPS, JOURNEY_FINALE, ROOM_XF, STORY_PATH_WORLD, ROOM_STEP, ROOM_WING } from './engine/adapter-legacy.js?v=0.9.15';
import { isXf, xfObject, xfStoryPath } from './engine/xf.js?v=0.9.15';
import { UI, ITEMS, ROOMS, ROOM_TAG, ROOM_LINE, DESIGN_STORY } from './content.js?v=0.9.15';
import { INFO_ROOMS } from './mini.js?v=0.9.15';
import * as Art from './art.js?v=0.9.15';
import { buildWorld } from './world.js?v=0.9.15';
import { createPhotoView } from './photo-view.js?v=0.9.15';
import { makeComposer } from './look.js?v=0.9.15';
import { installLightProxies, installLOD } from './perf.js?v=0.9.15';
import { createAnimationStory, createPlanningStory } from './stories2.js?v=0.9.15';
import { createRentalStory, createAbundiaStory } from './stories3.js?v=0.9.15';
import { createDaysStory, createWorkStory } from './stories4.js?v=0.9.15';
import { APP_VERSION, BUILDING_NAME, OWNER, PHONE, EMAIL, LANGS, SLOGAN, contactLine, CARPET_CRUISE } from './config.js?v=0.9.15';
import { isDaysId, daysCard, daysPanelHTML, daysSiteURL, LIVE_URL } from './days-data.js?v=0.9.15';
import { createDaysCards } from './days-cards.js?v=0.9.15';
import { createDaysSite, daysSiteTab } from './days-site.js?v=0.9.15';
import { armSpeak, toggleSpeak, setMuted, stopSpeak, pauseSpeak, resumeSpeak, speak, isMuted, hasSpeech, state as speakState, onSpeakChange, sanitizeSpeak, unlockSpeak, retrySpeak, isBlocked, resolveVoiceUrl, togglePlayLine, playLastLine, lineStatus, setNextLineProvider, prefetchIds, audioEl, primeLine } from './speak.js?v=0.9.15';
import { createHouseTour } from './rooms/house-tour.js?v=0.9.15';
import { chainArtURL } from './rooms/house-chain.js?v=0.9.15';
import { createPlatformStory } from './rooms/platform-story.js?v=0.9.15';
import { createWebStory } from './rooms/web-story.js?v=0.9.15';
import { initFullscreen, goFull, syncFsButton, iosHint, isFull, fsSupported, resumeFull, inGestureZone, fsState } from './fullscreen.js?v=0.9.15';
import { storyLine } from './voice-script.js?v=0.9.15';
import { speakHook, speakHookQueue, speakRoomIntro, speakJourneyArrive, speakPlantHook, speakNurserySign, stopHook } from './voice-hooks.js?v=0.9.15';
const $ = (id) => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer:coarse)').matches || qs.has('touch');

// ---------------- renderer ----------------
const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('err').classList.remove('hidden'); $('err').textContent = 'WebGL não disponível / WebGL not available.'; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
let quality = qs.get('quality') || localStorage.getItem('ds-quality') || 'smooth';
// v0.4.2: look sensitivity and walking speed are separate. Old ds-sens (0.75 default)
// also scaled walk speed and made the joystick feel very slow — reset on prefs version change.
const PREFS_VER = '3';   // v0.9.10: walking speed doubled, so the saved slider values are reset once
try { if (localStorage.getItem('ds-prefs-ver') !== PREFS_VER) { localStorage.removeItem('ds-sens'); localStorage.removeItem('ds-walk'); localStorage.setItem('ds-prefs-ver', PREFS_VER); } } catch (e) { /* ignore */ }
const SENS_MIN = 0.4, SENS_MAX = 2.0, SENS_DEF = 1.0;
const WALK_MIN = 0.5, WALK_MAX = 2.0, WALK_DEF = 1.0, WALK_BASE = 5.6, RUN_MUL = 1.5; // v0.9.10: m/s at full stick, multiplier 1 (was 2.8, run x1.7)
const clampNum = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const loadSens = () => clampNum(parseFloat(localStorage.getItem('ds-sens')), SENS_MIN, SENS_MAX, SENS_DEF);
const loadWalk = () => clampNum(parseFloat(localStorage.getItem('ds-walk')), WALK_MIN, WALK_MAX, WALK_DEF);
let sens = loadSens(), walkMul = loadWalk();
function setSens(v) {
  sens = clampNum(v, SENS_MIN, SENS_MAX, SENS_DEF);
  try { localStorage.setItem('ds-sens', String(sens)); } catch (e) { /* ignore */ }
  const sl = $('setSens'), lab = $('setSensVal');
  if (sl) sl.value = String(Math.round(sens * 100));
  if (lab) lab.textContent = Math.round(sens * 100) + '%';
}
function setWalkMul(v) {
  walkMul = clampNum(v, WALK_MIN, WALK_MAX, WALK_DEF);
  try { localStorage.setItem('ds-walk', String(walkMul)); } catch (e) { /* ignore */ }
  const sl = $('setWalk'), lab = $('setWalkVal');
  if (sl) sl.value = String(Math.round(walkMul * 100));
  if (lab) lab.textContent = walkMul.toFixed(1) + '×';
}

// v0.6.0: automatic quality tier + adaptive resolution. 'high' = desktop / strong phones, 'mid' = most phones
// (Samsung A16 class), 'low' = old or software GPUs. The frame-rate governor below lowers or raises the
// pixel ratio inside the tier's range, and only drops bloom as a last resort.
let gpuName = '';
function detectTier() {
  const q = qs.get('tier'); if (['high', 'mid', 'low'].includes(q)) return q;
  try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpuName = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { /* ignore */ }
  const r = gpuName.toLowerCase(), mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(r)) return 'low';
  if (!isTouch) return 'high';
  if (/mali-g(31|51|52|71|72)\b|mali-t|adreno[^0-9]*(3|4|5)\d\d|powervr|ge8\d\d/.test(r) || mem <= 2 || cores <= 2) return 'low';
  if ((/apple/.test(r) || /adreno[^0-9]*(7[3-9]\d|8\d\d)/.test(r) || /mali-g(710|715|720|725|925)|immortalis|xclipse/.test(r)) && mem >= 6) return 'high';
  return 'mid';
}
const TIER = detectTier();
const TIERS = { high: { maxPR: 2.0, minPR: 1.25, samples: 4, lod: 48 }, mid: { maxPR: 1.5, minPR: 1.0, samples: 2, lod: 36 }, low: { maxPR: 1.15, minPR: 0.8, samples: 0, lod: 28 } };
// 'presentation' (Settings) forces the high level: sharpest pixel ratio, 4x MSAA, bloom always on, no down-scaling
let TS = quality === 'presentation' ? TIERS.high : TIERS[TIER];
let curPR = Math.min(window.devicePixelRatio || 1, TS.maxPR);
let bloomOff = qs.get('bloom') === '0';
const ADAPT = qs.get('adapt') !== '0';
if (qs.get('pr')) curPR = clampNum(parseFloat(qs.get('pr')), 0.5, 3, curPR);
const pixelRatio = () => (quality === 'fast' ? Math.min(window.devicePixelRatio || 1, 1) : curPR);
renderer.setPixelRatio(pixelRatio());
const gov = { n: 0, t: 0, slow: 0, fast: 0 };
function governFps(rawDt) {
  if (!ADAPT || quality !== 'smooth' || document.hidden) return;
  gov.n++; gov.t += rawDt;
  if (gov.t < 1.5) return;
  const fps = gov.n / gov.t; gov.n = 0; gov.t = 0; gov.lastFps = +fps.toFixed(1);
  const dpr = window.devicePixelRatio || 1, maxPR = Math.min(dpr, TS.maxPR), minPR = Math.min(dpr, TS.minPR);
  if (fps < 42) { gov.fast = 0; gov.slow++;
    if (curPR > minPR + 0.01) { curPR = Math.max(minPR, curPR - 0.125); resize(); }
    else if (!bloomOff && gov.slow >= 3 && fps < 30) { bloomOff = true; }
  } else if (fps > 57) { gov.slow = 0; gov.fast++;
    if (gov.fast >= 3 && curPR < maxPR - 0.01) { curPR = Math.min(maxPR, curPR + 0.125); gov.fast = 0; resize(); }
  } else { gov.slow = 0; gov.fast = 0; }
}

const W = buildWorld(renderer);
const camera = new THREE.PerspectiveCamera(65, 1, 0.2, 500);
let walkFov = 65;
let comp = null;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pixelRatio()); renderer.setSize(w, h, false); if (comp) { comp.setPixelRatio(pixelRatio()); comp.setSize(w, h); }
  camera.aspect = w / h; walkFov = w / h < 1 ? 80 : 65;
  if (S.ui === 'free') camera.fov = S.mode === 'orbit' ? orbitFov() : walkFov; camera.updateProjectionMatrix();
  document.body.classList.toggle('portrait', w / h < 1);
  if (S.ui === 'zoom' && S.item) { const p = zoomPose(S.item, S.view); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); camera.fov = p.fov; camera.updateProjectionMatrix(); }
}

// ---------------- state ----------------
let rhOpen = false;   // v0.5.1 roundhouse overlay open
const S = { lang: qs.get('lang') || localStorage.getItem('ds-lang') || 'pt', mode: 'orbit', ui: 'free', item: null, view: 0, saved: null, panel: null, preset: 'exterior', room: null, zone: null };
if (!LANGS.some((l) => l.code === S.lang)) S.lang = 'pt';
const U = () => UI[S.lang] ?? UI.en;
const orbit = { az: 0.35, el: 0.3, r: 78, tx: 12, ty: 2, tz: -14, vaz: 0, vel: 0, vr: 0 };
const walk = { x: 0, z: 13.5, yaw: 0, pitch: 0, yawT: 0, pitchT: 0, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 };
const PRESETS = { exterior: null, ...POSES };   // v0.7: poses from data/rooms/*.json
// Hero arrival after language choice (and when switching from orbit to walk):
// far enough back that the whole facade, "Aperto Plaza" and the tagline stay readable on a 390x844 phone and on desktop.
function lookYawPitch(pos, look) {
  const dx = look.x - pos.x, dz = look.z - pos.z;
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(look.y - pos.y, Math.hypot(dx, dz) || 1e-6);
  return { yaw, pitch };
}
function heroPose() {
  const portrait = camera.aspect < 1;
  // Use the walk fov so the framing does not jump when the loop starts. Sit the sign
  // under the header chrome, with the whole horseshoe facade in frame.
  const fov = walkFov;
  const z = portrait ? 35.6 : 30.4;
  const pos = new THREE.Vector3(0, EYE, z);
  const look = new THREE.Vector3(0, portrait ? 8.05 : 7.6, 4.8);
  const { yaw, pitch } = lookYawPitch(pos, look);
  return { pos, look, quat: walkQuat(yaw, pitch), fov, x: pos.x, z: pos.z, yaw, pitch };
}
const ARRIVE = { x: 0, z: 35.6, yaw: 0 };
const EYE = 1.75, RADIUS = 0.3;

// ---------------- helpers ----------------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const t = (o) => o[S.lang] ?? o.en;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>').replace(/\[([^\]]+)\]/g, '<span class="tbc">[$1]</span>');
const orbitFov = () => (camera.aspect < 1 ? 62 : 50);
function orbitPose(o = orbit) {
  const ce = Math.cos(o.el);
  const pos = new THREE.Vector3(o.tx + o.r * ce * Math.sin(o.az), o.ty + o.r * Math.sin(o.el), o.tz + o.r * ce * Math.cos(o.az));
  const m = new THREE.Matrix4().lookAt(pos, new THREE.Vector3(o.tx, o.ty, o.tz), new THREE.Vector3(0, 1, 0));
  return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(m), fov: orbitFov() };
}
const _wqE = new THREE.Euler(0, 0, 0, 'YXZ');   // v0.9.10: shared scratch, walkQuat(..., out) writes into 'out' (no new objects every frame)
const walkQuat = (yaw, pitch, out = new THREE.Quaternion()) => out.setFromEuler(_wqE.set(pitch, yaw, 0, 'YXZ'));
const lookQuat = (pos, look) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, new THREE.Vector3(0, 1, 0)));
const zoneAt = (x, z) => W.zones.find((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);

// ---------------- camera flight ----------------
let F = null;
function fly(pos, quat, fov, dur, cb) {
  F = { p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov, p1: pos.clone(), q1: quat.clone(), f1: fov, t: 0, dur, cb, t0: performance.now() };
  S.ui = 'flying';
}
function stepFlight(dt) {
  if (!F) return;
  // Wall-clock so a 5 s glide lasts about 5 s, but never skip a large chunk after a hitch
  // (a long pause would otherwise jump the camera and look like a "plop").
  const now = performance.now();
  if (F.t0 == null) F.t0 = now;
  const wall = (now - F.t0) / (F.dur * 1000);
  const cap = F.t + (Math.min(Math.max(dt, 1 / 120), 0.12) * 2.2) / F.dur;
  F.t = Math.min(1, wall, cap);
  if (F.t < wall && F.t < 1) F.t0 = now - F.t * F.dur * 1000;
  const e = ease(F.t);
  if (F.look0 && F.look1) {
    const pos = F.p0.clone().lerp(F.p1, e);
    const look = F.look0.clone().lerp(F.look1, e);
    camera.position.copy(pos);
    camera.quaternion.copy(lookQuat(pos, look));
  } else {
    camera.position.lerpVectors(F.p0, F.p1, e); camera.quaternion.slerpQuaternions(F.q0, F.q1, e);
  }
  const nf = F.f0 + (F.f1 - F.f0) * e; if (Math.abs(nf - camera.fov) > 0.01) { camera.fov = nf; camera.updateProjectionMatrix(); }
  if (F.t >= 1) {
    if (F.look1) { camera.position.copy(F.p1); camera.quaternion.copy(F.q1); camera.fov = F.f1; camera.updateProjectionMatrix(); }
    const cb = F.cb; F = null; cb && cb();
  }
}

// ---------------- presets / modes ----------------
function setUI(u) { S.ui = u; if (typeof J !== 'undefined') updateJBar(); document.body.classList.toggle('zoom', u === 'zoom'); document.body.classList.toggle('panel', u === 'panel'); document.body.classList.toggle('story', u === 'story'); updateChrome(); }
function closeCard() { if (W.rhHall && W.rhHall.clear) W.rhHall.clear(); if (typeof J !== 'undefined') J.near = false; $('card').classList.add('hidden'); closeInfoUi(); S.item = null; S.room = null; S.saved = null; document.body.classList.remove('zoom', 'infoZoom'); selectRoom(null); }
function goPreset(key, arrive) {
  if (S.ui === 'panel' || S.ui === 'story') return;
  if (S.ui === 'guide') stopGuide();
  if (S.ui === 'zoom') closeCard();
  S.preset = key; markPreset();
  if (key === 'exterior') {
    const p = orbitPose(); fly(p.pos, p.quat, p.fov, 1.6, () => { S.mode = 'orbit'; setUI('free'); camera.fov = p.fov; camera.updateProjectionMatrix(); });
  } else {
    if (arrive) {
      const H = heroPose();
      fly(H.pos, H.quat, H.fov, 1.7, () => { Object.assign(walk, { x: H.x, z: H.z, yaw: H.yaw, yawT: H.yaw, pitch: H.pitch, pitchT: H.pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 }); S.mode = 'walk'; setUI('free'); });
    } else {
      const P = PRESETS[key]; const q = walkQuat(P.yaw, 0);
      fly(new THREE.Vector3(P.x, EYE, P.z), q, walkFov, 1.2, () => { Object.assign(walk, { x: P.x, z: P.z, yaw: P.yaw, yawT: P.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 }); S.mode = 'walk'; setUI('free'); });
    }
  }
  setUI('flying');
}
function markPreset() { /* v0.8.9: the preset tab row was removed; S.preset still tracks the current room */ }

// ---------------- information-point camera (auto-fit + orbit / pinch) ----------------
const infoCam = { az: 0.12, el: 0.78, r: 3.6, look: null, look0: null, fov: 56, fitR: 3.6, minR: 1.2, user: false, pinch0: 0, r0: 0, panX: 0, panZ: 0, _k: '' };
function resetInfoCam() { infoCam.user = false; infoCam.look = null; infoCam.look0 = null; infoCam._k = ''; infoCam.pinch0 = 0; infoCam.panX = 0; infoCam.panZ = 0; }
function applyInfoCam() {
  if (!W.info || !W.info.fitCamera) return;
  const portrait = camera.aspect < 1;
  if (!infoCam.fov) infoCam.fov = portrait ? 58 : 42;
  const key = infoCam.az.toFixed(3) + ',' + infoCam.el.toFixed(3) + ',' + camera.aspect.toFixed(3) + ',' + infoCam.fov;
  if (key !== infoCam._k || !infoCam.look0) {
    const fit = W.info.fitCamera(camera.aspect, { az: infoCam.az, el: infoCam.el, fov: infoCam.fov, asOpen: true });
    infoCam.fitR = fit.r;
    infoCam.look0 = fit.look.clone();
    infoCam._k = key;
    if (!infoCam.user) { infoCam.r = fit.r; infoCam.panX = 0; infoCam.panZ = 0; }
  }
  const fitR = infoCam.fitR || 3.6;
  // Pinch/wheel may go ~3.8× closer than auto-fit, or out to 2.4×.
  const minR = Math.max(fitR / 3.8, 1.2);
  const maxR = fitR * 2.4;
  infoCam.minR = minR;
  infoCam.r = THREE.MathUtils.clamp(infoCam.r, minR, maxR);
  const zoomIn = THREE.MathUtils.clamp((fitR - infoCam.r) / Math.max(fitR * 0.75, 0.2), 0, 1);
  const panLim = 0.22 + 1.75 * zoomIn;
  infoCam.panX = THREE.MathUtils.clamp(infoCam.panX, -panLim, panLim);
  infoCam.panZ = THREE.MathUtils.clamp(infoCam.panZ, -panLim, panLim);
  const look = infoCam.look0.clone();
  look.x += infoCam.panX;
  look.z += infoCam.panZ;
  infoCam.look = look;
  const zoom = fitR / Math.max(infoCam.r, 0.05);
  let worldMul = 1;
  if (zoom > 1) {
    const apparent = THREE.MathUtils.clamp(Math.pow(zoom, 0.4), 1, 1.65);
    worldMul = apparent / zoom;
  }
  W.info.labelWorldMul = worldMul;
  const { az, el, r } = infoCam;
  const pos = new THREE.Vector3(
    look.x + Math.sin(az) * Math.cos(el) * r,
    look.y + Math.sin(el) * r,
    look.z + Math.cos(az) * Math.cos(el) * r,
  );
  camera.position.copy(pos);
  camera.lookAt(look);
  if (Math.abs(camera.fov - infoCam.fov) > 0.05) { camera.fov = infoCam.fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld(true);
}

// ---------------- zoom ("magnifying glass") ----------------
function zoomPose(id, vi = 0) {
  if (id === 'rhpart' && W.rhHall.selected()) { const p = W.rhHall.pose((S.saved || camera).pos || camera.position, camera.aspect < 1); return { pos: p.pos, quat: lookQuat(p.pos, p.look), fov: p.fov }; }   // v0.9.12: a tapped beam, joint or foundation part
  if (W.houseChain && (id === 'hall' || (ITEMS[id] && ITEMS[id].chain))) {   // v0.9.12: frame the station beside / above the card
    const v = W.items[id].views[0], p = camera.aspect < 1, fov = p ? 60 : 45, tv = Math.tan(fov * Math.PI / 360), th = tv * camera.aspect;
    const d = Math.max(v.size.w * (p ? 1.15 : 1.3) / (2 * th), v.size.h * (p ? 1.9 : 1.25) / (2 * tv), 2);
    if (id === 'hall') { const dd = p ? 10.4 : 8, lk = v.center.clone(); lk.y -= p ? 2.6 : 0.9; if (!p) lk.x += 1.4; const ps = new THREE.Vector3(v.center.x, 2.2, v.center.z + dd); return { pos: ps, quat: lookQuat(ps, lk), fov: p ? 64 : 50 }; }
    const look = v.center.clone(); if (p) look.y -= d * tv * 0.42; else look.add(new THREE.Vector3(v.normal.z, 0, -v.normal.x).multiplyScalar(d * th * 0.35));
    const pos = look.clone().addScaledVector(v.normal, d); pos.y = Math.max(1.2, Math.min(pos.y, 2.4));
    return { pos, quat: lookQuat(pos, look), fov };
  }
  const it = W.items[id];
  let v = it.views[Math.min(vi ?? 0, it.views.length - 1)];
  if (id === 'info' && W.info && W.info.viewClosed) {
    const a = W.info.openAmt ?? (W.info.open ? 1 : 0);
    const A = W.info.viewClosed, B = W.info.viewOpen, mix = (u, w) => u + (w - u) * a;
    v = {
      center: A.center.clone().lerp(B.center, a),
      normal: A.normal.clone().lerp(B.normal, a).normalize(),
      size: { w: mix(A.size.w, B.size.w), h: mix(A.size.h, B.size.h) },
      sizeP: { w: mix(A.sizeP.w, B.sizeP.w), h: mix(A.sizeP.h, B.sizeP.h) },
      minD: mix(A.minD, B.minD),
    };
  }
  const portrait = camera.aspect < 1;
  const size = portrait ? v.sizeP : v.size; const center = portrait && v.centerP ? v.centerP : v.center;
  const fov = portrait ? 72 : 40, vf = THREE.MathUtils.degToRad(fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  let d = Math.max((size.w * (portrait ? 1.12 : 1.32)) / (2 * Math.tan(hf / 2)), (size.h * (portrait ? 1.7 : 1.4)) / (2 * Math.tan(vf / 2)));
  d = Math.max(d, v.minD ?? 1.4);
  const ZOOM_EYE = 1.75;
  const tableTop = id === 'abundia' || id === 'maquette';
  const horiz = new THREE.Vector3(v.normal.x, 0, v.normal.z);
  if (horiz.lengthSq() < 1e-6) horiz.set(0, 0, 1);
  horiz.normalize();
  let pos, look;
  if (id === 'info' && W.info && W.info.fitCamera) {
    const fit = W.info.fitCamera(camera.aspect, { asOpen: true, az: 0.12, el: portrait ? 0.78 : 0.68, fov: portrait ? 56 : 42 });
    resetInfoCam();
    infoCam.az = fit.az; infoCam.el = fit.el; infoCam.r = fit.r; infoCam.fitR = fit.r;
    infoCam.look0 = fit.look.clone(); infoCam.look = fit.look.clone(); infoCam.fov = fit.fov; infoCam.panX = 0; infoCam.panZ = 0;
    return { pos: fit.pos, quat: lookQuat(fit.pos, fit.look), fov: fit.fov };
  } else if (tableTop) {
    // modest lean over a table, not a crouch
    const py = Math.max(1.25, Math.min(ZOOM_EYE, center.y + Math.max(0.3, v.normal.y) * d * 0.45));
    pos = new THREE.Vector3(center.x + v.normal.x * d, py, center.z + v.normal.z * d);
    look = center.clone();
  } else {
    // people, counters, wall art: stay at standing eye height, only move forward / turn
    pos = new THREE.Vector3(center.x + horiz.x * d, ZOOM_EYE, center.z + horiz.z * d);
    look = new THREE.Vector3(center.x, THREE.MathUtils.clamp(center.y, 1.2, ZOOM_EYE + 0.2), center.z);
  }
  return { pos, quat: lookQuat(pos, look), fov };
}
function cardFill() {
  const u = U();
  if (isDaysId(S.item) && S.item !== 'days') {
    const c = daysCard(S.item, S.lang);
    $('cardTitle').textContent = c.title;
    $('cardText').textContent = c.short;
    $('cardOpen').textContent = c.openLabel + '  ›';
    $('cardOpen').classList.remove('hidden');
    $('cardGuide').classList.add('hidden');
    $('cardBasket').classList.add('hidden');
    $('cardStart').classList.add('hidden');
    $('card').classList.add('daysCard');
    return;
  }
  $('card').classList.remove('daysCard');
  if (S.item === 'rhpart') {
    const c = W.rhHall.text(S.lang); if (!c) return;
    $('cardTitle').textContent = c.title; $('cardText').textContent = c.short;
    $('cardOpen').textContent = u.open + '  ›'; $('cardOpen').classList.remove('hidden');
    $('cardGuide').textContent = u.rhOpen + '  ›'; $('cardGuide').classList.remove('hidden');
    $('cardBasket').classList.add('hidden'); $('cardStart').classList.add('hidden');
    return;
  }
  if (S.item === 'roundhouse') {
    const rh = ITEMS.roundhouse;
    $('cardTitle').textContent = t(rh.title); $('cardText').textContent = t(rh.short);
    $('cardOpen').textContent = u.rhOpen + '  ›'; $('cardGuide').textContent = u.rhDetails + '  ›';
    $('cardOpen').classList.remove('hidden'); $('cardGuide').classList.remove('hidden');
    $('cardBasket').classList.add('hidden'); $('cardStart').classList.add('hidden');
    return;
  }
  if (S.item === 'maquette') {
    const mq = ITEMS.maquette;
    $('cardTitle').textContent = t(mq.title); $('cardText').textContent = t(mq.short);
    $('cardOpen').classList.add('hidden'); $('cardGuide').classList.add('hidden');
    $('cardBasket').classList.add('hidden'); $('cardStart').classList.add('hidden');
    return;
  }
  const it = ITEMS[S.item]; if (!it) return;
  const sel = S.item === 'info' && S.room;
  const stp = ROOM_STEP[sel ? S.room : S.item];   // v0.7.4 house-process step badge
  $('cardTitle').textContent = (sel && stp ? (S.lang === 'pt' ? 'Passo ' : 'Step ') + stp.replace('/', S.lang === 'pt' ? ' de ' : ' of ') + ' · ' : '') + (sel ? t(ROOMS[S.room]) : t(it.title));
  const line = sel && ROOM_LINE && ROOM_LINE[S.room] ? t(ROOM_LINE[S.room]) : '';
  $('cardText').textContent = sel ? line : (S.item === 'info' ? u.tapRoom : t(it.short));
  if (sel) {
    $('cardOpen').textContent = u.infoGo; $('cardGuide').textContent = u.infoWalk;
    $('cardOpen').classList.remove('hidden'); $('cardGuide').classList.remove('hidden');
  } else {
    $('cardOpen').textContent = u.open + '  ›'; $('cardGuide').textContent = u.guide + '  →';
    $('cardGuide').classList.add('hidden');
    $('cardOpen').classList.toggle('hidden', S.item === 'info');
  }
  const pl = isPlant(S.item); $('cardBasket').classList.toggle('hidden', !pl); if (pl) $('cardBasket').textContent = basketLabel(S.item);
  const st = STORY_ITEMS.includes(S.item);
  $('cardStart').classList.toggle('hidden', !st); if (st) { const ok = !!STORIES[S.item]; $('cardStart').textContent = ok ? '▶  ' + u.start : u.soon; $('cardStart').classList.toggle('disabled', !ok); }
}
function zoomTo(id, vi = 0) {
  if (id === 'board') { openBoard(); return; }   // v0.8.7: the info post outside opens the info board
  if (!S.saved) S.saved = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  S.item = id; S.view = vi; if (id !== 'info') selectRoom(null); if (id !== 'rhpart' && W.rhHall.clear) W.rhHall.clear();
  if (id === 'info') {
    openInfo();
    speakHook('journey-03-info', S.lang);
  } else {
    closeInfoUi();
    cardFill(); $('card').classList.remove('hidden');
    if (String(id).startsWith('plant_')) speakPlantHook(id, S.lang);
    else speakRoomIntro(id === 'nursery' ? 'nursery' : id, S.lang, { ui: 'zoom' });
  }
  let amt;
  if (id === 'info' && W.info) { amt = W.info.openAmt; W.info.openAmt = 1; }
  const p = zoomPose(id, vi);
  document.body.classList.toggle('noLens', !!(ITEMS[id] && ITEMS[id].chain) || id === 'rhpart' || id === 'hall');   // v0.9.12: no ring over the stations or the tapped part
  if (amt != null) W.info.openAmt = amt;
  document.body.classList.add('zoom'); document.body.classList.toggle('infoZoom', id === 'info'); hideHelp();
  if (id === 'reception') W.rec.nod = 1.2; if (id === 'workshop') W.shop.hit = 2.4;
  fly(p.pos, p.quat, p.fov, 0.9, () => setUI('zoom'));
  updateChrome();
}
function exitZoom() {
  if (!S.saved) { setUI('free'); return; }
  const s = S.saved; closeCard();
  fly(s.pos, s.quat, s.fov, 0.8, () => setUI('free'));
}
// information point: select a room box on the model
function selectRoom(key) {
  S.room = key;
  if (W.info && W.info.highlight) W.info.highlight(key);
  if (S.item === 'info') { fillInfoMenu(); cardFill(); }
}

function refreshInfoLabels() {
  if (!W.info || !W.info.setLabels) return;
  const names = {};
  for (const k of INFO_ROOMS) names[k] = t((ROOM_TAG && ROOM_TAG[k]) || ROOMS[k] || k);
  W.info.setLabels(S.lang, names);
}
function fillInfoMenu() {
  const el = $('infoMenuList'); if (!el) return;
  const u = U();
  $('infoMenuTitle').textContent = u.infoChoose;
  $('infoMenuHint').textContent = u.infoHint;
  $('infoMenuClose').setAttribute('aria-label', u.close);
  const groups = [
    { id: 'west', en: 'House process', pt: 'Processo da casa' },
    { id: 'middle', en: 'Nature', pt: 'Natureza' },
    { id: 'east', en: 'Tom', pt: 'Tom' },
    { id: 'yard', en: 'Yard', pt: 'Pátio das máquinas' },
    { id: 'lobby', en: 'Welcome', pt: 'Bem-vindos' },
  ];
  const rooms = INFO_ROOMS.filter((k) => PRESETS[k] && ROOMS[k]);
  const row = (k) => { const on = S.room === k ? ' on' : ''; return `<li class="im-room${on}" data-k="${k}"><b>${esc(t(ROOMS[k]))}</b><div class="im-acts"><button type="button" data-go="${k}">${esc(u.infoGo)}</button><button type="button" data-walk="${k}">${esc(u.infoWalk)}</button></div></li>`; };
  el.innerHTML = groups.map((g) => { const ks = rooms.filter((k) => (ROOM_WING[k] || 'lobby') === g.id); return ks.length ? `<li class="im-wing">${esc(g[S.lang] || g.en)}</li>` + ks.map(row).join('') : ''; }).join('');
}
function openInfo() {
  if (!W.info) return;
  W.info.open = true;
  refreshInfoLabels();
  document.body.classList.add('infoOpen');
  if (!S.room) { if (J.on || J.near) { cardFill(); $('cardText').textContent = U().infoPick; $('card').classList.remove('hidden'); } else $('card').classList.add('hidden'); }
  else { cardFill(); $('card').classList.remove('hidden'); }
}
function closeInfoUi() {
  if (W.info) { W.info.open = false; W.info.highlight && W.info.highlight(null); }
  const m = $('infoMenu'); if (m) m.classList.add('hidden');
  document.body.classList.remove('infoOpen');
  S.room = null;
}
function showFade(on) {
  const el = $('fade'); if (!el) return;
  if (on) { el.hidden = false; el.classList.remove('on'); requestAnimationFrame(() => el.classList.add('on')); }
  else { el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 420); }
}
function teleportPose(P, room) {   // v0.9.10: no cut and no fade - a smooth 1.1 - 2 s magic carpet glide to any pose (info board, room links); was a fade + jump
  if (!P) return;
  closeInfoUi();
  $('card').classList.add('hidden'); document.body.classList.remove('zoom', 'infoZoom');
  const yaw = P.yaw ?? 0, pitch = P.pitch ?? 0;
  const arrive = () => { S.mode = 'walk'; setUI('free'); startBtn(); };
  S.item = null; S.room = null;
  if (S.mode === 'walk' && !F && startGuide(room, P, () => startBtn(), { timed: true })) { S.saved = null; return; }
  // from the outside view, or a spot with no route: eased flight straight to the pose
  S.saved = null; if (room) S.preset = room; markPreset();
  fly(new THREE.Vector3(P.x, EYE, P.z), walkQuat(yaw, pitch), walkFov, 1.6, () => {
    Object.assign(walk, { x: P.x, z: P.z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 }); arrive(); });
}
function teleportTo(room) { const P = PRESETS[room]; if (!P) return; teleportPose(P, room); }
function walkToRoom(room) {
  if (!PRESETS[room]) return;
  const saved = S.saved;
  F = null;
  closeInfoUi();
  $('card').classList.add('hidden');
  S.item = null; S.room = null; document.body.classList.remove('zoom', 'infoZoom');
  if (saved) {   // v0.9.10: the camera is no longer snapped back to the saved spot first; the carpet starts from the current view
    Object.assign(walk, { x: saved.pos.x, z: saved.pos.z, yaw: walk.yaw, yawT: walk.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
  }
  S.saved = saved;
  startGuide(room);
  S.saved = null;
}

// ---------------- panels ----------------
const imgCache = {};
const visSrc = (k) => (imgCache[k] ??= Art[k]().toDataURL('image/jpeg', 0.82));
const textURL = (L) => (L === 'pt' ? 'text/index.html' : 'text/en.html');   // v0.7.7 text version
function blocksHTML(blocks) {
  return blocks.map((b) => {
    if (typeof b === 'string') return `<p>${md(b)}</p>`;
    if (b.textLink) return `<p><a class="textlink" href="${textURL(S.lang)}">${md(b.textLink)}</a></p>`;
    if (b.ul) return `<ul>${b.ul.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`;
    if (b.ol) return `<ol>${b.ol.map((x) => `<li>${md(x)}</li>`).join('')}</ol>`;
    if (b.h) return `<h3>${md(b.h)}</h3>`;
    if (b.img || b.art) { const src = b.img || (imgCache[b.art + S.lang] ??= chainArtURL(b.art, S.lang)); return `<figure class="chainFig"><div class="chainImg"><img src="${src}" alt="${esc(b.cap || '')}" loading="lazy"></div><figcaption class="cap">${esc(b.cap || '')}</figcaption></figure>`; }
    if (b.rh) return `<p><button type="button" class="primary" data-rh="1">${esc(b.rh)}  ›</button></p>`;
    if (b.table) { const h = b.table.head; return `<div class="tblw"><table><thead><tr>${h.map((c) => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    return '';
  }).join('');
}
function visualsHTML(keys) {
  if (!keys || !keys.length) return '';
  const imgs = keys.filter((k) => k !== 'flow' && k !== 'rentDays').map((k) => `<img src="${visSrc(k)}" alt="">`).join('');
  const flow = keys.includes('flow') ? `<div class="flow">${U().flow.map((x) => `<span class="b">${x}</span>`).join('<i>→</i>')}</div>` : '';
  const hm = keys.includes('rentDays') ? `<img src="${visSrc('rentDays')}" alt="" style="max-width:420px"><div class="cap">${U().rentdays}</div>` : '';
  return `<div class="vis">${imgs}</div>${flow}${hm}`;
}
function renderPanel() {
  const body = $('panelBody'), L = S.lang;
  if (S.panel === 'board') { renderBoard(); return; }
  if (S.panel === 'basket') { renderBasket(); $('panelClose').textContent = '✕  ' + U().close; return; }
  if (isDaysId(S.panel)) {
    $('panel').classList.add('daysPanel');
    body.innerHTML = daysPanelHTML(S.panel, L);
    $('panelClose').textContent = '✕  ' + (UI[L] ?? UI.en).close;
    $('panel').scrollTop = 0;
    return;
  }
  $('panel').classList.remove('daysPanel');
  if (S.panel === 'rhpart') {
    const c = W.rhHall.text(S.lang); if (!c) return;
    body.innerHTML = '<p class="cap">' + esc(c.cat) + '</p><h2>' + esc(c.title) + '</h2><p>' + esc(c.short) + '</p>' + c.facts.map((f) => '<p><strong>' + esc(f) + '</strong></p>').join('') + '<h3>' + esc(c.head) + '</h3>' + blocksHTML([{ ul: c.list }]);
    $('panelClose').textContent = '✕  ' + (UI[L] ?? UI.en).close; $('panel').scrollTop = 0; return;
  }
  const it = ITEMS[S.panel]; if (!it) return;
  const bb = isPlant(S.panel) ? `<p class="latin">${esc(it.plant.latin)}</p><button class="primary basketAdd" data-id="${S.panel}">${basketLabel(S.panel)}</button>` : '';
  body.innerHTML = `<h2>${t(it.title)}</h2>${bb}${visualsHTML(it.visuals)}` + it.sections.map((s) => (s.h ? `<h3>${t(s.h)}</h3>` : '') + blocksHTML(s.b[L] ?? s.b.en)).join('') + chainNav(it) + (bb ? `<div style="margin-top:18px">${bb.replace(/<p.*?<\/p>/, '')}</div>` : '');
  $('panelClose').textContent = '✕  ' + (UI[L] ?? UI.en).close; $('panel').scrollTop = 0;
}
function openPanel(kind) { S.panel = kind; renderPanel(); $('panelWrap').classList.remove('hidden'); setUI('panel'); hideHelp(); }
function closePanel() { if (S.panel === 'board') { closeBoard(); return; } $('panelWrap').classList.add('hidden'); S.panel = null; setUI(cards && cards.isOpen() ? 'cards' : S.item ? 'zoom' : 'free'); if (cards && cards.isOpen()) cards.speakCard(); }

// ---------------- v0.3 basket (nursery plants; a request, not a purchase; no prices) ----------------
const isPlant = (id) => !!id && String(id).startsWith('plant_');
function loadBasket() {
  const out = {};
  try {
    const raw = JSON.parse(localStorage.getItem('ds-basket') || '{}');
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw)) { const n = Math.floor(+v); if (isPlant(k) && n > 0) out[k] = n; }
    }
  } catch (e) { /* ignore */ }
  return out;
}
let basket = loadBasket();
const bCount = () => Object.values(basket).reduce((a, q) => a + (q | 0), 0);
const basketLabel = (id) => (basket[id] ? '✓ ' + U().inBasket + ' (' + basket[id] + ')  ＋' : '＋  ' + U().addBasket);
let bView = 'list', orderData = { name: '', contact: '', place: '', way: 'pick', note: '' };
function saveBasket() { try { localStorage.setItem('ds-basket', JSON.stringify(basket)); } catch (e) { /* ignore */ } updateBasketBtn(); }
function updateBasketBtn() { const n = bCount(); $('basketN').textContent = String(n); $('basketN').classList.toggle('hidden', !n); $('basketBtn').setAttribute('aria-label', U().basket + ' (' + n + ')'); $('basketL').textContent = U().basket; }
function addToBasket(id) {
  if (!isPlant(id) || !ITEMS[id]) return basket;
  basket[id] = (basket[id] | 0) + 1;
  saveBasket();
  if (S.item === id) cardFill();
  if (S.panel === id || S.panel === 'basket') renderPanel();
  const b = $('basketBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  return basket;
}
function setQty(id, q) { q = Math.floor(+q); if (!isPlant(id) || q <= 0) delete basket[id]; else basket[id] = q; saveBasket(); if (S.panel) renderPanel(); }
function clearBasket() { for (const k of Object.keys(basket)) delete basket[k]; saveBasket(); if (S.panel === 'basket') renderPanel(); }
function openBasket() { if (S.ui === 'story' || S.ui === 'flying') return; bView = 'list'; S.panelFrom = S.panel; openPanel('basket'); }
function basketLines() { return Object.keys(basket).filter((id) => ITEMS[id]).map((id) => ({ id, name: t(ITEMS[id].title), latin: ITEMS[id].plant.latin, q: basket[id] })); }
function renderBasket() {
  const u = U(), body = $('panelBody'), lines = basketLines();
  if (bView === 'list') {
    body.innerHTML = `<h2>🧺 ${u.basket}</h2>` + (lines.length ? `<ul class="blist">${lines.map((l) => `<li><div><b>${esc(l.name)}</b><i>${esc(l.latin)}</i></div><span class="qty"><button data-q="${l.id}" data-d="-1" aria-label="-">−</button><b>${l.q}</b><button data-q="${l.id}" data-d="1" aria-label="+">＋</button></span><button class="rm" data-rm="${l.id}">${u.remove}</button></li>`).join('')}</ul><button class="primary" id="bOrder">${u.order} / ${S.lang === 'pt' ? 'Order' : 'Encomendar'}</button>` : `<p>${u.basketEmpty}</p>`);
  } else if (bView === 'form') {
    const o = orderData;
    body.innerHTML = `<h2>${u.orderTitle}</h2><button class="linkbtn" id="bBack">${u.backBasket}</button><ul class="blist small">${lines.map((l) => `<li><div><b>${esc(l.name)}</b></div><span>× ${l.q}</span></li>`).join('')}</ul>
      <form id="bForm" class="bform"><label>${u.fName}<input name="name" autocomplete="name" value="${esc(o.name)}"></label><label>${u.fContact}<input name="contact" autocomplete="tel" value="${esc(o.contact)}"></label><label>${u.fPlace}<input name="place" value="${esc(o.place)}"></label>
      <fieldset><legend>${u.fWay}</legend><label class="r"><input type="radio" name="way" value="pick" ${o.way === 'pick' ? 'checked' : ''}> ${u.fPick}</label><label class="r"><input type="radio" name="way" value="deliver" ${o.way === 'deliver' ? 'checked' : ''}> ${u.fDeliver}</label></fieldset>
      <label>${u.fNote}<textarea name="note" rows="3">${esc(o.note)}</textarea></label><p class="err hidden" id="bErr">${u.need}</p><button class="primary" type="submit">${u.prepare}</button></form><p class="cap">${u.reqNote}</p>`;
  } else {
    const o = orderData, way = o.way === 'pick' ? u.fPick : u.fDeliver;
    const txt = `${u.orderTitle} — ${BUILDING_NAME}\n\n${lines.map((l) => `- ${l.name} (${l.latin}) × ${l.q}`).join('\n')}\n\n${u.fName}: ${o.name}\n${u.fContact}: ${o.contact}\n${u.fPlace}: ${o.place}\n${u.fWay}: ${way}\n${o.note ? u.fNote + ': ' + o.note + '\n' : ''}`;
    body.innerHTML = `<h2>✓ ${u.summary}</h2><pre class="summary">${esc(txt)}</pre><p>${u.reqNote}</p><p class="cap">${esc(contactLine(S.lang))}</p>
      <a class="primary" style="display:inline-block;text-decoration:none;text-align:center" href="mailto:${EMAIL}?subject=${encodeURIComponent(u.orderTitle + ' — ' + BUILDING_NAME)}&body=${encodeURIComponent(txt)}">${u.sendMail}</a> <button class="linkbtn" id="bBack">${u.backBasket}</button>`;
  }
}
function chainNav(it) {   // v0.9.12: step through the ten stations from the panel
  if (!it.chain || !W.houseChain) return ''; const st = W.houseChain.stages, a = st[it.chain - 2], b = st[it.chain];
  return '<div class="chainNav">' + (a ? '<button type="button" data-chain="' + a.id + '">‹ ' + esc(t(a.t)) + '</button>' : '<span></span>') + (b ? '<button type="button" data-chain="' + b.id + '">' + esc(t(b.t)) + ' ›</button>' : '') + '</div>';
}
$('panelBody').addEventListener('click', (e) => {
  const fig = e.target.closest('.chainImg'); if (fig) { fig.classList.toggle('big'); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rh) { openRoundhouse(); return; }
  if (b.dataset.chain) { const id = b.dataset.chain; if (S.item) { S.item = id; S.view = 0; cardFill(); const p = zoomPose(id, 0); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); } S.panel = id; renderPanel(); return; }
  if (b.classList.contains('basketAdd')) { addToBasket(b.dataset.id); return; }
  if (b.dataset.q) { setQty(b.dataset.q, (basket[b.dataset.q] || 0) + +b.dataset.d); return; }
  if (b.dataset.rm) { setQty(b.dataset.rm, 0); return; }
  if (b.id === 'bOrder') { bView = 'form'; renderPanel(); $('panel').scrollTop = 0; return; }
  if (b.id === 'bBack') { bView = 'list'; renderPanel(); }
});
$('panelBody').addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target); orderData = { name: (f.get('name') || '').trim(), contact: (f.get('contact') || '').trim(), place: (f.get('place') || '').trim(), way: f.get('way') || 'pick', note: (f.get('note') || '').trim() };
  if (!orderData.name || !orderData.contact) { $('bErr').classList.remove('hidden'); return; } bView = 'done'; renderPanel(); $('panel').scrollTop = 0;
});

// ---------------- v0.3 landing: choose the language on the car park before the entrance ----------------
const landing = { on: !qs.has('lang') && !qs.has('nolanding'), t: 0 };
function landingPose(tt) { const L = W.park.landing; const pos = L.pos.clone(); pos.x += Math.sin(tt * 0.12) * 1.2; return { pos, quat: lookQuat(pos, L.look), fov: camera.aspect < 1 ? 70 : 52 }; }
function showLanding() {
  const el = $('landing'); el.innerHTML = `<div class="lbox"><div class="lname">${esc(BUILDING_NAME)}</div><div class="lslog">${LANGS.map((l) => `<span lang="${l.code}">${esc(SLOGAN[l.code] ?? SLOGAN.en)}</span>`).join('')}</div>
    <div class="lq">${LANGS.map((l) => esc((UI[l.code] ?? UI.en).welcomeQ)).join(' · ')}</div><div class="lbtns">${LANGS.map((l) => `<button data-l="${l.code}" class="primary">${esc(l.label)}</button>`).join('')}</div>
    <div class="lhint">${LANGS.map((l) => esc((UI[l.code] ?? UI.en).enterHint)).join(' · ')}</div>
    <div class="lsub">${esc(OWNER)}</div></div>`;
  el.classList.remove('hidden'); document.body.classList.add('landing'); S.ui = 'landing';
  labelSndChip();
  speakHookQueue(['landing-01-slogan', 'landing-02-sub'], S.lang || 'pt');
  const p = landingPose(0); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); camera.fov = p.fov; camera.updateProjectionMatrix();
}
let landingSlogan = 0, sloganPhase = null, pickAfter = false; const SLOGAN_DELAY = 3000;
// the journey question waits for the slogan to finish (it used to cut it off), then follows in the same ended handler
function pickVoiceAfter() { if (pickAfter && J.pickShown) { pickAfter = false; speakHookQueue(['journey-01-question', 'journey-02-subtitle'], S.lang); } pickAfter = false; }
function chooseLang(code) {
  const changed = code !== S.lang;
  if (changed) stopHook();   // v0.7.9.3: the landing line was in the other language
  S.lang = code; applyLang();
  { // v0.8.4: this tap also goes full screen, which swallowed the start of the slogan. Prime the clip now (unlock + load on the shared
    // element), then start it ~3 s later AND only once it can play through, whichever is later. The chain continues from there.
    stopHook();
    if (!isMuted() && hasSpeech()) {
      const t0 = performance.now(), my = ++landingSlogan; sloganPhase = 'pending'; pickAfter = false;
      primeLine('landing-01-slogan', code).then(() => {
        setTimeout(() => { if (my !== landingSlogan || isMuted()) return; const st = speakState(); if (st.speaking && st.id && st.id !== 'landing-01-slogan') { sloganPhase = null; pickVoiceAfter(); return; }
          sloganPhase = 'playing'; speakHook('landing-01-slogan', code, { onend: () => { sloganPhase = null; pickVoiceAfter(); } }); }, Math.max(0, SLOGAN_DELAY - (performance.now() - t0)));
      });
    }
  } $('landing').classList.add('hidden'); document.body.classList.remove('landing'); landing.on = false;
  labelSndChip();
  const H = heroPose();
  const look0 = (W.park && W.park.landing && W.park.landing.look) ? W.park.landing.look.clone() : camera.position.clone().add(new THREE.Vector3(0, 0, -20));
  F = {
    p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov,
    p1: H.pos.clone(), q1: walkQuat(H.yaw, H.pitch), f1: H.fov,
    look0, look1: H.look.clone(), t: 0, dur: 5, t0: performance.now(),
    cb: () => {
      Object.assign(walk, { x: H.x, z: H.z, yaw: H.yaw, yawT: H.yaw, pitch: H.pitch, pitchT: H.pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
      camera.position.set(H.x, EYE, H.z);
      camera.quaternion.copy(walkQuat(H.yaw, H.pitch));
      camera.fov = walkFov; camera.updateProjectionMatrix();
      S.mode = 'walk'; setUI('free');
      showJourneyPick();
    },
  };
  S.ui = 'flying';
}
// v0.9.4: the landing promises 'Tap a language to enter with sound', so a language tap turns sound on (it stayed silent if sound was saved off)
$('landing').addEventListener('click', (e) => { const b = e.target.closest('button[data-l]'); if (b) { goFull(); stopHook(); if (isMuted()) { setMuted(false); labelSpeak(); labelSetSpeak(); labelTapHear(); } armSpeak(); chooseLang(b.dataset.l); setTimeout(iosHint, 6000); } });   // v0.8.4: full screen inside the same tap

// ---------------- language ----------------
function applyLang() {
  const L = S.lang, u = (UI[L] ?? UI.en); document.documentElement.lang = L; localStorage.setItem('ds-lang', L);
  if (!$('lang').children.length) $('lang').innerHTML = LANGS.map((l) => `<button data-l="${l.code}">${l.code.toUpperCase()}</button>`).join('');
  document.querySelectorAll('#lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === L));
  updateBasketBtn();
  $('brandName').textContent = BUILDING_NAME; $('brandSub').textContent = u.brand + ' · Ingo Diederich · ' + (L === 'pt' ? 'rascunho' : 'draft');   // v0.7.9: name on the walls, no '(Tom)'
  document.title = BUILDING_NAME + ' — ' + u.brand;
  $('brandBoardL').textContent = u.boardBadge; $('brandBoard').setAttribute('aria-label', u.boardBtn);   // v0.8.9: the top tab row is gone; the Info board tab is built into the title card
  $('foot').innerHTML = `${esc(OWNER)} · <a href="tel:${PHONE.replace(/\s/g, '')}">${esc(PHONE)}</a> · <a href="mailto:${EMAIL}">${esc(EMAIL)}</a> · <a href="${textURL(L)}">${L === 'pt' ? 'Versão em texto' : 'Text version'}</a>`;
  W.langApply(L); Object.values(STORIES).forEach((x) => x.setLang(L));
  $('sSkip').textContent = u.skip; $('sReplay').textContent = u.replay; $('sPause').textContent = SP.paused ? u.resume : u.pause; labelSpeak(); labelTapHear(); labelPlayLine();
  updateChrome(); syncFsButton();
  refreshInfoLabels(); if (S.item) { cardFill(); if (S.room) selectRoom(S.room); } if (S.panel) renderPanel();
  if (S.ui === 'story') showCaption(); startBtn();
  if (typeof jLabels === 'function') jLabels(); if (typeof cards !== 'undefined' && cards) cards.setLang(); if (typeof daysSite !== 'undefined' && daysSite) daysSite.setLang();
  if (!$('help').classList.contains('hidden')) $('help').textContent = isTouch ? u.helpTouch : u.help;
  if (typeof rhOpen !== 'undefined' && rhOpen) { rhLabel(); try { $('rhFrame').contentWindow.postMessage({ rh: 'lang', lang: L }, location.origin); } catch (e) { /* ignore */ } }
  if (typeof photoView !== 'undefined') photoView.labels();
  if ($('badge')) $('badge').textContent = 'v' + APP_VERSION + ' · ' + (L === 'pt' ? 'rascunho' : 'draft');   // v0.8.9: 'draft' in EN, 'rascunho' in PT (was stuck on the startup language)
}
function updateChrome() {
  const u = U();
  $('btnMode').textContent = S.mode === 'walk' ? u.orbit : u.walk;
  $('btnQuality').textContent = '⚙  ' + u.settings;
  $('btnQuality').setAttribute('aria-label', u.settings);
  $('btnQuality').setAttribute('aria-expanded', !$('settings').classList.contains('hidden'));
  $('setQualityL').textContent = u.quality;
  $('setQuality').textContent = quality === 'fast' ? u.fast : quality === 'presentation' ? (u.presentation || 'Presentation') : u.smooth;
  $('setSensL').textContent = u.sensitivity;
  setSens(sens);
  $('setWalkL').textContent = u.walkSpeed;
  setWalkMul(walkMul);
  labelSetSpeak(); labelTapHear(); labelSndChip();
  $('joy').classList.toggle('hidden', !(isTouch && S.mode === 'walk' && (S.ui === 'free' || S.ui === 'guide')));
}
let compSamples = null;
function applyTier() {
  TS = quality === 'presentation' ? TIERS.high : TIERS[TIER];
  curPR = Math.min(window.devicePixelRatio || 1, TS.maxPR);
  if (quality === 'presentation') bloomOff = false;
  if (lod) lod.setDist(TS.lod);
  if (quality !== 'fast' && compSamples !== TS.samples) {
    const want = TS.samples;
    makeComposer(renderer, W.scene, camera, { samples: want }).then((c) => { if (comp) { comp.renderTarget1.dispose(); comp.renderTarget2.dispose(); } comp = c; compSamples = want; resize(); }).catch((e) => console.warn('bloom off', e.message));
  }
}
function setQuality(q) { quality = ['fast', 'presentation'].includes(q) ? q : 'smooth'; applyTier(); try { localStorage.setItem('ds-quality', quality); } catch (e) { /* ignore */ } if (W.setQuality) W.setQuality(quality); resize(); updateChrome(); }
function toggleSettings(force) {
  const el = $('settings'); const open = force === true || (force !== false && el.classList.contains('hidden'));
  el.classList.toggle('hidden', !open);
  $('btnQuality').setAttribute('aria-expanded', open ? 'true' : 'false');
}
let helpTimer = 0;
function showHelp() { if (localStorage.getItem('ds-help') && !qs.has('help')) return; $('help').textContent = isTouch ? U().helpTouch : U().help; $('help').classList.remove('hidden'); helpTimer = setTimeout(hideHelp, 9000); }
function hideHelp() { $('help').classList.add('hidden'); clearTimeout(helpTimer); try { localStorage.setItem('ds-help', '1'); } catch (e) { /* ignore */ } }

// ---------------- process stories ("Start the process") ----------------
const STORY_ITEMS = ['hall', 'design', 'animation', 'planning', 'websites', 'platform', 'rental', 'abundia', 'days', 'workshop', 'work', 'solar', 'forge'];
// v0.7.2: stories are built where their room was designed, then moved with the room (data/rooms/<id>.json "xf")
function placeStory(id, make) {
  const xf = ROOM_XF[id]; if (!isXf(xf)) return make();
  const s0 = W.scene.children.length, st = make();
  W.scene.children.slice(s0).forEach((o) => xfObject(xf, o));
  return STORY_PATH_WORLD.has(id) ? xfStoryPath(xf, st) : st;
}
// v0.7.8: the house-process hall story = the Roundhouse project building itself (js/rooms/roundhouse-build.js); captions + voice ids in data/rooms/hall.json
const story = W.rhHall; story.caps = (DATA_ROOMS.find((r) => r.id === 'hall') || {}).story || [];
// v0.8.5 (AP-16): the hall's Start button runs the guided tour; it ends at the drawing board and enters the 3D model after a countdown
const tour = createHouseTour(story, { platform: 0.55 }); tour.caps = (DATA_ROOMS.find((r) => r.id === 'hall') || {}).tourStory || [];
let enterCD = null;
function cancelEnter() { if (enterCD) { clearInterval(enterCD.iv); enterCD.el.remove(); enterCD = null; } }
function enterCountdown() {
  cancelEnter(); const u = U(); const el = document.createElement('div'); el.id = 'enterRh'; el.className = 'enterRh';
  el.innerHTML = '<span class="cdTxt"></span><button type="button" class="pill small" id="enterStay"></button>';
  document.body.appendChild(el); let n = 4;
  const draw = () => { el.querySelector('.cdTxt').textContent = u.enterIn + ' ' + n + '…'; el.querySelector('button').textContent = u.stay; };
  draw(); el.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); cancelEnter(); });
  enterCD = { el, iv: setInterval(() => { n--; if (n <= 0) { cancelEnter(); if (S.ui === 'free' || S.ui === 'flying') openRoundhouse(); } else draw(); }, 1000) };
}
tour.onEnd = enterCountdown;
const STORIES = { hall: tour, design: tour, animation: placeStory('animation', () => createAnimationStory(W)), planning: placeStory('planning', () => createPlanningStory(W)), rental: placeStory('rental', () => createRentalStory(W)), abundia: placeStory('abundia', () => createAbundiaStory(W)), days: placeStory('days', () => createDaysStory(W)), work: placeStory('work', () => createWorkStory(W)) };   // other rooms: "coming soon" (not built yet)
// v0.8.0: the welded solar frame builds itself (js/rooms/solar-frame.js); captions + voice ids in data/rooms/workshop.json "solarStory"
W.solar.caps = (DATA_ROOMS.find((r) => r.id === 'workshop') || {}).solarStory || []; STORIES.solar = W.solar;
// v0.8.8: the Aperto Platform room has its own guided presentation (two chapters); captions + voice ids in data/rooms/platform.json
STORIES.websites = createWebStory(W); STORIES.websites.caps = (DATA_ROOMS.find((r) => r.id === 'websites') || {}).webStory || [];   // v0.9.3 draft: plays on the big wall screen
STORIES.platform = createPlatformStory(W); STORIES.platform.caps = (DATA_ROOMS.find((r) => r.id === 'platform') || {}).platformStory || [];
// v0.8.2: the traditional forge (js/rooms/forge.js): a bar heats, is hammered on the anvil and becomes a sprocket; captions + voice ids in "forgeStory"
W.forge.caps = (DATA_ROOMS.find((r) => r.id === 'workshop') || {}).forgeStory || []; STORIES.forge = W.forge; STORIES.workshop = W.forge;   // v0.8.4
const curS = () => STORIES[SP.cur] || story;
const SP = { T: 0, paused: false, saved: null, cur: null };
const capNow = () => { let c = null; for (const b of curS().caps) if (SP.T >= b.t) c = b; return c; };
function speakButtonText() {
  const u = U(), on = !isMuted() && hasSpeech();
  // v0.9.3 draft: the button shows the STATE (🔊 Sound on / 🔇 Sound off, tap to turn on), not the action
  return { on, text: (on ? '🔊  ' : '🔇  ') + (on ? u.soundOn : u.soundOffTap), label: on ? u.soundOn : u.soundOffTap };
}
function labelSpeak() {
  const b = $('sSpeak'); if (!b) return;
  const { on, text, label } = speakButtonText();
  b.textContent = text;
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.setAttribute('aria-label', label);
  b.classList.toggle('on', on);
}
// v0.9.3 draft: "Sound is off" chip on the landing and the start page. Only shown when sound is OFF (saved ds-speak='0').
// A tap turns sound on, like the toggle. Nothing here changes the saved setting by itself.
function labelSndChip() {
  const b = $('sndOffChip'); if (!b) return;
  const off = isMuted() || !hasSpeech();
  const onLanding = document.body.classList.contains('landing');
  const where = onLanding || document.body.classList.contains('journeyPick');
  const show = off && where;
  if (onLanding) {   // landing shows both languages
    b.textContent = '🔇  ' + UI.pt.soundOffChip + ' · ' + UI.en.soundOffChip;
    b.setAttribute('aria-label', UI.pt.soundOffTap + ' · ' + UI.en.soundOffTap);
  } else {
    const u = U(); b.textContent = '🔇  ' + u.soundOffTap; b.setAttribute('aria-label', u.soundOffTap);   // v0.9.4: say that a tap turns it on
  }
  b.classList.toggle('hidden', !show); b.hidden = !show;
  b.classList.toggle('onLanding', onLanding);
  // start page: move the chip into the bottom card; landing: back to the page (top centre)
  const host = onLanding ? document.body : document.querySelector('#journeyPick .jbox');
  if (host && b.parentElement !== host) { if (onLanding) host.appendChild(b); else host.insertBefore(b, host.firstChild); }
}
function labelSetSpeak() {
  const b = $('setSpeak'); if (!b) return;
  const u = U(), on = !isMuted() && hasSpeech();
  const text = (on ? '🔊  ' : '🔇  ') + (on ? u.soundOn : u.soundOffTap);   // v0.7.9.3: Settings shows the state; v0.9.3 draft: off adds "tap to turn on"
  b.textContent = text;
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.setAttribute('aria-label', text);
  b.title = text;
  b.classList.toggle('on', on);
}
// v0.7.9.3: round ▶ / ❚❚ / ⟲ buttons (story caption, floating for hooks, 365 cards)
function labelPlayLine() {
  const u = U(), st = speakState(), ls = st.line;
  const icon = ls === 'playing' ? '❚❚' : ls === 'ended' ? '⟲' : '▶';
  const label = ls === 'playing' ? u.playPause : ls === 'paused' ? u.playResume : ls === 'ended' ? u.playAgain : u.playLine;
  document.querySelectorAll('.playLine').forEach((b) => {
    if (b.textContent !== icon) b.textContent = icon;
    b.setAttribute('aria-label', label); b.title = label; b.dataset.state = ls;
    b.classList.toggle('playing', ls === 'playing');
  });
  const recover = !isMuted() && isBlocked() && st.hasLine;
  document.querySelectorAll('.playLine').forEach((b) => { b.classList.toggle('hidden', !recover); b.hidden = !recover; });
  const h = $('playHook'); if (h) h.classList.toggle('hidden', !(recover && st.hookLine));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.playLine'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  togglePlayLine(); labelPlayLine(); labelTapHear();
}, true);
function labelTapHear() {
  const b = $('tapHear'); if (!b) return;
  // v0.8.3: the pill is recovery only — play() rejected or a stalled/error line, never a per-step prompt
  const need = !isMuted() && isBlocked();
  const text = U().tapHear || 'Tap to hear 🔊';
  b.textContent = text;
  b.setAttribute('aria-label', text);
  b.classList.toggle('hidden', !need);
  b.hidden = !need;
}
function showCaption() {
  const c = capNow(); const txt = c ? (c[S.lang] || c.en || '') : '';
  const changed = $('caption').textContent !== txt;
  $('caption').textContent = txt; $('caption').classList.toggle('hidden', !txt);
  $('caption').classList.toggle('ptdraft', !!(txt && S.lang === 'pt' && c && c.draftPT !== false));
  $('sPause').textContent = SP.paused ? U().resume : U().pause;
  labelSpeak(); labelTapHear();
  if (S.ui !== 'story') return;
  if (SP.paused) { pauseSpeak(); return; }
  if (!txt) return;
  if (c && c.voice === false) { if (changed) stopSpeak(); return; }   // v0.9.4 draft: caption-only step (new words, no clip yet): stay silent, never play an old clip
  if (changed) {
    const caps = curS().caps || [];
    const i = caps.indexOf(c);
    const line = c && c.id ? { id: c.id } : (i >= 0 ? storyLine(SP.cur, i) : null);
    const st = speakState();
    const playingIdx = caps.findIndex((x) => x && x.id && x.id === st.id);
    // Voice may already be on a later step (ended handler jumped ahead). Do not rewind.
    if (playingIdx >= 0 && i >= 0 && playingIdx > i) {
      const ahead = caps[playingIdx];
      if (ahead && ahead.t != null && SP.T < ahead.t) SP.T = ahead.t;
      return;
    }
    const already = line && line.id && st.id === line.id && (st.speaking || st.source === 'file');
    if (!already) speak(txt, S.lang, { id: line && line.id });
  } else resumeSpeak();
}
// v0.8.3: when a story line ends, start the NEXT caption's clip in that ended turn (same element, no await)
setNextLineProvider(() => {
  if (S.ui !== 'story' || SP.paused || isMuted()) return null;
  const caps = curS().caps || [];
  const curTxt = $('caption').textContent;
  let i = -1;
  caps.forEach((c, k) => { if ((c[S.lang] || c.en || '') === curTxt) i = k; });
  const n = caps[i + 1]; if (!n || n.voice === false) return null;   // v0.9.4 draft: a caption-only step waits for its own time (no jump ahead)
  const txt = n[S.lang] || n.en || ''; if (!txt) return null;
  // Keep the story clock with the voice chain so showCaption does not rewind the clip.
  if (n.t != null && SP.T < n.t) SP.T = n.t;
  $('caption').textContent = txt;
  $('caption').classList.toggle('hidden', !txt);
  $('caption').classList.toggle('ptdraft', !!(txt && S.lang === 'pt' && n.draftPT !== false));
  const line = n.id ? { id: n.id } : storyLine(SP.cur, i + 1);
  const L = S.lang === 'en' ? 'en' : 'pt';
  const clean = sanitizeSpeak(String(txt).replace(/\s+/g, ' ').trim(), L);
  return { text: clean, clean, lang: L, id: line && line.id, opts: { id: line && line.id } };
});
const nearForge = () => camera.position.x > 15.6 && camera.position.x < 21 && camera.position.z > -22 && camera.position.z < -13;
const nearSolar = () => camera.position.x > 9.4 && camera.position.x < 15.0 && camera.position.z > -21.2 && camera.position.z < -12.2;
function startBtn() {
  const b = $('btnStart'), u = U(); const z = S.mode === 'walk' && S.ui === 'free' ? zoneAt(camera.position.x, camera.position.z) : null;
  let id = z && STORY_ITEMS.includes(z.id) ? z.id : null;
  // v0.8.4: in the metalwork room the floating button runs the forge story (camera starts at the fire), except beside the solar frame
  if (id === 'workshop') id = nearSolar() && !nearForge() ? 'solar' : 'forge';
  b.classList.toggle('hidden', !id); if (id) { const ok = !!STORIES[id]; b.textContent = ok ? '▶  ' + (id === 'hall' || id === 'design' ? u.tour : u.start) : u.soon; b.classList.toggle('disabled', !ok); b.dataset.id = id; }
  const d = $('btnRhDetails'); if (d) { const show = !!(z && z.id === 'hall'); d.classList.toggle('hidden', !show); if (show) d.textContent = u.rhDetails; }
}
function startStory(id) {
  if (id === 'workshop') id = 'forge';   // v0.8.4: the workshop card / button = the forge story (the old table-top demo is retired)
  if (!STORIES[id] || (S.ui !== 'free' && S.ui !== 'zoom')) return;
  stopHook();
  armSpeak();
  const was = S.ui === 'zoom' && S.saved ? S.saved : { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  SP.saved = { pos: was.pos.clone(), quat: was.quat.clone(), fov: was.fov }; SP.from = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  SP.orig = SP.saved; cancelEnter();
  if (STORIES[id] && STORIES[id].endPose) { const e = STORIES[id].endPose(); SP.saved = { pos: e.pos, quat: lookQuat(e.pos, e.look), fov: walkFov, walkTo: e }; }
  if (S.ui === 'zoom') closeCard();
  F = null; SP.T = 0; SP.paused = false; SP.scrub = null; SP.cur = id;
  const cs0 = STORIES[id];
  if (cs0 && typeof cs0.setTiming === 'function') cs0.setTiming({ voice: !isMuted() && hasSpeech(), lang: S.lang, caps: cs0.caps });
  prefetchIds((cs0.caps || []).filter((c) => c && c.voice !== false).map((c) => c && c.id), S.lang);
  hideHelp(); setUI('story'); showCaption(); curS().apply(0.001);
  for (const k in W.items) (W.items[k].markers || []).forEach((s) => { s.visible = false; });
}
function endStory(skip) {
  stopSpeak(); const cs = curS(); if (cs) { cs.apply((cs.timing && cs.timing.dur) || cs.dur); cs.end && cs.end(skip); } SP.cur = null; $('caption').classList.add('hidden');
  const s = skip && SP.saved && SP.saved.walkTo && SP.orig ? SP.orig : SP.saved;
  if (!s || !s.pos) { setUI('free'); return; }
  fly(s.pos, s.quat, s.fov, skip ? 0.9 : 0.5, () => {
    if (s.walkTo) { const e = s.walkTo, yaw = Math.atan2(-(e.look.x - e.pos.x), -(e.look.z - e.pos.z)), pitch = Math.atan2(e.look.y - e.pos.y, Math.hypot(e.look.x - e.pos.x, e.look.z - e.pos.z)); Object.assign(walk, { x: e.pos.x, z: e.pos.z, yaw, yawT: yaw, pitch, pitchT: pitch, vx: 0, vz: 0, ux: 0, uz: 0 }); S.mode = 'walk'; }
    setUI('free'); camera.fov = s.fov; camera.updateProjectionMatrix(); });
}
function stepStory(dt) {
  if (SP.scrub) {
    SP.scrub.t += dt;
    const k = sm(Math.min(1, SP.scrub.t / (SP.scrub.dur || 0.85)));
    SP.T = SP.scrub.from + (SP.scrub.to - SP.scrub.from) * k;
    if (k >= 1) { SP.T = SP.scrub.to; SP.scrub = null; $('caption').textContent = ''; showCaption(); }
  } else if (!SP.paused) SP.T += dt;
  const cs = curS(), D = cs.dur;
  if (SP.T >= D) { endStory(false); return; }
  const T = SP.T; cs.apply(T);
  const P = cs.path(T), q = lookQuat(P.pos, P.look);
  const bIn = sm(T / 1.6), bOut = sm((T - (D - 2.0)) / 2.0);
  let pos = P.pos.clone(), qq = q.clone(), fov = camera.aspect < 1 ? Math.min(100, P.fov * 1.8) : P.fov;
  const fr = SP.from; pos.lerpVectors(fr.pos, pos, bIn); qq.slerpQuaternions(fr.quat, q, bIn); fov = fr.fov + (fov - fr.fov) * bIn;
  if (bOut > 0 && !cs.holdEnd) { const sv = SP.saved; pos.lerp(sv.pos, bOut); qq.slerp(sv.quat, bOut); fov += (sv.fov - fov) * bOut; }   // v0.9.4 draft: stories with holdEnd keep their own framing to the end (no pull-back blend)
  camera.position.copy(pos); camera.quaternion.copy(qq); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const c = capNow(); if (c && c[S.lang] !== $('caption').textContent) showCaption();
}

// ---------------- "Guide me": automatic walk to a room along a path-found route ----------------
let G = null, trail = null; const GRID = { c: 0.3, x0: -26, z0: -46, nx: 0, nz: 0, blocked: null };
function buildGrid() {
  if (GRID.blocked) return; GRID.nx = Math.ceil((52 - GRID.x0) / GRID.c) + 1; GRID.nz = Math.ceil((18 - GRID.z0) / GRID.c) + 1; GRID.blocked = new Uint8Array(GRID.nx * GRID.nz);
  const R2 = (RADIUS + 0.04) * (RADIUS + 0.04);
  for (const c of W.colliders) { if (c.door) continue; const i0 = Math.max(0, Math.floor((c.x0 - RADIUS - GRID.x0) / GRID.c)), i1 = Math.min(GRID.nx - 1, Math.ceil((c.x1 + RADIUS - GRID.x0) / GRID.c)), j0 = Math.max(0, Math.floor((c.z0 - RADIUS - GRID.z0) / GRID.c)), j1 = Math.min(GRID.nz - 1, Math.ceil((c.z1 + RADIUS - GRID.z0) / GRID.c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = GRID.x0 + i * GRID.c, z = GRID.z0 + j * GRID.c, dx = x - Math.max(c.x0, Math.min(x, c.x1)), dz = z - Math.max(c.z0, Math.min(z, c.z1)); if (dx * dx + dz * dz < R2) GRID.blocked[j * GRID.nx + i] = 1; } }
}
function findPath(ax, az, bx, bz) {
  buildGrid(); const { c, x0, z0, nx, nz, blocked } = GRID; const idx = (x, z) => Math.round((z - z0) / c) * nx + Math.round((x - x0) / c);
  const nearestFree = (x, z) => { let i = idx(x, z); if (!blocked[i]) return i; for (let r = 1; r < 14; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const k = i + dj * nx + di; if (k >= 0 && k < blocked.length && !blocked[k]) return k; } return i; };
  const s = nearestFree(ax, az), e = nearestFree(bx, bz);
  if (!(s >= 0 && s < blocked.length && e >= 0 && e < blocked.length)) return null;   // v0.9.10: a start or goal outside the walk grid (car park) used to loop forever in the path rebuild
  const prev = new Int32Array(blocked.length).fill(-1), dist = new Float32Array(blocked.length).fill(1e9);
  const hq = [[0, s]]; dist[s] = 0; const h = (k) => Math.hypot((k % nx) - (e % nx), Math.floor(k / nx) - Math.floor(e / nx));
  // A* with a simple binary-less open list (grid is small enough)
  const open = new Map([[s, h(s)]]);
  while (open.size) { let bk = -1, bf = 1e18; for (const [k, f] of open) if (f < bf) { bf = f; bk = k; } open.delete(bk); if (bk === e) break;
    const bi = bk % nx, bj = Math.floor(bk / nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = bi + di, nj = bj + dj; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue; const nk = nj * nx + ni; if (blocked[nk]) continue; if (di && dj && (blocked[bj * nx + ni] || blocked[nj * nx + bi])) continue; const nd = dist[bk] + (di && dj ? 1.414 : 1); if (nd < dist[nk]) { dist[nk] = nd; prev[nk] = bk; open.set(nk, nd + h(nk)); } } }
  if (prev[e] < 0 && s !== e) return null; const pts = []; for (let k = e; k !== -1; k = prev[k]) pts.push(new THREE.Vector3(x0 + (k % nx) * c, 0, z0 + Math.floor(k / nx) * c)); pts.reverse();
  // string-pull: drop points while the straight line stays free
  const free = (a, b) => { const n = Math.ceil(a.distanceTo(b) / (c * 0.5)); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); if (blocked[idx(p.x, p.z)]) return false; } return true; };
  const out = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !free(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } return out;
}

function softenRoute(route, r = 0.55) {
  if (route.length < 3) return route.map((p) => p.clone());
  const out = [route[0].clone()];
  for (let i = 1; i < route.length - 1; i++) {
    const a = route[i - 1], b = route[i], c = route[i + 1];
    const d0 = a.distanceTo(b), d1 = b.distanceTo(c);
    const cut = Math.min(r, d0 * 0.4, d1 * 0.4);
    if (cut > 0.1) { out.push(b.clone().lerp(a, cut / d0)); out.push(b.clone()); out.push(b.clone().lerp(c, cut / d1)); }
    else out.push(b.clone());
  }
  out.push(route[route.length - 1].clone());
  return out;
}
function makeCarpet(route) {
  const pts = [];
  for (const p of route) { const v = p.clone().setY(0); if (!pts.length || pts[pts.length - 1].distanceTo(v) > 0.06) pts.push(v); }
  if (pts.length < 2) return null;
  if (pts.length === 2) {
    const tot = pts[0].distanceTo(pts[1]);
    return { tot, at(d) { const u = tot < 1e-6 ? 1 : THREE.MathUtils.clamp(d / tot, 0, 1); const p = pts[0].clone().lerp(pts[1], u); const t = pts[1].clone().sub(pts[0]); if (t.lengthSq() > 1e-8) t.normalize(); else t.set(0, 0, -1); return { p, t }; } };
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.25);
  curve.arcLengthDivisions = Math.max(80, Math.ceil(curve.getLength() * 10));
  const tot = curve.getLength();
  return { tot, at(d) { const u = THREE.MathUtils.clamp(d / Math.max(tot, 1e-6), 0, 1); return { p: curve.getPointAt(u), t: curve.getTangentAt(u) }; } };
}
function carpetSpeed(d, tot, cruise = CARPET_CRUISE) {
  const ain = Math.min(4.5, tot * 0.25), aout = Math.min(5.5, tot * 0.25);   // v0.9.10: longer ease at the faster cruise (was 2.8 / 3.2 m)
  if (d <= 0) return cruise * 0.08;
  if (d < ain) { const t = d / ain, e = t * t * (3 - 2 * t); return cruise * (0.08 + 0.92 * e); }
  if (d > tot - aout) { const t = THREE.MathUtils.clamp((tot - d) / aout, 0, 1), e = t * t * (3 - 2 * t); return cruise * Math.max(0.06, e); }
  return cruise;
}
// v0.9.10 magic carpet glide: a jump to another place (info board, room links) now travels along the walking route in 1.1 - 2 s
// on one smooth ease (no cut, no fade), arriving exactly on the target pose.
const glideSecs = (tot) => THREE.MathUtils.clamp(0.9 + tot / 30, 1.1, 2.0);
const smoother = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
// returns true when a guide / glide started. o.timed = glide in glideSecs() instead of cruising at carpet speed
function startGuide(room, P = PRESETS[room], onDone = null, o = {}) {
  if (!P) return false; F = null;
  const saved = S.saved, from = saved ? saved.pos : camera.position;
  // v0.9.10: the walk grid ends at z 18 (the entrance); a goal outside it (the car park view) goes in through the entrance point
  const inGrid = (x, z) => { buildGrid(); return x > GRID.x0 && x < 52 && z > GRID.z0 && z < 18; };
  let route = null;
  if (!inGrid(P.x, P.z)) { const lead = inGrid(from.x, from.z) ? findPath(from.x, from.z, 0, 15.5) : [new THREE.Vector3(from.x, 0, from.z)]; route = lead ? [...lead] : null; }
  else route = findPath(from.x, from.z, P.x, P.z);
  if (!route) {
    const rest = findPath(0, 15.5, P.x, P.z); if (!rest) return false;
    route = [new THREE.Vector3(from.x, 0, from.z), new THREE.Vector3(0, 0, 15.5), ...rest];
  }
  route = route.map((p) => p.clone()); route[0].set(from.x, 0, from.z); route.push(new THREE.Vector3(P.x, 0, P.z));
  // v0.9.10: start gliding from where the camera is now (e.g. a zoomed card view), not from a restored walking spot
  if (saved && Math.hypot(camera.position.x - from.x, camera.position.z - from.z) > 0.08) route.unshift(new THREE.Vector3(camera.position.x, 0, camera.position.z));
  const carpet = makeCarpet(softenRoute(route)); if (!carpet || carpet.tot < 0.05) return false;
  if (room) { S.preset = room; markPreset(); } closeCard();
  const tot = carpet.tot, n = Math.max(2, Math.floor(tot / 0.55));
  if (trail) { W.scene.remove(trail); trail.geometry.dispose(); trail = null; }
  if (!o.timed) {
    const g = new THREE.CircleGeometry(0.07, 14); g.rotateX(-Math.PI / 2);
    trail = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffb25e, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), n);
    trail.frustumCulled = false;
    const m4 = new THREE.Matrix4();
    for (let k = 0; k < n; k++) { const p = carpet.at(((k + 1) / (n + 0.5)) * tot).p; m4.setPosition(p.x, 0.035, p.z); trail.setMatrixAt(k, m4); }
    W.scene.add(trail);
  }
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');   // v0.9.10: start from the real camera view (no snap)
  G = { carpet, tot, d: 0, yaw: e.y, yaw0: e.y, pitch: e.x, y: camera.position.y, P, onDone, timed: o.timed ? { dur: glideSecs(tot), tm: 0, t: 0 } : null };
  walk.yaw = e.y; S.mode = 'walk';
  if (o.timed) setUI('flying'); else { setUI('guide'); document.body.classList.add('guiding'); }
  return true;
}
function stopGuide() { G = null; document.body.classList.remove('guiding'); if (trail) { W.scene.remove(trail); trail = null; } }
function stepGuide(dt) {
  if (!G || !G.carpet) return;
  const T = G.timed; let u;
  if (T) {   // wall-clock like fly(): a 1.5 s glide lasts about 1.5 s, but never jumps a big chunk after a hitch
    const now = performance.now(); if (T.t0 == null) T.t0 = now;
    const wall = (now - T.t0) / 1000, cap = T.tm + Math.min(Math.max(dt, 1 / 120), 0.12) * 2.2;
    if (T.skip) T.tm = T.dur; else { T.tm = Math.min(wall, cap); if (T.tm < wall) T.t0 = now - T.tm * 1000; }
    u = smoother(T.tm / T.dur); G.d = u * G.tot; }
  else { G.d = Math.min(G.tot, G.d + dt * carpetSpeed(G.d, G.tot)); u = G.d / G.tot; }
  const cur = G.carpet.at(G.d), ahead = G.carpet.at(Math.min(G.tot, G.d + (T ? Math.max(1.6, G.tot * 0.08) : 1.6)));
  const fin = T ? T.tm >= T.dur : G.d >= G.tot - 0.002;
  const endBlend = T ? THREE.MathUtils.smoothstep(u, 0.45, 1) : THREE.MathUtils.smoothstep(G.d, G.tot - Math.min(2.6, G.tot * 0.2), G.tot);
  let ty = Math.atan2(-ahead.t.x, -ahead.t.z);
  if (endBlend > 0) { let dy = G.P.yaw - ty; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ty += dy * endBlend; }
  let dy = ty - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); G.yaw += dy * (1 - Math.exp(-(T ? 9 : 6) * dt));   // v0.9.10: follows the route a little tighter at the faster speed (was 4.2)
  if (T) { let dz = G.P.yaw - G.yaw; dz = Math.atan2(Math.sin(dz), Math.cos(dz)); G.yaw += dz * THREE.MathUtils.smoothstep(u, 0.75, 1); }
  // view height and tilt ease to the standing view (was an instant snap)
  const tp = G.P.pitch ?? 0;
  G.pitch += (tp - G.pitch) * (T ? THREE.MathUtils.smoothstep(u, 0.2, 1) * 0.35 + 0.02 : 1 - Math.exp(-4 * dt));
  const yk = T ? smoother(u * 1.4) : THREE.MathUtils.smoothstep(G.d, 0, Math.min(3, G.tot * 0.5));
  const yy = G.y + (EYE - G.y) * yk;
  camera.position.set(cur.p.x, yy, cur.p.z); walkQuat(G.yaw, G.pitch, camera.quaternion);
  if (Math.abs(camera.fov - walkFov) > 0.01) { camera.fov += (walkFov - camera.fov) * (1 - Math.exp(-7 * dt)); if (Math.abs(camera.fov - walkFov) < 0.05) camera.fov = walkFov; camera.updateProjectionMatrix(); }
  if (fin) {
    const fy = T ? G.P.yaw : G.yaw, fp = T ? tp : 0;
    Object.assign(walk, { x: G.P.x, z: G.P.z, yaw: fy, yawT: fy, pitch: fp, pitchT: fp, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
    camera.position.set(G.P.x, EYE, G.P.z); camera.quaternion.copy(walkQuat(fy, fp)); camera.fov = walkFov; camera.updateProjectionMatrix();
    const done = G.onDone; G = null; document.body.classList.remove('guiding'); setUI('free');
    const tr = trail; if (tr) setTimeout(() => { if (tr.parent) W.scene.remove(tr); }, 4000);
    if (done) done();
  }
}


// ---------------- v0.6.3: guided journey (start → info point → rooms), any manual input pauses it ----------------
const J = { on: false, paused: false, near: false, nearArmed: true, pickShown: false, atFinale: false };
const JOURNEY_ROOMS = JOURNEY_STOPS.filter((k) => k !== 'reception' && PRESETS[k]);   // v0.7: data/journey.json
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
function infoStand() {
  const c = W.info && W.info.viewClosed ? W.info.viewClosed.center : new THREE.Vector3(4, 1.15, -5.55);
  const x = c.x + 0.25, z = c.z + 2.35; return { x, z, yaw: Math.atan2(-(c.x - x), -(c.z - z)), cx: c.x, cz: c.z };
}
function showJourneyPick() {
  const el = $('journeyPick'); jLabels(); el.classList.remove('hidden'); document.body.classList.add('journeyPick'); J.pickShown = true;
  void el.offsetWidth; setTimeout(() => el.classList.add('show'), 30);
  labelSndChip();
  if (sloganPhase) { pickAfter = true; return; }   // v0.8.4: let the slogan finish first
  speakHookQueue(['journey-01-question', 'journey-02-subtitle'], S.lang);
}
function hideJourneyPick() { const el = $('journeyPick'); el.classList.remove('show'); el.classList.add('hidden'); document.body.classList.remove('journeyPick'); labelSndChip(); J.pickShown = false; stopHook(); }
// v0.8.9: the start layout lists every info board place as a compact grid (same destinations, same pose, same TOUR logic as the board)
function renderStartGrid() {
  let list = []; try { list = BOARD.filter((d) => d.k !== 'exterior'); } catch (e) { return; }
  const u = U(), el = $('jGrid'); if (!el) return;
  el.innerHTML = list.map((d) => { const x = u.boardDest[d.k] || { t: d.k, i: '•' }; return `<button type="button" class="jChip" data-k="${d.k}"><i aria-hidden="true">${x.i}</i><span>${esc(String(x.t).replace(' · ', ' '))}</span></button>`; }).join('') +
    `<button id="jBoard" type="button" class="jChip jAll"><i aria-hidden="true">☰</i><span>${esc(u.boardBtn)}</span></button>`;
}
function jLabels() {
  const u = U();
  $('journeyPick').querySelector('.jq').textContent = u.journeyQ; $('journeyPick').querySelector('.js').textContent = u.journeySub;
  $('jStart').textContent = '▶  ' + u.journeyStart; $('jFree').textContent = u.journeyFree;
  $('btnCards').textContent = '🂠  ' + u.cards365;
  renderStartGrid(); document.querySelector('#journeyPick .jOr').textContent = u.startOr;
  $('btnBoard').textContent = '☰  ' + u.boardBack; $('bdClose').textContent = '✕'; $('bdClose').setAttribute('aria-label', u.boardClose);
  $('jInfo').textContent = '⌂  ' + u.jInfo; $('jEnd').setAttribute('aria-label', u.jEnd); $('jEnd').title = u.jEnd;
  updateJBar();
}
function journeyNextKey() {
  const z = zoneAt(camera.position.x, camera.position.z); const cur = z && JOURNEY_ROOMS.includes(z.id) ? z.id : (JOURNEY_ROOMS.includes(S.preset) ? S.preset : null);
  if (J.atFinale) return null;
  if (!cur) return JOURNEY_ROOMS[0];
  const i = JOURNEY_ROOMS.indexOf(cur); return i < JOURNEY_ROOMS.length - 1 ? JOURNEY_ROOMS[i + 1] : (JOURNEY_FINALE ? 'finale' : null);   // v0.7.6: last room -> finale in the lobby
}
function updateJBar() {
  const show = J.on && S.ui === 'free' && S.mode === 'walk';
  $('jbar').classList.toggle('hidden', !show); if (!show) return;
  const u = U(), nk = journeyNextKey();
  $('jNext').textContent = nk ? u.jNext + ': ' + (nk === 'finale' ? u.jFinale : t(ROOMS[nk])) + '  ›' : u.jDone + '  ›'; $('jNext').dataset.k = nk || '';
  // v0.7.6: "Passo n de 5" while in the house-process wing
  const z = zoneAt(camera.position.x, camera.position.z), st = z && ROOM_STEP[z.id];
  $('jbar').querySelector('.jstate').textContent = (J.paused ? u.jPaused : u.jOn) + (st ? ' · ' + u.jStep(...String(st).split('/')) : '');
}
function startJourney() {
  hideJourneyPick(); hideHelp(); J.on = true; J.paused = false; J.atFinale = false;
  if (S.ui === 'zoom') closeCard();
  if (S.ui !== 'free' && S.ui !== 'guide') return;
  if (S.mode !== 'walk') { const H = heroPose(); Object.assign(walk, { x: H.x, z: H.z, yaw: H.yaw, yawT: H.yaw, pitch: 0, pitchT: 0, vx: 0, vz: 0, ux: 0, uz: 0 }); S.mode = 'walk'; }
  journeyInfo();
}
function journeyInfo() {
  J.on = true; J.paused = false;
  startGuide('reception', infoStand(), () => { J.nearArmed = false; zoomTo('info'); });
}
function journeyNext() {
  J.on = true; J.paused = false; const nk = journeyNextKey();
  if (!nk) { J.atFinale = false; journeyInfo(); return; }
  if (nk === 'finale') { const P = JOURNEY_FINALE.pose; startGuide(JOURNEY_FINALE.room || 'reception', P, () => { J.atFinale = true; updateJBar(); zoomTo(JOURNEY_FINALE.item); }); return; }   // the finale card's intro line speaks (if voice is on)
  J.atFinale = false;
  startGuide(nk, PRESETS[nk], () => { if (STORIES[nk] && nk === 'hall') startStory(nk); else speakJourneyArrive(nk, S.lang); });   // v0.7.8: the hall plays its six steps on arrival
}
function endJourney() { J.on = false; J.paused = false; J.atFinale = false; if (S.ui === 'guide') interruptGuide(); updateJBar(); }
function interruptGuide() {
  if (S.ui !== 'guide' || !G) return; const c = camera.position;
  Object.assign(walk, { x: c.x, z: c.z, yaw: G.yaw, yawT: G.yaw, pitch: G.pitch, pitchT: G.pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 }); stopGuide(); setUI('free');
  if (J.on) J.paused = true; updateJBar();
}
// walking up to the model on your own pops the same room prompt (once per approach)
function checkInfoNear() {
  if (!W.info || S.mode !== 'walk') return;
  const P = infoStand(), dx = P.cx - camera.position.x, dz = P.cz - camera.position.z, d = Math.hypot(dx, dz);
  if (d > 3.8) { J.nearArmed = true; return; }
  if (S.ui !== 'free' || !J.nearArmed || d > 2.3) return;
  const fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw); if ((fx * dx + fz * dz) / Math.max(d, 1e-3) < 0.35) return;
  J.nearArmed = false; J.near = true; zoomTo('info');
}

// ---------------- v0.8.7: info board (fast, website-style way through) ----------------
const BOARD = [   // destinations that exist; pose = where to stand (facing the main exhibit); tour = a story/'Start the process' lives there
  { k: 'reception', preset: 'reception', tour: false },
  { k: 'hall', preset: 'hall', tour: true },
  { k: 'roundhouse', preset: 'hall', pose: { x: -11.2, z: -18.4, yaw: 0.55, pitch: 0.02 }, tour: true },   // v0.8.8: was z -34.2, now that is inside the Platform room; stand on the east walkway facing the house screen and the model
  { k: 'websites', preset: 'websites', tour: true },
  { k: 'platform', preset: 'platform', tour: true },   // v0.8.8: its own room in the office wing
  { k: 'abundia', preset: 'abundia', tour: true },
  { k: 'nursery', preset: 'nursery', tour: false },
  { k: 'days', preset: 'days', tour: true },
  { k: 'workshop', preset: 'workshop', tour: true },
  { k: 'work', preset: 'work', tour: true },
  { k: 'rental', preset: 'rental', tour: true },
  { k: 'exterior', preset: 'exterior', hero: true, tour: false },
];
const boardPose = (d) => { if (d.hero) { const H = heroPose(); return { x: H.x, z: H.z, yaw: H.yaw, pitch: H.pitch }; } return d.pose || PRESETS[d.preset]; };
function renderBoard() {
  const u = U(); $('bdName').textContent = BUILDING_NAME; $('bdSlogan').textContent = (SLOGAN[S.lang] ?? SLOGAN.en); $('bdSub').textContent = u.boardTitle + ' · ' + u.boardSub;
  $('bdClose').setAttribute('aria-label', u.boardClose);
  $('bdList').innerHTML = BOARD.map((d) => { const x = u.boardDest[d.k] || { t: d.k, s: '', i: '•' };
    return `<button class="bdItem" type="button" data-k="${d.k}"><span class="bdIcon" aria-hidden="true">${x.i}</span><span class="bdTxt"><b>${esc(x.t)}</b><small>${esc(x.s)}</small>${d.tour && STORIES[d.preset] ? `<span class="bdTour">▶ ${esc(u.boardTour)}</span>` : ''}</span></button>`; }).join('');
}
function openBoard() {
  if (S.ui === 'landing' || S.ui === 'flying' || S.ui === 'story' || S.ui === 'cards') return false;
  if (S.ui === 'guide') interruptGuide();
  if (S.ui === 'panel' && S.panel !== 'board') closePanel();
  if (S.panel === 'board') return true;
  stopHook(); cancelEnter(); hideHelp(); toggleSettings(false);
  S.panel = 'board'; renderBoard(); $('board').classList.remove('hidden'); document.body.classList.add('boardOpen'); setUI('panel'); $('bdList').parentElement.scrollTop = 0;
  return true;
}
function closeBoard() { $('board').classList.add('hidden'); document.body.classList.remove('boardOpen'); S.panel = null; setUI(S.item ? 'zoom' : 'free'); }
function boardGo(k) {
  const d = BOARD.find((x) => x.k === k); if (!d) return;
  const P = boardPose(d); if (!P) return;
  $('board').classList.add('hidden'); document.body.classList.remove('boardOpen'); S.panel = null;
  stopHook(); cancelEnter(); if (rhOpen) closeRoundhouse(); if (S.ui === 'guide') stopGuide();
  hideJourneyPick(); J.on = false; J.paused = false; J.atFinale = false; setUI('flying');   // the fade locks input until the pose is set
  teleportPose(P, d.preset);
}
$('btnBoard').addEventListener('click', () => { armSpeak(); openBoard(); });
$('jGrid').addEventListener('click', (e) => { const b = e.target.closest('.jChip'); if (!b) return; armSpeak(); if (b.dataset.k) boardGo(b.dataset.k); else openBoard(); });
$('brand').addEventListener('click', (e) => { if (/\b(story|cards|daysSiteOpen)\b/.test(document.body.className)) return; armSpeak(); openBoard(); });   // v0.8.9: the whole title card is the Info board tab
$('bdClose').addEventListener('click', closeBoard);
$('board').addEventListener('click', (e) => { const b = e.target.closest('.bdItem'); if (b) { armSpeak(); boardGo(b.dataset.k); return; } if (e.target === $('board')) closeBoard(); });
$('jStart').addEventListener('click', startJourney);
$('jFree').addEventListener('click', () => { hideJourneyPick(); J.on = false; showHelp(); });
$('jInfo').addEventListener('click', () => { if (S.ui === 'free') journeyInfo(); });
$('jNext').addEventListener('click', () => { if (S.ui === 'free') journeyNext(); });
$('jEnd').addEventListener('click', endJourney);

// ---------------- v0.6.3: 365 Days swipe cards ----------------
let cardsDwell = 0;
const cards = createDaysCards({ W, camera, lang: () => S.lang, isTouch, onDeep: (id) => openPanel(id), onState: (on) => { if (on) { hideHelp(); setUI('cards'); } else if (S.ui === 'cards') setUI('free'); } });
const daysSite = createDaysSite({ lang: () => S.lang, onClose: () => {
  if (S.panelFromSite) { S.panelFromSite = false; $('panelWrap').classList.remove('hidden'); setUI('panel'); }
} });
function openDaysSite(id, el) {
  stopSpeak();
  if (S.ui === 'panel') { S.panelFromSite = true; $('panelWrap').classList.add('hidden'); }
  daysSite.open(id, el);
}
function closeDaysSite() { return daysSite.close(); }

function openCards(at = 0, fromUser = false) { if (S.ui !== 'free') return false; walk.vx = 0; walk.vz = 0; joy = null; if (fromUser) armSpeak(); stopHook(); return cards.open(at); }
function closeCards() { if (S.ui === 'panel') closePanel(); return cards.close(); }
let lastHookZone = null, lastGreetAt = -1e9, greetTimer = 0;
function greetReception() {   // the receptionist welcomes the visitor on arrival (at most once a minute)
  const now = performance.now(); if (now - lastGreetAt < 60000) return false;
  lastGreetAt = now;
  if (W.rec) W.rec.nod = 1.2;
  const g = $('greet'); g.textContent = U().greet; g.classList.remove('hidden', 'fade'); clearTimeout(greetTimer);
  greetTimer = setTimeout(() => { g.classList.add('fade'); greetTimer = setTimeout(() => g.classList.add('hidden'), 700); }, 4200);
  return speakHook('reception-welcome', S.lang);
}
function tickRoomHook(z) {
  const id = z && z.id;
  // v0.9.1: a board/tile jump flies into the room (ui 'flying'). Remembering the zone before the
  // free-walk check used to swallow the room intro, so the Platform room arrived silent.
  if (!id) { if (S.ui === 'free' && S.mode === 'walk') lastHookZone = null; return; }
  if (S.ui !== 'free' || S.mode !== 'walk') return;
  if (id === lastHookZone) return;
  lastHookZone = id;
  if (id === 'nursery') { speakNurserySign(S.lang); return; }
  if (id === 'reception' && !J.on && greetReception()) return;   // v0.8.7: 'Welcome to Aperto Plaza'
  speakRoomIntro(id, S.lang, { ui: S.ui, cardsOpen: cards && cards.state && cards.state().open, journeyOn: J.on });
}
function cardsTick(z) {
  const inDays = !!(z && z.id === 'days' && S.ui === 'free' && S.mode === 'walk');
  $('btnCards').classList.toggle('hidden', !inDays);
  if (!inDays) { cardsDwell = 0; return; }
  cardsDwell += 0.25;
  let seen = false; try { seen = sessionStorage.getItem('ds-cards365') === '1'; } catch (e) { /* ignore */ }
  if (!seen && !qs.has('nocards') && cardsDwell >= 1.0) { try { sessionStorage.setItem('ds-cards365', '1'); } catch (e) { /* ignore */ } openCards(0); }
}
$('btnCards').addEventListener('click', () => openCards(0, true));
canvas.addEventListener('pointerdown', () => { if (J.pickShown) { hideJourneyPick(); J.on = false; } });

// ---------------- picking ----------------
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function pickAt(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(W.pickables, false).filter((h) => h.object.visible && h.object.raycast && (!h.object.userData.rh || (W.rhHall.root.visible && h.object.parent.visible)));
  if (!hits.length) return null;
  let h = hits[0];
  if (S.item === 'info' && W.info && W.info.open) {
    const roomHit = hits.find((x) => x.object.userData.room);
    if (roomHit) h = roomHit;
  }
  // In model mode the camera is close to the miniature; don't let lobby walls
  // or glass eat room taps.
  if (!(S.item === 'info' && W.info && (W.info.open || W.info.openAmt > 0.2))) {
    const occ = ray.intersectObjects(W.occluders, false);
    if (occ.length && occ[0].distance < h.distance - 0.02) return null;
  }
  if (h.object.userData.rh) { const r = W.rhHall.resolve(h, ray.ray); return r ? { item: 'rhpart', view: 0, rh: r } : null; }
  return { item: h.object.userData.item, view: h.object.userData.view, room: h.object.userData.room, openRh: !!h.object.userData.openRh, solarPhoto: h.object.userData.solarPhoto };
}
let hoverItem = null;
function setHover(id) {
  if (id === hoverItem) return; if (hoverItem && W.items[hoverItem]) W.items[hoverItem].frameMats.forEach((m) => m.emissive.setHex(0));
  hoverItem = id; if (id && W.items[id]) W.items[id].frameMats.forEach((m) => { m.emissive.setHex(0x6a3414); });
  canvas.style.cursor = id ? 'pointer' : 'default';
}
const stopPhotoMotion = () => {
  for (const k in keys) keys[k] = false;
  ptrs.clear(); if (joy) endJoyId(joy.id);
  kAx.f = 0; kAx.s = 0; joyTurn = 0;
  Object.assign(walk, { vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0, yawT: walk.yaw, pitchT: walk.pitch });
  orbit.vaz = 0; orbit.vel = 0;
};
const photoView = createPhotoView({
  getLang: () => S.lang,
  onOpen() { hideHelp(); toggleSettings(false); setHover(null); stopPhotoMotion(); },
  onClose() { stopPhotoMotion(); },
});
function onTap(x, y) {
  if (photoView.isOpen()) return;
  if (S.ui === 'story' || S.ui === 'flying' || S.ui === 'panel') return;
  if (S.ui === 'guide') { interruptGuide(); return; }
  const hit = pickAt(x, y);
  if (hit && hit.solarPhoto !== undefined && (S.ui === 'free' || S.ui === 'zoom')) { photoView.open(hit.solarPhoto, x, y); return; }
  if (hit && hit.rh && (S.ui === 'free' || S.ui === 'zoom')) { const cur = W.rhHall.selected(); if (S.ui === 'zoom' && S.item === 'rhpart' && cur && cur.ref.part === hit.rh.ref.part) { openPanel('rhpart'); return; } W.rhHall.select(hit.rh); zoomTo('rhpart', 0); return; }
  if (S.ui === 'free') { if (hit && hit.openRh) { openRoundhouse(); return; } if (hit) zoomTo(hit.item, hit.view); return; }   // v0.7.9: one tap on the drawing opens the viewer (v0.8.7: the info post opens the board)
  if (S.ui === 'zoom') {
    if (S.item === 'info') {
      if (hit && hit.item === 'info' && hit.room) {
        if (!W.info.open) openInfo();
        selectRoom(hit.room);
        cardFill(); $('card').classList.remove('hidden');
      } else if (hit && hit.item === 'info') {
        if (S.room) { selectRoom(null); $('card').classList.add('hidden'); }
        else if (!W.info.open) openInfo();
      } else if (S.room) { selectRoom(null); $('card').classList.add('hidden'); }
      else if (hit) zoomTo(hit.item, hit.view);
      else exitZoom();
      return;
    }
    if (hit && hit.openRh) { openRoundhouse(); return; }
    if (hit && hit.item === S.item) openPanel(S.item);
    else if (hit) zoomTo(hit.item, hit.view);
    else exitZoom();
  }
}

// ---------------- input ----------------
const ptrs = new Map(); const keys = {};
let joy = null;
const JOY_DEAD = 0.18, LOOK_DEAD = 12, LOOK_MAX = 90;   // v0.9.10: look max was 100 px
// v0.8.7: speed follows the deflection on a smooth curve (slow creep at a light touch, full speed at the rim)
const speedCurve = (d) => (d <= 0 ? 0 : Math.min(1, 0.08 + 0.92 * Math.pow(Math.min(1, d), 1.5)));   // v0.9.10: a bit more response at a light touch (was 0.05 + 0.95 d^1.8)
const kAx = { f: 0, s: 0 };   // keyboard virtual stick: ramps up like a finger easing the stick out
// v0.9.3 draft joystick steering: the stick ANGLE decides turning. Within JOY_ANG_DEAD of straight ahead (or straight back)
// the view does not turn at all, so small sideways wobble keeps you walking straight. Outside it the turn grows gently
// (power JOY_TURN_EXP) up to the full sideways rate, which is unchanged. How far the stick is pushed still scales the turn
// (radial magnitude, same 1.4 curve as before) and still sets the walking speed (unchanged, from the vertical deflection).
const JOY_ANG_DEAD = 20 * Math.PI / 180, JOY_TURN_EXP = 1.5;
// turn-rate smoothing for the joystick: eases in gently (rise 5/s), settles back faster (fall 16/s) so releasing the stick does not keep turning
const JOY_TURN_RISE = 7, JOY_TURN_FALL = 16;   // v0.9.10: rise was 5
let joyTurn = 0;
function joyTurnTarget(x, y, turn) {
  const m = axisFrom(Math.hypot(x, y), JOY_DEAD);
  if (m <= 0 || x === 0) return 0;
  const a = Math.atan2(x, -y);                                   // 0 = straight ahead, + = right, ±π = straight back
  const off = Math.cos(a) >= 0 ? Math.abs(a) : Math.PI - Math.abs(a);   // angle away from the straight axis
  if (off <= JOY_ANG_DEAD) return 0;
  const u = Math.min(1, (off - JOY_ANG_DEAD) / (Math.PI / 2 - JOY_ANG_DEAD));
  return -Math.sign(x) * Math.pow(u, JOY_TURN_EXP) * Math.pow(m, 1.4) * turn;
}
const axisFrom = (v, dead) => { const a = Math.abs(v); if (a <= dead) return 0; return Math.sign(v) * Math.min(1, (a - dead) / (1 - dead)); };
const lookAxis = (delta, curve = 1) => { const a = Math.abs(delta); if (a <= LOOK_DEAD) return 0; return Math.sign(delta) * Math.pow(Math.min(1, (a - LOOK_DEAD) / (LOOK_MAX - LOOK_DEAD)), curve); };
// v0.9.10: walking look follows a curve (fine control near the middle, quick at the rim); orbit look stays linear
const LOOK_CURVE = 1.35, LOOK_YAW = 2.1, LOOK_PITCH = 1.7;
canvas.addEventListener('pointerup', (e) => { resumeFull(e); });   // v0.9.2: a tap back in the scene returns to full screen after the system bars were kept
canvas.addEventListener('pointerdown', (e) => {
  if (!(e.pointerType === 'touch' && inGestureZone(e.clientY))) e.preventDefault();   // v0.9.2: leave the bottom gesture zone to the system
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or stale pointer ids */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now(), type: e.pointerType });
  if (S.ui === 'zoom' && S.item === 'info' && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    infoCam.pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
    infoCam.r0 = infoCam.r;
  }
  hideHelp(); toggleSettings(false);
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse' && (S.ui === 'free' || S.ui === 'zoom')) { const h = pickAt(e.clientX, e.clientY); setHover(h ? h.item : null); } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (S.ui === 'zoom' && S.item === 'info') {
    if (ptrs.size >= 2) {
      const arr = [...ptrs.values()];
      const d1 = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      if (infoCam.pinch0 > 8) {
        infoCam.r = infoCam.r0 * (infoCam.pinch0 / Math.max(d1, 1));
        infoCam.user = true;
        applyInfoCam();
      }
    } else if (p.moved > 14) {
      const fitR = infoCam.fitR || infoCam.r;
      const zoomed = infoCam.r < fitR * 0.92;
      if (zoomed) {
        // Grab-the-world pan in the ground plane so a close zoom can reach any room.
        const az = infoCam.az;
        const rx = Math.cos(az), rz = -Math.sin(az);
        const fx = -Math.sin(az), fz = -Math.cos(az);
        const k = (2 * Math.tan(THREE.MathUtils.degToRad(infoCam.fov || 56) / 2) * infoCam.r) / Math.max(canvas.clientHeight, 1);
        infoCam.panX += -dx * k * rx + dy * k * fx;
        infoCam.panZ += -dx * k * rz + dy * k * fz;
      } else {
        infoCam.az = THREE.MathUtils.clamp(infoCam.az - dx * 0.0075, -0.9, 0.9);
        infoCam.el = THREE.MathUtils.clamp(infoCam.el + dy * 0.004, 0.38, 1.05);
      }
      infoCam.user = true;
      applyInfoCam();
    }
    return;
  }
  if (S.ui !== 'free') return;
  if (S.mode === 'orbit' && ptrs.size === 2) {
    const o = [...ptrs.values()].find((q) => q !== p);
    const d0 = Math.hypot(p.x - dx - o.x, p.y - dy - o.y), d1 = Math.hypot(p.x - o.x, p.y - o.y);
    orbit.r = THREE.MathUtils.clamp(orbit.r * (d0 / Math.max(d1, 1)), 22, 190);
  }
});
const endPtr = (e, cancel) => { const p = ptrs.get(e.pointerId); if (!p) return; const only = ptrs.size === 1; ptrs.delete(e.pointerId); if (!cancel && only && p.moved < 14 && performance.now() - p.t < 600) onTap(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', (e) => endPtr(e, false)); canvas.addEventListener('pointercancel', (e) => endPtr(e, true));
canvas.addEventListener('wheel', (e) => {
  if (S.ui === 'zoom' && S.item === 'info') {
    infoCam.r *= (1 + Math.sign(e.deltaY) * 0.08); infoCam.user = true; applyInfoCam(); e.preventDefault(); return;
  }
  if (S.ui === 'free' && S.mode === 'orbit') { orbit.r = THREE.MathUtils.clamp(orbit.r * (1 + Math.sign(e.deltaY) * 0.08), 22, 190); e.preventDefault(); }
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (daysSite && daysSite.isOpen()) { if (daysSite.key(e)) e.preventDefault(); return; }
  if (S.ui === 'cards') { if (cards.key(e)) e.preventDefault(); return; }
  if (S.ui === 'guide' && MOVE_KEYS.has(e.code)) interruptGuide();
  if (e.key === 'Escape') { if (rhOpen) { closeRoundhouse(); return; } if (!$('settings').classList.contains('hidden')) { toggleSettings(false); return; } if (!$('infoMenu').classList.contains('hidden')) { closeInfoUi(); return; } if (S.ui === 'panel') closePanel(); else if (S.ui === 'zoom') exitZoom(); else if (S.ui === 'story') $('sSkip').click(); return; }
  keys[e.code] = true;
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
const joyEl = $('joy'), stick = $('stick');
function moveJoyXY(cx, cy) {
  if (!joy) return;
  const r = joyEl.getBoundingClientRect();
  let dx = (cx - r.left - r.width / 2) / (r.width / 2), dy = (cy - r.top - r.height / 2) / (r.height / 2);
  const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  joy.x = dx; joy.y = dy; stick.style.transform = `translate(${dx * 38}px,${dy * 38}px)`;
}
function startJoy(id, x, y) { joy = { id, x: 0, y: 0 }; moveJoyXY(x, y); hideHelp(); toggleSettings(false); }
function endJoyId(id) { if (joy && joy.id === id) { joy = null; stick.style.transform = ''; } }
joyEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); startJoy(e.pointerId, e.clientX, e.clientY); try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
joyEl.addEventListener('pointermove', (e) => { if (joy && joy.id === e.pointerId) moveJoyXY(e.clientX, e.clientY); });
joyEl.addEventListener('pointerup', (e) => endJoyId(e.pointerId));
joyEl.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') endJoyId(e.pointerId); });
joyEl.addEventListener('lostpointercapture', (e) => { if (joy && joy.id === e.pointerId && e.pointerType === 'touch') { try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } } });
joyEl.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.targetTouches[0]; startJoy('t' + t.identifier, t.clientX, t.clientY); }, { passive: false });
joyEl.addEventListener('touchmove', (e) => { e.preventDefault(); const t = e.targetTouches[0]; if (t) moveJoyXY(t.clientX, t.clientY); }, { passive: false });
joyEl.addEventListener('touchend', (e) => { const live = new Set([...e.targetTouches].map((t) => 't' + t.identifier)); if (joy && String(joy.id).startsWith('t') && !live.has(joy.id)) endJoyId(joy.id); }, { passive: false });
joyEl.addEventListener('touchcancel', (e) => { e.preventDefault(); }, { passive: false });

// ---------------- walking + collision ----------------
function collide(nx, nz) {
  for (let it = 0; it < 3; it++) for (const c of W.colliders) {
    const cx = Math.max(c.x0, Math.min(nx, c.x1)), cz = Math.max(c.z0, Math.min(nz, c.z1));
    const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
    if (d2 < RADIUS * RADIUS) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (RADIUS - d) / d; nx += dx * k; nz += dz * k; }
      else { const l = nx - c.x0, r = c.x1 - nx, tp = nz - c.z0, b = c.z1 - nz, m = Math.min(l, r, tp, b); if (m === l) nx = c.x0 - RADIUS; else if (m === r) nx = c.x1 + RADIUS; else if (m === tp) nz = c.z0 - RADIUS; else nz = c.z1 + RADIUS; }
    }
  }
  nx = Math.max(-26, Math.min(52, nx)); nz = Math.max(-46, Math.min(44, nz));
  return [nx, nz];
}
function anyDragged() { for (const p of ptrs.values()) if (p.moved > 14) return true; return false; }   // v0.9.10: no array copy every frame
function updateWalk(dt) {
  let fx = 0, fz = 0, yawWant = 0, pitchWant = 0;
  { const tf = (keys.KeyW || keys.ArrowUp ? -1 : 0) + (keys.KeyS || keys.ArrowDown ? 1 : 0), ts = (keys.KeyA ? -1 : 0) + (keys.KeyD ? 1 : 0);
    const ramp = (v, t) => { const r = (t !== 0 && Math.sign(t) === Math.sign(v || t) ? 5 : 9) * dt; return Math.abs(t - v) <= r ? t : v + Math.sign(t - v) * r; };
    kAx.f = ramp(kAx.f, tf); kAx.s = ramp(kAx.s, ts);
    fz += Math.sign(kAx.f) * speedCurve(Math.abs(kAx.f)); fx += Math.sign(kAx.s) * speedCurve(Math.abs(kAx.s)); }
  const turn = 1.7 * sens;   // v0.9.10: was 1.05 rad/s
  if (keys.ArrowLeft) yawWant += turn; if (keys.ArrowRight) yawWant -= turn;
  if (joy) {
    const jy = axisFrom(joy.y, JOY_DEAD);
    fz += Math.sign(jy) * speedCurve(Math.abs(jy));   // v0.8.7: speed proportional to deflection, smooth curve
  }
  // v0.9.3 draft: joystick turn from the stick angle (was: x axis, |jx|^1.4), smoothed on its own so keyboard / drag-look keep the shared smoothing below
  { const jw = joy ? joyTurnTarget(joy.x, joy.y, turn) : 0;
    const jk = 1 - Math.exp(-(Math.abs(jw) > Math.abs(joyTurn) ? JOY_TURN_RISE : JOY_TURN_FALL) * dt); joyTurn += (jw - joyTurn) * jk; }
  yawWant += joyTurn;
  if (S.ui === 'free') {
    for (const p of ptrs.values()) {
      yawWant -= lookAxis(p.x - p.sx, LOOK_CURVE) * LOOK_YAW * sens;
      // Finger UP (clientY decreases) → look UP (positive Euler X: look dir Y = sin(pitch)).
      pitchWant -= lookAxis(p.y - p.sy, LOOK_CURVE) * LOOK_PITCH * sens;
    }
  }
  const m = Math.hypot(fx, fz); if (m > 1) { fx /= m; fz /= m; }
  const speed = WALK_BASE * walkMul * (keys.ShiftLeft || keys.ShiftRight ? RUN_MUL : 1);
  const sy = Math.sin(walk.yaw), cy = Math.cos(walk.yaw);
  const tx = (fx * cy + fz * sy) * speed, tz = (-fx * sy + fz * cy) * speed;
  // v0.9.10: two cascaded easings (speeding up 11/s, slowing down 16/s): no jump in speed, starts at once, stops softly
  walk.ux ??= 0; walk.uz ??= 0;
  { const up = Math.hypot(tx, tz) >= Math.hypot(walk.ux, walk.uz) - 1e-4; const k1 = 1 - Math.exp(-(up ? 11 : 16) * dt);
    walk.ux += (tx - walk.ux) * k1; walk.uz += (tz - walk.uz) * k1;
    const up2 = Math.hypot(walk.ux, walk.uz) >= Math.hypot(walk.vx, walk.vz) - 1e-4; const k2 = 1 - Math.exp(-(up2 ? 11 : 16) * dt);
    walk.vx += (walk.ux - walk.vx) * k2; walk.vz += (walk.uz - walk.vz) * k2; }
  const rk = 1 - Math.exp(-9 * dt);
  walk.yawRate += (yawWant - walk.yawRate) * rk;
  walk.pitchRate += (pitchWant - walk.pitchRate) * rk;
  walk.yawT += walk.yawRate * dt;
  walk.pitchT = THREE.MathUtils.clamp(walk.pitchT + walk.pitchRate * dt, -1.396, 1.396);
  { const mx = walk.vx * dt, mz = walk.vz * dt, n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / 0.1));   // v0.9.10: steps of at most 10 cm, so the faster walk cannot pass through a thin wall
    for (let i = 0; i < n; i++) { const [nx, nz] = collide(walk.x + mx / n, walk.z + mz / n); walk.x = nx; walk.z = nz; } }
  const lk = 1 - Math.exp(-14 * dt); walk.yaw += (walk.yawT - walk.yaw) * lk; walk.pitch += (walk.pitchT - walk.pitch) * lk;
  camera.position.set(walk.x, EYE, walk.z); walkQuat(walk.yaw, walk.pitch, camera.quaternion);
  if (Math.abs(camera.fov - walkFov) > 0.01) { camera.fov = walkFov; camera.updateProjectionMatrix(); }
}
function updateOrbit(dt) {
  let azWant = 0, elWant = 0;
  if (S.ui === 'free' && ptrs.size === 1) {
    const p = [...ptrs.values()][0];
    azWant -= lookAxis(p.x - p.sx) * 0.7 * sens;
    elWant += lookAxis(p.y - p.sy) * 0.45 * sens;
  }
  const rk = 1 - Math.exp(-8 * dt);
  orbit.vaz += (azWant - orbit.vaz) * rk; orbit.vel += (elWant - orbit.vel) * rk;
  orbit.az += orbit.vaz * dt;
  orbit.el = THREE.MathUtils.clamp(orbit.el + orbit.vel * dt, 0.05, 1.35);
  if (keys.ArrowLeft || keys.KeyA) orbit.az -= dt; if (keys.ArrowRight || keys.KeyD) orbit.az += dt; if (keys.ArrowUp || keys.KeyW) orbit.r = Math.max(22, orbit.r - 25 * dt); if (keys.ArrowDown || keys.KeyS) orbit.r = Math.min(190, orbit.r + 25 * dt);
  const p = orbitPose(); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); if (Math.abs(camera.fov - p.fov) > 0.01) { camera.fov = p.fov; camera.updateProjectionMatrix(); }
}

// ---------------- UI wiring ----------------
$('lang').addEventListener('click', (e) => { const b = e.target.closest('button[data-l]'); if (b) { S.lang = b.dataset.l; applyLang(); } });
$('basketBtn').addEventListener('click', openBasket);
$('cardBasket').addEventListener('click', () => { if (S.item && isPlant(S.item)) addToBasket(S.item); });
$('btnMode').addEventListener('click', () => { if (S.ui !== 'free') return; goPreset(S.mode === 'walk' ? 'exterior' : 'reception', S.mode !== 'walk'); });
$('btnQuality').addEventListener('click', (e) => { e.stopPropagation(); toggleSettings(); });
$('setQuality').addEventListener('click', (e) => { e.stopPropagation(); setQuality({ smooth: 'presentation', presentation: 'fast', fast: 'smooth' }[quality] || 'smooth'); });
$('setSens').addEventListener('input', (e) => setSens((+e.target.value) / 100));
$('setWalk').addEventListener('input', (e) => setWalkMul((+e.target.value) / 100));
$('settings').addEventListener('click', (e) => e.stopPropagation());
addEventListener('pointerdown', (e) => { if (!$('settings').classList.contains('hidden') && !e.target.closest('#corner')) toggleSettings(false); });
$('cardOpen').addEventListener('click', () => { if (S.ui === 'zoom' && S.item === 'roundhouse') { openRoundhouse(); return; } if (S.ui === 'zoom' && S.item === 'info' && S.room) { teleportTo(S.room); return; } if (S.ui === 'zoom' && S.item === 'days_site') { window.open(LIVE_URL, '_blank', 'noopener'); return; } if (S.ui === 'zoom' && S.item) openPanel(S.item); });
$('cardBack').addEventListener('click', () => { if (S.ui === 'zoom' && S.item === 'info' && S.room) { selectRoom(null); $('card').classList.add('hidden'); return; } if (S.ui === 'zoom') exitZoom(); });
$('infoMenuClose').addEventListener('click', () => closeInfoUi());
$('infoMenuList').addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]'); if (go) { teleportTo(go.dataset.go); return; }
  const wk = e.target.closest('[data-walk]'); if (wk) { walkToRoom(wk.dataset.walk); return; }
  const row = e.target.closest('li[data-k]'); if (row) selectRoom(row.dataset.k);
});

$('cardGuide').addEventListener('click', () => { if (S.ui === 'zoom' && S.item === 'rhpart') { openRoundhouse(); return; } if (S.ui === 'zoom' && S.item === 'roundhouse') { openPanel('roundhouse'); return; } if (S.ui === 'zoom' && S.item === 'info' && S.room) { walkToRoom(S.room); return; } if (S.ui === 'zoom' && S.room) startGuide(S.room); });
$('cardStart').addEventListener('click', () => { if (S.ui === 'zoom' && STORIES[S.item]) startStory(S.item); });
$('btnStart').addEventListener('click', () => { const id = $('btnStart').dataset.id; if (STORIES[id]) startStory(id); });
$('btnRhDetails').addEventListener('click', () => { if (S.ui === 'free') zoomTo('roundhouse'); });   // v0.7.9: Details card, secondary to the one-tap viewer
$('setSpeak').addEventListener('click', (e) => { e.stopPropagation(); $('sSpeak').click(); });
// v0.9.3 draft: the chip only exists while sound is off; a tap turns sound on (same toggle path, unlocks audio inside the tap)
$('sndOffChip').addEventListener('click', (e) => { e.stopPropagation(); if (isMuted()) { toggleSpeak(); labelSpeak(); labelSetSpeak(); labelTapHear(); } labelSndChip(); });
$('tapHear').addEventListener('click', (e) => { e.stopPropagation(); retrySpeak(); labelTapHear(); });
$('sSpeak').addEventListener('click', () => { const on = toggleSpeak(); labelSpeak(); labelSetSpeak(); labelTapHear(); if (S.ui === 'story' && on && !SP.paused && !(capNow() && capNow().voice === false)) { const c = capNow(); const caps = curS().caps || []; const line = c && c.id ? { id: c.id } : storyLine(SP.cur, caps.indexOf(c)); speak($('caption').textContent, S.lang, { id: line && line.id }); } if (S.ui === 'cards' && on) cards.speakCard(); });
onSpeakChange(() => { labelSpeak(); labelSetSpeak(); labelTapHear(); labelPlayLine(); labelSndChip(); });
$('card').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (S.ui === 'zoom' && S.item === 'maquette') return; if (S.ui === 'zoom' && (ITEMS[S.item] || S.item === 'rhpart') && !(S.item === 'info' && S.room)) openPanel(S.item); });
$('sSkip').addEventListener('click', () => { if (S.ui === 'story') endStory(true); });
// v0.7.8: step back / forward through a story's captions
function storyStep(dir) {
  if (S.ui !== 'story') return; const caps = curS().caps || []; if (!caps.length) return;
  let i = -1; caps.forEach((c, k) => { if (SP.T >= c.t - 0.05) i = k; });
  const j = Math.max(0, Math.min(caps.length - 1, i + dir)); if (dir > 0 && i === caps.length - 1) { endStory(true); return; }
  const target = caps[j].t + 0.01;
  SP.scrub = { from: SP.T, to: target, t: 0, dur: Math.min(1.15, 0.35 + Math.abs(target - SP.T) * 0.12) };
  SP.paused = false; stopSpeak();
}
$('sBack').addEventListener('click', () => storyStep(-1)); $('sNext').addEventListener('click', () => storyStep(1));
$('sReplay').addEventListener('click', () => { if (S.ui === 'story') { SP.T = 0; SP.paused = false; SP.from = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov }; showCaption(); } });
$('sPause').addEventListener('click', () => { SP.paused = !SP.paused; showCaption(); });
$('panelClose').addEventListener('click', closePanel);
$('panelBody').addEventListener('click', (e) => {
  const siteBtn = e.target.closest('[data-days-site]');
  if (siteBtn) { e.preventDefault(); openDaysSite(siteBtn.getAttribute('data-days-site'), siteBtn); return; }
  const b = e.target.closest('[data-days-open]');
  if (!b) return;
  e.preventDefault();
  openPanel(b.getAttribute('data-days-open'));
});

$('panelWrap').addEventListener('click', (e) => { if (e.target === $('panelWrap')) closePanel(); });
addEventListener('resize', resize);

// version badge + cache-busting
const badgeText = (v) => 'v' + v + ' · ' + (S.lang === 'pt' ? 'rascunho' : 'draft');
$('badge').textContent = badgeText(APP_VERSION);
fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((v) => {
  $('badge').textContent = badgeText(v.version);
  if (v.version !== APP_VERSION && !sessionStorage.getItem('ds-reloaded')) { sessionStorage.setItem('ds-reloaded', '1'); location.reload(); }
}).catch(() => {});

// ---------------- v0.5.1: roundhouse viewer (full-screen overlay, separate page in an iframe) ----------------
const RH_URL = 'assets/roundhouse/index.html';
function rhLabel() { const u = U(); $('rhBackLbl').textContent = u.rhClose; $('rhBack').setAttribute('aria-label', u.rhClose); $('rhFrame').title = t(ITEMS.roundhouse.title); }
function openRoundhouse() {
  if (rhOpen) return;
  rhOpen = true; if (S.ui === 'panel') closePanel();
  rhLabel();
  $('rhFrame').src = RH_URL + '?lang=' + S.lang + '&v=' + APP_VERSION + (quality === 'fast' ? '&quality=fast' : '');
  $('rhOverlay').classList.remove('hidden'); document.body.classList.add('rhOpen');
}
function closeRoundhouse() {
  if (!rhOpen) return;
  rhOpen = false; $('rhOverlay').classList.add('hidden'); $('rhFrame').src = 'about:blank'; document.body.classList.remove('rhOpen');
}
$('rhBack').addEventListener('click', closeRoundhouse);
window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.rh === 'close') closeRoundhouse(); });

// ---------------- loop ----------------
const clock = new THREE.Clock(); let t0 = 0, zt = 0; let lod = null;
// v0.9.10 warm-up: shaders compile and textures / geometry upload the first time something is DRAWN, so walking into a room used to freeze for
// a moment. After start-up, one room group at a time (every 4th frame) is drawn once with frustum culling off and its LOD switch forced on,
// so by the time anyone walks there the GPU already has it. Off with ?nowarm.
const warm = { q: [], undo: [], done: false, started: false, skip: 0 };
function warmStart() {
  if (warm.started) return;
  if (qs.has('nowarm') || !lod) { warm.started = warm.done = true; return; }
  warm.started = true;
  const wraps = lod.items.map((it) => it.w);
  const queue = () => { warm.q = [...wraps.map((w) => [w]), W.scene.children.filter((c) => !wraps.includes(c) && !c.isLight)]; };
  // 1) compile every material's shader program of the whole scene (hidden rooms included), in parallel where the browser can. With the
  // post-processing chain the scene renders into a render target, so compile against that target (other colour / tone-map variant).
  if (renderer.compileAsync) {
    try {
      const prev = renderer.getRenderTarget(); if (comp && quality !== 'fast' && !bloomOff) renderer.setRenderTarget(comp.renderTarget1);
      const pr = renderer.compileAsync(W.scene, camera); renderer.setRenderTarget(prev);
      pr.then(queue, queue); return;
    } catch (e) { console.warn('compile', e.message); }
  }
  queue();
}
function warmBefore() {
  if (!warm.started || warm.done) return;
  if (warm.skip-- > 0) return;
  const objs = warm.q.shift(); if (!objs) { warm.done = true; return; }
  warm.skip = 3;
  for (const root of objs) { warm.undo.push([root, root.visible]); root.visible = true; root.traverse((o) => { if (o.frustumCulled) { warm.undo.push([o, null]); o.frustumCulled = false; } }); }
}
function warmAfter() {
  if (!warm.undo.length) return;
  for (const [o, was] of warm.undo) { if (was === null) o.frustumCulled = true; else o.visible = was; }
  warm.undo.length = 0;
}
function frame() {
  if (rhOpen) { clock.getDelta(); requestAnimationFrame(frame); return; }   // the roundhouse overlay has the GPU
  const rawDt = clock.getDelta(); governFps(rawDt); const dt = Math.min(rawDt, 0.08); t0 += dt; zt += dt;
  if (lod) lod.update(camera.position);
  if (lightFix) lightFix.update();
  warmBefore();
  if (S.ui === 'guide' && (joy || anyDragged())) interruptGuide();
  if (W.updateDoors && S.ui !== 'shot') {
    const dests = [];
    if (F && F.p1) dests.push(F.p1);
    if (G && G.P) dests.push(G.P);
    W.updateDoors(dt, camera.position, dests);
  }
  if (!photoView.isOpen() && S.ui === 'zoom' && S.item === 'info') applyInfoCam();
  if (!photoView.isOpen() && W.info && W.info.tickFocus) W.info.tickFocus(camera);
  if (S.ui === 'landing') { landing.t += dt; const p = landingPose(landing.t); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); }
  // v0.8.8: the stage stands ready in the Platform room (separate from the flight/walk chain, or flying and roaming freeze)
  if (STORIES.websites && S.ui !== 'story') { const c = camera.position; STORIES.websites.idle(c.x > 8 && c.x < 22 && c.z > -39 && c.z < -26); }
  if (STORIES.platform && S.ui !== 'story') { const c = camera.position; STORIES.platform.idle(c.x > -21 && c.x < -9 && c.z > -38 && c.z < -25.6); }
  if (photoView.isOpen()) { /* the foreground photo holds the camera still */ } else if (F) stepFlight(dt); else if (S.ui === 'story') stepStory(dt); else if (S.ui === 'guide' || (G && G.timed)) stepGuide(dt); else if (S.ui === 'free') { if (S.mode === 'walk') updateWalk(dt); else updateOrbit(dt); }
  if (zt > 0.25) { zt = 0; if (S.ui === 'free') startBtn(); else if (S.ui !== 'zoom') $('btnStart').classList.add('hidden'); const z = zoneAt(camera.position.x, camera.position.z); updateJBar(); checkInfoNear(); cardsTick(z); W.anim.on = (z && (z.id === 'animation' || z.id === 'design' || z.id === 'hall')) || S.item === 'animation'; tickRoomHook(z); }
  // v0.9.3 draft: the Roundhouse model built in the hall stands right where the Animation zoom camera is (inside it) and its roof edge
  // sits in front of the camera on the tour, so it hid the lower part of the wall screen. Hide it only while the wall screen is the subject.
  if (W.rhHall && W.rhHall.root) { const onScreen = (S.item === 'animation' && (S.ui === 'zoom' || S.ui === 'flying')) || (S.ui === 'story' && SP.cur === 'animation'); if (W.rhHall.root.visible === onScreen) W.rhHall.root.visible = !onScreen; }
  W.tick(dt, t0);
  if (W.houseScreen) W.houseScreen.update(renderer, camera, dt);
  if (W.anim && W.anim.screen) W.anim.screen.update(renderer, camera, dt, !!W.anim.on);   // v0.9.2: house design wall screen (own scene, render target)   // v0.8.5: roundhouse screen (rate-limited, paused off-screen)
  const show = S.ui === 'free' || S.ui === 'guide' || (S.ui === 'flying' && !S.item);
  const pulse = 1 + Math.sin(t0 * 2.6) * 0.1;
  for (const id in W.items) (W.items[id].markers || []).forEach((s) => { s.visible = show; const d = camera.position.distanceTo(s.position); const sc = s.userData.base * pulse * Math.max(1, d / 9); s.scale.set(sc, sc, 1); });
  if (STORIES.work && STORIES.work.idle) STORIES.work.idle(camera.position, S.ui === 'story' && SP.cur === 'work', t0);
  if (comp && quality !== 'fast' && !bloomOff) comp.render(); else renderer.render(W.scene, camera);
  warmAfter();
  requestAnimationFrame(frame);
}

// init
applyLang(); resize(); story.apply(story.dur);   // v0.9.12: the finished house stands on the platform so its parts can be tapped; the tour clears it
 if (W.setQuality) W.setQuality(quality);
if (camera.aspect < 1) Object.assign(orbit, { r: 62, tx: 0, ty: 3, tz: 0, az: 0.28, el: 0.2 }); else Object.assign(orbit, { r: 48, tx: 12, tz: -12, az: 0.3, el: 0.24 });
{ const p = orbitPose(); camera.position.copy(p.pos); camera.quaternion.copy(p.quat); camera.fov = p.fov; camera.updateProjectionMatrix(); }
markPreset(); updateChrome();
initFullscreen(() => S.lang);
if (landing.on) showLanding();
else if (qs.has('lang')) {
  const H = heroPose();
  Object.assign(walk, { x: H.x, z: H.z, yaw: H.yaw, pitch: H.pitch, yawT: H.yaw, pitchT: H.pitch, vx: 0, vz: 0, ux: 0, uz: 0, yawRate: 0, pitchRate: 0 });
  camera.position.set(H.x, EYE, H.z);
  camera.quaternion.copy(H.quat);
  camera.fov = H.fov; camera.updateProjectionMatrix();
  S.mode = 'walk'; setUI('free');
  setTimeout(showHelp, 800);
} else setTimeout(showHelp, 800);
window.__showroom = { warm: () => ({ started: warm.started, done: warm.done, left: warm.q.length }), openBoard, closeBoard, boardGo, BOARD, boardPose, teleportPose, endStory, storyStep, SP, comp: () => comp, tier: () => ({ quality, level: quality === 'presentation' ? 'high' : TIER, tier: TIER, pr: curPR, bloom: !!comp && !bloomOff && quality !== 'fast', gpu: gpuName, fps: gov.lastFps ?? null, lod: lod ? lod.items.length : 0, batches: W.batchInfo }), lodInfo: () => lod, openRoundhouse, closeRoundhouse, chooseLang, heroPose, addToBasket, openBasket, clearBasket, bCount, basket: () => basket, sens: () => sens, setSens, walkMul: () => walkMul, setWalkMul, setQuality, joyState: () => joy && { x: joy.x, y: joy.y }, setJoy: (x, y) => { joy = { id: 'test', x, y }; const s = $('stick'); if (s) s.style.transform = `translate(${x * 38}px,${y * 38}px)`; }, clearJoy: () => { joy = null; const s = $('stick'); if (s) s.style.transform = ''; }, setBView: (v) => { bView = v; if (S.panel === 'basket') renderPanel(); }, S, SP, walk, orbit, camera, goPreset, zoomTo, exitZoom, openPanel, closePanel, startStory, endStory, stories: () => STORIES, startGuide, selectRoom, findPath, collide, pickAt, onTap, story, W, applyLang, PRESETS, openInfo, closeInfoUi, teleportTo, walkToRoom, zoomPose, infoCam, applyInfoCam, resetInfoCam, daysCard, openPanel, isDaysId, J, startJourney, journeyNext, journeyInfo, endJourney, interruptGuide, showJourneyPick, infoStand, cards, openCards, closeCards, cardsGo: (dd) => cards.go(cards.state().cur + dd), cardsOpenDeep: () => cards.deep(), cardsState: () => cards.state(), daysSite, openDaysSite, closeDaysSite, daysSiteTab, daysSiteURL, speakState, toggleSpeak, armSpeak, setMuted, sanitizeSpeak, unlockSpeak, retrySpeak, isBlocked, resolveVoiceUrl, togglePlayLine, playLastLine, lineStatus, audioEl, prefetchIds, houseScreen: () => W.houseScreen && W.houseScreen.info(), animScreen: () => W.anim && W.anim.screen && W.anim.screen.info(), tour, enterCountdown, cancelEnter, enterState: () => !!enterCD, fs: () => ({ ...fsState(), supported: fsSupported(), full: isFull(), btnVisible: !document.getElementById('btnFull').hidden }), CARPET_CRUISE, carpetSpeed, speakHook, speakHookQueue, speakRoomIntro, speakJourneyArrive, speakPlantHook, speakNurserySign, stopHook, skipMotion: () => { if (F) { const f = F; F = null; camera.position.copy(f.p1); camera.quaternion.copy(f.q1); camera.fov = f.f1; camera.updateProjectionMatrix(); f.cb && f.cb(); return 'F'; } if (G) { G.d = G.tot; if (G.timed) G.timed.skip = true; return 'G'; } return ''; } };
// v0.6: far-away detail groups (room props, stories) are hidden; the lobby is always kept
STORIES.work.init();
lod = installLOD(W.scene, { exclude: [W.ext, W.mirror], dist: TS.lod, keep: (b) => b.intersectsBox(new THREE.Box3(new THREE.Vector3(-10, -1, -11), new THREE.Vector3(10, 14, 9))),
  // v0.7.4: detail groups inside the side wings only draw within 15 m (keeps the lobby and courtyard views inside the draw-call budget)
  near: (b) => { const c = b.getCenter(new THREE.Vector3()); return Math.abs(c.x) > 9 && c.z < -8 ? 15 : 0; } });
const lightFix = qs.has('nolightfix') ? null : installLightProxies(W.scene);   // v0.9.10: the light count never changes while walking (see perf.js)
compSamples = TS.samples; makeComposer(renderer, W.scene, camera, { samples: TS.samples }).then((c) => { comp = c; resize(); setTimeout(warmStart, 300); }).catch((e) => { console.warn('bloom off', e.message); setTimeout(warmStart, 300); });
requestAnimationFrame(frame);
