// One-way, read-only sync of the final roundhouse design into Aperto Plaza.
// Usage: node tools/sync-roundhouse.mjs [source-folder]      (default: $RH_SRC or /workspace/roundhouse/site-publish)
// The source folder is only read. It is served to a headless browser from memory; nothing is ever written there.
// What is copied: geometry, colours and numbers. No free text, names, labels, textures or coordinates of the site.
// Output: assets/roundhouse/data/model.json + model.bin (gzip-packed meshes for the 3D viewer), js/rooms/roundhouse-data.js (models in the Plaza),
//         js/rooms/roundhouse-info.js (bilingual info cards).
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import { launch } from './pw.mjs';
import { catalogue } from './roundhouse-catalogue.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.resolve(process.argv[2] || process.env.RH_SRC || '/workspace/roundhouse/site-publish');
if (ROOT.startsWith(SRC) || SRC.startsWith(ROOT)) throw new Error('source and target must be separate');
const read = (f) => fs.readFileSync(path.join(SRC, f));
const J = (f) => JSON.parse(read(f).toString('utf8'));
const T = J('data/timber_v9.json'), FD = J('data/foundation_v9.json'), VER = J('version.json').version;

// ---------- in-memory patches of the served copy ----------
function patch(url, buf) {
  if (url === '/js/app.js') return buf + '\nwindow.__sync = { THREE, get house() { return houseGroup; }, get doors() { return doors; }, collide, WALK_START, setIndoor(v) { walkIndoor = v; } };\n';
  if (url === '/js/v9foundation.js') {   // record rebar centrelines instead of heavy tubes
    let s = buf.toString('utf8');
    const rep = (a, b) => { if (!s.includes(a)) throw new Error('patch target missing: ' + a); s = s.replace(a, b); };
    rep('function makeBarMesh(p0, p1, radiusM, mat) {', 'function makeBarMesh(p0, p1, radiusM, mat) { return __bar(p0, p1, radiusM, mat); }\nfunction __bar(a, b, r, mat) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.geometry.userData.bars = [[a.toArray(), b.toArray(), r]]; return m; }\nfunction __unusedBar(p0, p1, radiusM, mat) {');
    rep('function makeTubeMesh(pts, radiusM, mat, closed = false, radialSegs = 7) {', 'function makeTubeMesh(pts, radiusM, mat, closed = false) { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); const b = []; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) b.push([pts[i].toArray(), pts[(i + 1) % pts.length].toArray(), radiusM]); m.geometry.userData.bars = b; return m; }\nfunction __unusedTube(pts, radiusM, mat, closed = false, radialSegs = 7) {');
    rep('function makeLoopSegments(corners, radiusM) {', 'function makeLoopSegments(corners, radiusM) { return corners.map((a, i) => makeBarGeo(a, corners[(i + 1) % corners.length], radiusM)); }\nfunction __unusedLoop(corners, radiusM) {');
    rep('function makeBarGeo(p0, p1, radiusM) {', 'function makeBarGeo(p0, p1, radiusM) { return __bar(p0, p1, radiusM).geometry; }\nfunction __unusedGeo(p0, p1, radiusM) {');
    rep('function mergeGeos(geos) {', 'function mergeGeos(geos) { const g = new THREE.BufferGeometry(); g.userData.bars = geos.filter(Boolean).flatMap((x) => x.userData.bars || []); return g; }\nfunction __unusedMerge(geos) {');
    return s;
  }
  return buf;
}

// ---------- runs inside the page ----------
function extract() {
  const S = window.__sync, THREE = S.THREE, H = S.house, R = window.__roundhouse, F = window.__v9found;
  R.snapDoors(false); H.updateMatrixWorld(true);
  const avg = new Map();
  const texAvg = (t) => {
    if (avg.has(t.source.uuid)) return avg.get(t.source.uuid);
    let c = [1, 1, 1];
    try { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.drawImage(t.image, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (n) { const k = new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace); c = [k.r, k.g, k.b]; } } catch (e) { /* keep white */ }
    avg.set(t.source.uuid, c); return c;
  };
  const colOf = (m) => { const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1); if (m.map && m.map.image) { const a = texAvg(m.map); c.r *= a[0]; c.g *= a[1]; c.b *= a[2]; } const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return [o.r, o.g, o.b].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)); };
  const chunks = new Map();
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  function put(key, meta, mesh, M) {
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material; const g = mesh.geometry; if (!g || !g.attributes.position) return;
    let ch = chunks.get(key); if (!ch) chunks.set(key, ch = { key, ...meta, P: [], N: [], C: [] });
    if (!g.attributes.normal) g.computeVertexNormals();
    const pa = g.attributes.position, na = g.attributes.normal, idx = g.index; const col = colOf(mat); nm.getNormalMatrix(M);
    const flip = M.determinant() < 0; const cnt = idx ? idx.count : pa.count;
    for (let i = 0; i < cnt; i += 3) for (let k = 0; k < 3; k++) {
      const kk = flip ? (k === 1 ? 2 : k === 2 ? 1 : k) : k; const j = idx ? idx.getX(i + kk) : i + kk;
      v.fromBufferAttribute(pa, j).applyMatrix4(M); ch.P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(na, j).applyMatrix3(nm).normalize(); ch.N.push(v.x, v.y, v.z); ch.C.push(col[0], col[1], col[2]);
    }
  }
  const isGlass = (m) => { const mt = m.material; return m.userData.viewLayer === 'glazing' || (mt.transparent && mt.opacity < 0.95); };
  const shown = (m, stop) => { for (let q = m; q && q !== stop; q = q.parent) if (!q.visible) return false; return true; };

  // doors: each leaf in its own pivot frame
  const leafSet = new Set(), doors = [], glass = [], doorBoxes = [];
  const box = new THREE.Box3();
  S.doors.forEach((d, di) => {
    const leaves = [];
    d.leaves.forEach((lf, li) => {
      const p = lf.pivot; leafSet.add(p);
      const parent = d.leaves.findIndex((o) => o !== lf && o.pivot.getObjectById(p.id));
      const frame = parent >= 0 ? new THREE.Matrix4().copy(d.leaves[parent].pivot.matrixWorld).invert().multiply(p.matrixWorld) : p.matrixWorld.clone();
      const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); frame.decompose(pos, q, sc);
      const inv = new THREE.Matrix4().copy(p.matrixWorld).invert();
      const swing = lf.bifold === 'inner' ? -Math.PI : Math.PI / 2 * (lf.sign || 1);
      leaves.push({ parent, pos: pos.toArray(), q: q.toArray(), swing });
      p.traverse((m) => {
        if (!m.isMesh || !shown(m, p)) return;
        for (let o = m.parent; o !== p; o = o.parent) if (d.leaves.some((x) => x.pivot === o)) return;
        const gl = isGlass(m); put('door' + di + '_' + li + (gl ? 'g' : ''), { layer: 'door', door: di, leaf: li, glass: gl }, m, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
        if (d.kind !== 'bathdoor') doorBoxes.push({ di, pts: pts(m) });
      });
    });
    doors.push({ leaves });
  });
  function pts(m) { const a = m.geometry.attributes.position, o = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); o.push([v.x, v.y, v.z]); } return o; }

  const roofBoxes = []; let shedTop = 0, shed = [1e9, -1e9, 1e9, -1e9], wallR = [9, 0];
  const layerOf = (m) => { const l = m.userData.viewLayer, mb = m.userData.member;
    if (l === 'site') return mb === 'ground' || mb === 'compass' ? null : mb === 'earth' ? 'floor' : 'plinth';
    if (l === 'timber' || l === 'steel') return l;
    if (l === 'skin' || l === 'insulation') return 'wall';
    if (l === 'opening' || l === 'door' || l === 'glazing') return 'opening';
    if (l === 'furniture') return 'furniture';
    if (l === 'ceiling') return 'ceiling';
    if (l === 'roofCover') return m.name === 'solar panel' ? 'solar' : 'roof';
    if (l === 'roofEdge') return 'roof';
    return null; };
  const walk = (o) => { for (const c of o.children) {
    if (!c.visible || leafSet.has(c) || c.name === 'v8frame' || c === F.root) continue;
    if (c.isMesh && !c.isInstancedMesh) {
      const L = layerOf(c);
      if (L && c.material && !Array.isArray(c.material)) {
        const gl = isGlass(c); put(L + (gl ? '_g' : '') + (c.material.side === 2 ? '_d' : ''), { layer: L, glass: gl, dbl: c.material.side === 2 }, c, c.matrixWorld);
        if (c.userData.viewLayer === 'glazing') glass.push(pts(c));
        if (c.userData.v9 && c.geometry.type === 'BoxGeometry') { const p = c.geometry.parameters; const e = c.matrixWorld.elements; roofBoxes.push({ kind: /sedum/.test(c.name) ? 'sedum' : /gravel/.test(c.name) ? 'gravel' : c.name === 'solar panel' ? 'solar' : /ballast/.test(c.name) ? 'ballast' : /T&G/.test(c.name) ? 'ceiling' : /OSB/.test(c.name) ? 'deck' : /coping/.test(c.name) && !/lip/.test(c.name) ? 'coping' : '', c: [e[12], e[13], e[14]], ex: [e[0], e[1], e[2]], ey: [e[4], e[5], e[6]], s: [p.width, p.height, p.depth] }); }
        if (c.userData.v9 && /gutter/.test(c.name)) { box.setFromObject(c); const ce = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()); roofBoxes.push({ kind: 'gutter', c: ce.toArray(), ex: [1, 0, 0], ey: [0, 1, 0], s: sz.toArray() }); }
        if (c.userData.viewLayer === 'skin') for (const [x, y, z] of pts(c)) { const r = Math.hypot(x, z);
          if (r > 4.7 && r < 5.3 && y > 1 && y < 2) { wallR[0] = Math.min(wallR[0], r); wallR[1] = Math.max(wallR[1], r); }
          if (x > 5.4 && z > -0.2 && z < 3.2 && y < 4) { shedTop = Math.max(shedTop, y); shed = [Math.min(shed[0], x), Math.max(shed[1], x), Math.min(shed[2], z), Math.max(shed[3], z)]; } }
      }
    }
    walk(c); } };
  walk(H);

  // foundation
  const bars = {};
  F.root.traverse((m) => { if (!m.isMesh) return; const fp = m.userData.foundPick; if (!fp) return;
    if (fp.kind === 'concrete') put('found_' + fp.meta.mark, { layer: 'found', part: fp.meta.mark, glass: false }, m, m.matrixWorld);
    else if (!fp.meta.provisional) { const b = bars[fp.meta.mark] || (bars[fp.meta.mark] = { c: colOf(m.material), s: [] }); for (const s of m.geometry.userData.bars || []) b.s.push(s); } });

  // walkable grid with every door open
  R.snapDoors(true);
  const G = { x0: -8, z0: -8, step: 0.1, nx: 180, nz: 160 }, bits = new Uint8Array(Math.ceil(G.nx * G.nz / 8));
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * G.step, z = G.z0 + j * G.step; const p = { x, z }; S.setIndoor(Math.hypot(x, z) < 5); S.collide(p); if (Math.hypot(p.x - x, p.z - z) < 0.01) { const k = j * G.nx + i; bits[k >> 3] |= 1 << (k & 7); } }
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const f32 = (a) => b64(new Uint8Array(new Float32Array(a).buffer));
  return { chunks: [...chunks.values()].map((c) => ({ ...c, P: f32(c.P), N: f32(c.N), C: b64(new Uint8Array(c.C)) })), doors, glass, doorBoxes, roofBoxes, shed, shedTop, wallR, bars,
    walk: { ...G, bits: b64(bits), start: [S.WALK_START.x, S.WALK_START.z, S.WALK_START.yaw] } };
}

const browser = await launch(); const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
const MIME = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
await page.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host !== 'rh-sync.local') return r.abort();
  const f = path.join(SRC, decodeURIComponent(u.pathname)); if (!f.startsWith(SRC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ status: 200, body: patch(u.pathname, fs.readFileSync(f)), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' }); });
page.on('pageerror', (e) => console.error('source page error:', e.message));
await page.goto('http://rh-sync.local/index.html?v=' + encodeURIComponent(VER) + '&_rh=1');
await page.waitForFunction(() => window.__roundhouse && window.__roundhouse.ready() && window.__v9found, null, { timeout: 240000 });
const X = await page.evaluate(extract);
await browser.close();

// ---------- pack baked meshes: 0.5 mm grid, welded, indexed ----------
const Q = 2000; const bufs = []; let off = 0;
const add = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const o = off; bufs.push(b); off += b.length; const pad = (4 - (off % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } return o; };
const dec = (s, A) => { const b = Buffer.from(s, 'base64'); return new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const chunks = []; let tris = 0;
for (const c of X.chunks) {
  const P = dec(c.P, Float32Array), N = dec(c.N, Float32Array), C = dec(c.C, Uint8Array);
  const map = new Map(), op = [], on = [], oc = [], oi = [];
  const vert = (i) => { const p = [0, 1, 2].map((k) => Math.round(P[i * 3 + k] * Q)), n = [0, 1, 2].map((k) => Math.round(N[i * 3 + k] * 40) * 3), col = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]];
    if (p.some((x) => Math.abs(x) > 32767)) throw new Error('out of range in ' + c.key);
    const k = p.join() + '|' + n.join() + '|' + col.join(); let id = map.get(k); if (id === undefined) { id = op.length / 3; map.set(k, id); op.push(...p); on.push(...n); oc.push(...col); } return id; };
  for (let i = 0; i < P.length / 3; i += 3) { const a = vert(i), b = vert(i + 1), d = vert(i + 2); if (a !== b && b !== d && a !== d) oi.push(a, b, d); }
  if (!oi.length) continue;
  const nv = op.length / 3, big = nv > 65535; tris += oi.length / 3;
  const { P: _p, N: _n, C: _c, key: _k, ...meta } = c;
  chunks.push({ ...meta, nv, ni: oi.length, big, p: add(new Int16Array(op)), n: add(new Int8Array(on)), c: add(new Uint8Array(oc)), i: add(big ? new Uint32Array(oi) : new Uint16Array(oi)) });
}
// rebar: merge collinear runs, store as segments
const rebar = [];
for (const [k, b] of Object.entries(X.bars)) {
  const out = []; let cur = null;
  const dir = (s) => { const d = [0, 1, 2].map((i) => s[1][i] - s[0][i]); const l = Math.hypot(...d) || 1; return d.map((x) => x / l); };
  for (const s of b.s) {
    if (cur && Math.hypot(...[0, 1, 2].map((i) => cur[1][i] - s[0][i])) < 1e-4 && cur[2] === s[2]) { const a = dir([cur[0], cur[3]]), d = dir(s); const len = Math.hypot(...[0, 1, 2].map((i) => s[1][i] - cur[0][i]));
      if (a[0] * d[0] + a[1] * d[1] + a[2] * d[2] > 0.994 && len < 1.2) { cur[1] = s[1]; continue; } }
    cur = [s[0], s[1], s[2], s[1]]; out.push(cur);
  }
  const arr = new Int16Array(out.flatMap((s) => [...s[0], ...s[1]].map((x) => Math.round(x * Q))));
  rebar.push({ c: b.c, r: +(out[0][2]).toFixed(4), n: out.length, o: add(arr) });
}

// ---------- frame ----------
const r4 = (x) => Math.round(x * 10000) / 10000;
const W = (p) => [r4(p[0]), r4(p[2]), r4(-p[1])];
const solid = (s) => {
  if (s.type === 'box') return [0, ...W(s.c), ...W(s.ex), ...W(s.ey), r4(s.L), r4(s.w), r4(s.d)];
  if ((s.type === 'slab' || s.type === 'hex') && s.pts.length === 8) return [1, ...s.pts.flatMap(W)];
  if (s.type === 'cyl') return [2, ...W(s.a), ...W(s.b), r4(s.r)];
  throw new Error('unsupported solid ' + s.type);
};
const ctr = (s) => s.type === 'box' ? W(s.c) : s.type === 'cyl' ? W([0, 1, 2].map((i) => (s.a[i] + s.b[i]) / 2)) : W([0, 1, 2].map((i) => s.pts.reduce((a, p) => a + p[i], 0) / s.pts.length));
function kindOf(p) {
  const m = p.mark, g = p.group || '';
  if (m.startsWith('BB-')) return 'fascia';
  if (/^P\d/.test(m)) return 'post';
  if (m.startsWith('B-')) return 'beam';
  if (m.startsWith('PU-')) return 'purlin';
  if (m.startsWith('KB')) return 'brace';
  if (m.startsWith('RF-')) return 'rafter';
  if (g.startsWith('5') || m.startsWith('SMF') || m.startsWith('U')) return g.startsWith('7') ? 'upper' : 'shed';
  if (g.startsWith('7')) return 'upper';
  if (g.startsWith('6')) return /^SP-/.test(m) ? 'sole' : /^HP-/.test(m) ? 'head' : 'stud';
  return /^IW-P/.test(m) ? 'pole' : 'inner';
}
const MAT = { glulam: 0, df: 1, treated: 1, hardwood: 2, oak: 2 };
const idxOf = new Map();
const pieces = T.pieces.filter((p) => p.solids && p.solids.length).map((p, i) => {
  idxOf.set(p.id, i); const k = kindOf(p), g = p.group || '';
  const sec = (String(p.section).match(/^(Ø?\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)?)/) || [''])[0].replace('x', '×').replace(/(\.\d)\d*/g, '$1');
  const hidden = (/^(SP|HP|SPK|HPK|HW)-/.test(p.mark) && g.startsWith('6')) || g.startsWith('7');
  return { k, m: MAT[p.species || 'df'] ?? 1, sec, len: Math.round(p.cut || 0), ...(hidden ? { h: 1 } : {}), s: p.solids.map(solid) };
});
// fixings grouped into joints
function jointOf(f) {
  const id = f.id, pc = f.pieces.join('|');
  let m;
  if ((m = id.match(/^(?:ANC-|BOLT-)?PB9-(.*)/))) return ['jBase', f.pieces[0]];
  if (/^(?:BOLT-)?SAD9/.test(id)) return ['jSaddle', f.pieces[0]];
  if (/^SCR-PH/.test(id)) return ['jHead', f.pieces[0]];
  if ((m = id.match(/^(?:BOLT-)?(KBS[A-Z])-(?:BR-|HOST-)?(.*)/))) return ['jBrace', m[1] + m[2]];
  if ((m = id.match(/^(?:BOLT-|SCR-)?SPL9-([A-Z]-X-?\d+)/))) return ['jSplice', m[1]];
  if ((m = id.match(/^(?:SCR-PX|ABR90)-([A-Z]-X-?\d+)/))) return ['jCross', m[1]];
  if (/^(?:BOLT-)?RFSPL/.test(id)) return ['jRafter', f.pieces.slice(0, 2).join('|')];
  if (/^ANC-U?SP/.test(id)) return ['jAnchor', id];
  if (/^HPSTRAP/.test(id)) return ['jStrap', pc];
  if (/^(LSTRAP|SCR-SHED)/.test(id)) return ['jShed', f.pieces[0]];
  throw new Error('unknown fixing family: ' + id);
}
const jm = new Map();
for (const f of T.fixings) {
  const [k, g] = jointOf(f); const key = k + ':' + g;
  let j = jm.get(key); if (!j) jm.set(key, j = { k, n: 0, b: 0, pc: new Set(), s: [], cs: [] });
  j.n++; if (f.solids[0].type === 'cyl') j.b++;
  f.pieces.forEach((p) => idxOf.has(p) && j.pc.add(idxOf.get(p)));
  for (const s of f.solids) { j.s.push(solid(s)); j.cs.push(ctr(s)); }
}
const joints = [...jm.values()].map((j) => ({ k: j.k, n: j.n, b: j.b, pc: [...j.pc], c: [0, 1, 2].map((i) => r4(j.cs.reduce((a, c) => a + c[i], 0) / j.cs.length)), s: j.s }));

// ---------- facts ----------
const of = (k) => pieces.filter((p) => p.k === k);
const src = (k) => T.pieces.filter((p) => kindOf(p) === k);
const bm = src('beam')[0]; const pitch = Math.round(Math.atan2(bm.b[2] - bm.a[2], bm.b[1] - bm.a[1]) * 180 / Math.PI);
const xs = src('purlin').flatMap((p) => [p.a[0], p.b[0]]), ys = src('beam').flatMap((p) => [p.a[1], p.b[1]]);
const roof = { x0: Math.min(...xs), x1: Math.max(...xs), z0: -Math.max(...ys), z1: -Math.min(...ys) };
const panels = X.roofBoxes.filter((b) => b.kind === 'solar');
const soffit = (yN) => bm.a[2] + (yN - bm.a[1]) * (bm.b[2] - bm.a[2]) / (bm.b[1] - bm.a[1]) - 0.16;
const facts = { pitch, roofW: r4(roof.x1 - roof.x0), roofD: r4(roof.z1 - roof.z0), beamLen: bm.cut / 1000, posts: of('post').length, purlins: of('purlin').length,
  purlinLines: new Set(src('purlin').map((p) => p.a[1])).size, braces: of('brace').length, rafters: of('rafter').length, rafterLines: new Set(src('rafter').map((p) => p.a[0])).size,
  poles: of('pole').length, braceShoes: joints.filter((j) => j.k === 'jBrace').length, fixings: T.fixings.length, panels: panels.length,
  solarArea: r4(panels.reduce((a, b) => a + b.s[0] * b.s[2], 0)), concrete: FD.totals.concrete_m3, rebar: FD.totals.rebar_kg };
const info = catalogue(facts);
for (const k of [...pieces.map((p) => p.k), ...joints.map((j) => j.k), ...chunks.filter((c) => c.part).map((c) => c.part)]) if (!info[k]) throw new Error('no info card for ' + k);

// ---------- compact model for the Plaza ----------
const r3 = (x) => Math.round(x * 1000) / 1000; const R3 = (a) => a.map(r3);
const ang = (x, z) => Math.atan2(x, z) * 180 / Math.PI;   // degrees from south towards east
function opening(list, door) {
  const P = list.flat(); let cx = 0, cz = 0; P.forEach((p) => { cx += p[0]; cz += p[2]; }); cx /= P.length; cz /= P.length;
  const a0 = ang(cx, cz); let lo = 1e9, hi = -1e9, y0 = 1e9, y1 = -1e9, r = 0;
  for (const [x, y, z] of P) { let d = ang(x, z) - a0; d = ((d + 540) % 360) - 180; lo = Math.min(lo, d); hi = Math.max(hi, d); y0 = Math.min(y0, y); y1 = Math.max(y1, y); r += Math.hypot(x, z); }
  r /= P.length; return { a0: r3(a0 + lo), a1: r3(a0 + hi), y0: r3(y0), y1: r3(y1), r: r3(r), cx, cz, door };
}
const C = FD.concrete, mm = (v) => v / 1000;
const openings = [];
for (const g of X.glass) { const o = opening([g]); if (Math.abs(o.r - 5) < 0.4 && o.y1 - o.y0 > 0.3) openings.push([o.a0, o.a1, o.y0, o.y1, 0]); }
for (const d of C.F1_ring.doors) { const mid = (d.th0_deg + d.th1_deg) / 2; const grp = {}; X.doorBoxes.forEach((b) => (grp[b.di] = grp[b.di] || []).push(b.pts));
  let top = 2.4; for (const l of Object.values(grp)) { const o = opening(l); const a = (((o.a0 + o.a1) / 2) % 360 + 360) % 360; if (Math.abs(a - mid) < 6) top = o.y1; }
  openings.push([r3(d.th0_deg), r3(d.th1_deg), 0, top, 1]); }
const fbox = (k, x0, x1, n0, n1, y0, y1) => [k, ...R3([mm(x0), mm(x1), -mm(n1), -mm(n0), mm(y0), mm(y1)])];
const sq = (k, p, w, y0, y1) => fbox(k, p.x - w / 2, p.x + w / 2, p.y - w / 2, p.y + w / 2, y0, y1);
const f1 = C.F1_ring, f7 = C.F7_shed_trench, f6 = C.F6_east_pads, f3 = C.F3_pads, f4 = C.F4_inner_wall, f8 = C.F8_shed_slab;
const fb = [...f3.corner.positions_mm.map((p) => sq('F3', p, f3.corner.xy_mm, f3.corner.z_bot_mm, f3.corner.z_top_mm)), ...f3.centre.positions_mm.map((p) => sq('F3', p, f3.centre.xy_mm, f3.centre.z_bot_mm, f3.centre.z_top_mm)),
  ...f6.positions_mm.map((p) => sq('F6', p, f6.ped_xy_mm, f6.ped_z_bot_mm, f6.ped_z_top_mm))];
for (const [k, [x0, x1, n0, n1]] of Object.entries(f7.legs_mm)) { if (k === 'E') fb.push(fbox('F7', x0, x1, n0, f7.door_notch_e_mm.y0, 0, f7.z_top_mm), fbox('F7', x0, x1, f7.door_notch_e_mm.y1, n1, 0, f7.z_top_mm)); else fb.push(fbox('F7', x0, x1, n0, n1, 0, f7.z_top_mm)); }
const thin = (a, n) => a.filter((_, i) => i % n === 0 || i === a.length - 1).map(([x, y]) => [r3(mm(x)), r3(-mm(y))]);
const shedDoor = X.doorBoxes.length ? (() => { const grp = {}; X.doorBoxes.forEach((b) => (grp[b.di] = grp[b.di] || []).push(...b.pts)); const l = Object.values(grp).find((P) => P[0][0] > 6.5); return l ? r3(Math.max(...l.map((p) => p[1]))) : 2.1; })() : 2.1;
const KEEP = new Set(['post', 'beam', 'purlin', 'brace', 'rafter', 'fascia', 'sole', 'head']);
const litePieces = T.pieces.filter((p) => p.solids && p.solids.length).map((p, i) => [p, pieces[i]]).filter(([p, q]) => KEEP.has(q.k) || /^UP/.test(p.mark)).map(([p, q]) => ({ k: q.k, m: q.m, sec: q.sec, len: q.len, s: q.s.map((s) => s.map((x, i) => s[0] === 0 && i >= 4 && i < 10 ? x : r3(x))) }));
const liteJoints = joints.filter((j) => ['jBase', 'jSaddle', 'jBrace', 'jSplice'].includes(j.k)).map((j) => ({ k: j.k, n: j.n, b: j.b, c: R3(j.c), s: j.s.filter((s) => s[0] === 0).map((s) => s.map((x, i) => i >= 4 && i < 10 ? x : r3(x))) }));
const ceil = X.roofBoxes.find((b) => b.kind === 'ceiling');
const lite = { facts, roof, tan: Math.tan(pitch * Math.PI / 180), soffit0: r4(soffit(0)), ceil0: r4(ceil.c[1] - ceil.s[1] / 2 + ceil.c[2] * Math.tan(pitch * Math.PI / 180)),
  wall: { r0: r3(X.wallR[0]), r1: r3(X.wallR[1]), y0: mm(f1.z_top_mm) }, openings,
  ring: { r: mm(f1.r_cl_mm), w: mm(f1.w_mm), h: mm(f1.z_top_mm), gaps: f1.doors.map((d) => [r3(d.th0_deg), r3(d.th1_deg)]) },
  found: fb, inner: { w: mm(f4.plinth_w_mm), h: mm(f4.plinth_z_top_mm), pts: thin(f4.plinth_cl_mm, 4) }, slab: f8.poly_mm.filter((_, i, a) => i % 6 === 0 || i >= a.length - 3).map(([x, y]) => [r3(mm(x)), r3(-mm(y))]),
  shed: { legs: Object.values(f7.legs_mm).map(([x0, x1, n0, n1]) => R3([mm(x0), mm(x1), -mm(n1), -mm(n0)])), door: R3([-mm(f7.door_notch_e_mm.y1), -mm(f7.door_notch_e_mm.y0), shedDoor]), top: r3(X.shedTop) },
  cover: X.roofBoxes.filter((b) => b.kind).map((b) => [b.kind, 0, ...R3(b.c), ...b.ex.map(r4), ...b.ey.map(r4), ...R3(b.s)]),
  pieces: litePieces, joints: liteJoints };

// ---------- guard + write ----------
const model = { v: 1, q: Q, facts, roof, tan: lite.tan, cover0: r4(soffit(0) + 0.75), chunks, rebar, doors: X.doors.map((d) => ({ leaves: d.leaves.map((l) => ({ parent: l.parent, pos: l.pos.map(r4), q: l.q.map((x) => +x.toFixed(6)), swing: r4(l.swing) })) })), walk: X.walk, pieces, joints };
const outs = {
  'assets/roundhouse/data/model.json': JSON.stringify(model),
  'js/rooms/roundhouse-data.js': '// Generated by tools/sync-roundhouse.mjs. Do not edit by hand. Metres, x east, y up, z south.\nexport const RHM = ' + JSON.stringify(lite) + ';\n',
  'js/rooms/roundhouse-info.js': '// Generated by tools/sync-roundhouse.mjs. Do not edit by hand.\nexport const RH_FACTS = ' + JSON.stringify(facts) + ';\nexport const RH_INFO = ' + JSON.stringify(info, null, 1) + ';\n',
};
// RH_BAN: path to a private file (kept outside this repo) with one regex alternation of names and places to block
const NAMES = fs.readFileSync(process.env.RH_BAN, 'utf8').trim(); if (!NAMES) throw new Error('RH_BAN is empty');
const BAN = new RegExp('\\b(' + NAMES + ')\\b|€|\\beur\\b|\\beuros?\\b|\\bprices?\\b|\\bcosts?\\b|preço|\\bcustos?\\b', 'i');
for (const [f, s] of Object.entries(outs)) { const hit = s.replace(/"bits":"[^"]*"/, '').match(BAN); if (hit) throw new Error('blocked word in ' + f + ': ' + hit[0]); }
for (const [f, s] of Object.entries(outs)) { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB'); }
fs.writeFileSync(path.join(ROOT, 'assets/roundhouse/data/model.bin'), zlib.gzipSync(Buffer.concat(bufs), { level: 9 }));
console.log('model.bin', (fs.statSync(path.join(ROOT, 'assets/roundhouse/data/model.bin')).size / 1024).toFixed(0) + ' KB,', tris, 'triangles in', chunks.length, 'chunks;', pieces.length, 'timbers,', joints.length, 'joints,', rebar.reduce((a, r) => a + r.n, 0), 'rebar segments');
console.log(JSON.stringify(facts), 'openings', openings.length, 'wall', X.wallR, 'shed', X.shed, X.shedTop);
