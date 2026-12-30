// v0.3 courtyard garden nursery: ten display plants along the west side of the courtyard (procedural, low-poly).
import * as THREE from 'three';
import { PLANTS, NURSERY } from './plants.js?v=0.9.13';
export function buildNursery(A) {
  const { scene, M, cyl, box, bbox, pick, view, marker, colBox, langDraw, tex, tickers } = A;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, emissive: 0x10200f, emissiveIntensity: 0.25, ...o });   // v0.6.1: smooth, softer shapes
  const terra = mat(0xb5653a, { roughness: 0.9, flatShading: false, emissive: 0x000000 }), bark = mat(0x5e4a3a, { emissive: 0 });
  const blob = (g, x, y, z, sx, sy, sz, m, det = 2) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, Math.max(det, 2)), m); b.position.set(x, y, z); b.scale.set(sx, sy, sz); b.rotation.set(x * 3.1, z * 1.7, 0); g.add(b); return b; };
  const dots = (g, n, r, y0, y1, m, size, seed = 1) => { const geo = new THREE.IcosahedronGeometry(size, 0); const im = new THREE.InstancedMesh(geo, m, n); const d = new THREE.Object3D(); let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r; d.position.set(Math.cos(a) * rr, y0 + rnd() * (y1 - y0), Math.sin(a) * rr); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } g.add(im); return im; };
  const spikes = (g, n, r, h, m, w = 0.012, tilt = 0.25, seed = 3, y = 0) => { const geo = new THREE.ConeGeometry(w, h, 4); geo.translate(0, h / 2, 0); const im = new THREE.InstancedMesh(geo, m, n); const d = new THREE.Object3D(); let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * r; d.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); d.rotation.set(Math.sin(a) * tilt * rnd() * 2, 0, -Math.cos(a) * tilt * rnd() * 2); d.scale.setScalar(0.7 + rnd() * 0.5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } g.add(im); return im; };
  const trunk = (g, h, r0 = 0.06, r1 = 0.1, lean = 0) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 7), bark); t.position.y = h / 2; t.rotation.z = lean; g.add(t); return t; };

  const MODELS = {
    olive: (g) => { const t = trunk(g, 1.5, 0.07, 0.16, 0.08); t.position.y = 0.75; const m = mat(0x8c9c78); [[0, 2.0, 0, 0.8], [0.45, 1.75, 0.2, 0.55], [-0.4, 1.85, -0.15, 0.6], [0.1, 2.35, -0.2, 0.5]].forEach(([x, y, z, r]) => blob(g, x, y, z, r, r * 0.6, r, m)); return 2.6; },
    fig: (g) => { trunk(g, 1.1, 0.07, 0.12); const m = mat(0x4f7d3a); [[0, 1.7, 0, 0.85], [0.5, 1.5, 0.3, 0.6], [-0.5, 1.55, -0.2, 0.62]].forEach(([x, y, z, r]) => blob(g, x, y, z, r, r * 0.75, r, m, 0)); dots(g, 14, 0.9, 1.1, 2.1, mat(0x5b3a5e), 0.06, 5); return 2.4; },
    pomegranate: (g) => { trunk(g, 0.9, 0.05, 0.09); const m = mat(0x3f6e34); [[0, 1.45, 0, 0.7], [0.35, 1.25, 0.25, 0.5], [-0.35, 1.3, -0.2, 0.5]].forEach(([x, y, z, r]) => blob(g, x, y, z, r, r * 0.85, r, m)); dots(g, 12, 0.75, 1.0, 1.8, mat(0xc8302a, { emissive: 0x300505 }), 0.07, 9); return 2.1; },
    loquat: (g) => { trunk(g, 1.1, 0.07, 0.12); const m = mat(0x2f5a32); [[0, 1.75, 0, 0.8], [0.4, 1.5, 0.3, 0.55], [-0.45, 1.55, -0.1, 0.6]].forEach(([x, y, z, r]) => blob(g, x, y, z, r, r * 0.8, r, m, 0)); dots(g, 16, 0.85, 1.2, 2.0, mat(0xf0a030, { emissive: 0x402000 }), 0.055, 11); return 2.5; },
    bamboo: (g) => { const cm = mat(0x7d9a3a, { flatShading: false }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.08 + (i % 4) * 0.07, h = 2.4 + (i % 3) * 0.5; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, h, 6), cm); c.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); c.rotation.set(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06); g.add(c); }
      const lm = mat(0x6a9a46); [[0, 2.6, 0, 0.5], [0.2, 2.1, 0.1, 0.4], [-0.15, 2.9, -0.1, 0.35], [0.05, 1.6, -0.2, 0.3]].forEach(([x, y, z, r]) => blob(g, x, y, z, r, r * 1.3, r, lm, 0)); return 3.2; },
    lavender: (g) => { blob(g, 0, 0.32, 0, 0.36, 0.26, 0.36, mat(0x7f9076)); spikes(g, 46, 0.32, 0.28, mat(0x7b4fb0, { emissive: 0x1a0a30 }), 0.02, 0.35, 7, 0.38); return 0.8; },
    rosemary: (g) => { blob(g, 0, 0.42, 0, 0.42, 0.4, 0.42, mat(0x3d5a3c)); spikes(g, 60, 0.34, 0.35, mat(0x34503a), 0.015, 0.5, 13, 0.4); dots(g, 18, 0.4, 0.45, 0.8, mat(0x9fb6e8), 0.025, 17); return 1.0; },
    thyme: (g) => { blob(g, 0, 0.16, 0, 0.34, 0.14, 0.34, mat(0x6f8268)); dots(g, 40, 0.32, 0.2, 0.3, mat(0xf3eee6), 0.022, 19); return 0.5; },
    yarrow: (g) => { spikes(g, 40, 0.25, 0.5, mat(0x5f8a4a), 0.014, 0.3, 23, 0.25); const fm = mat(0xf2ecd8, { emissive: 0x202018 }); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.12 + (i % 3) * 0.08; const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.03, 10), fm); f.position.set(Math.cos(a) * r, 0.78 + (i % 3) * 0.08, Math.sin(a) * r); g.add(f); } return 1.0; },
    lemongrass: (g) => { spikes(g, 70, 0.14, 0.95, mat(0x8fb05a), 0.02, 0.6, 29, 0.25); return 1.2; },
  };
  const SMALL = { lavender: 1, rosemary: 1, thyme: 1, yarrow: 1, lemongrass: 1 };

  const X0 = -6.1; const out = { plants: [] };
  // nursery sign at the courtyard entrance (language-dependent)
  const sc = document.createElement('canvas'); sc.width = 900; sc.height = 300; const sm = new THREE.MeshBasicMaterial({ map: tex(sc), toneMapped: false });
  const sg = new THREE.Group(); sg.position.set(-4.0, 0, -11.2); sg.rotation.y = 0.6; scene.add(sg); box(0, 0.9, 0, 1.9, 0.68, 0.06, M.timber, sg); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), sm); sp.position.set(0, 0.9, 0.035); sg.add(sp); [-0.8, 0.8].forEach((x) => box(x, 0.3, 0, 0.06, 0.6, 0.06, M.char, sg)); colBox(-4.0, -11.2, 1.6, 0.6);
  langDraw.push((L) => { const x = sc.getContext('2d'); x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 900, 300); x.fillStyle = '#2f4a2a'; x.textAlign = 'center'; x.font = '700 120px Georgia, serif'; x.fillText(NURSERY.title[L] ?? NURSERY.title.en, 450, 150); x.font = '40px sans-serif'; x.fillStyle = '#6b5a3a'; x.fillText((NURSERY.tagline[L] ?? NURSERY.tagline.en), 450, 230); sm.map.needsUpdate = true; });

  PLANTS.forEach((p, i) => {
    // v0.8.4: row ends at z≈-31 so nothing stands in front of the rentalCourt glass door (z -34.5..-32.5)
    const id = 'plant_' + p.id, z = -13.4 - i * 1.95, small = !!SMALL[p.kind];
    const g = new THREE.Group(); g.position.set(X0, 0, z); scene.add(g);
    // stand: big terracotta pot for trees, a low timber bench with the pot raised for herbs
    let base = 0;
    if (small) { const b = new THREE.Group(); g.add(b); bbox(-0.55, 0.0, -0.55, 0.55, 0.06, 0.55, M.timber, b).position.y = 0.48; [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([x, zz]) => box(x, 0.24, zz, 0.06, 0.48, 0.06, M.char, b)); base = 0.51; }
    const pr = small ? 0.26 : 0.46, ph = small ? 0.3 : 0.6; const pot = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 0.78, ph, 20), terra); pot.position.y = base + ph / 2; g.add(pot);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.94, 20), M.soil); soil.rotation.x = -Math.PI / 2; soil.position.y = base + ph - 0.03; g.add(soil);
    const pg = new THREE.Group(); pg.position.y = base + ph - 0.05; g.add(pg); const h = MODELS[p.kind](pg) + pg.position.y;
    // name stake (language-dependent)
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 200; const lm = new THREE.MeshBasicMaterial({ map: tex(lc), toneMapped: false });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.195), lm); lab.position.set(0.62, 0.62, 0.0); lab.rotation.set(-0.5, Math.PI / 2, 0, 'YXZ'); g.add(lab); box(0.62, 0.28, 0.0, 0.03, 0.56, 0.03, M.char, g);
    langDraw.push((L) => { const x = lc.getContext('2d'); x.fillStyle = '#f6f1e6'; x.fillRect(0, 0, 512, 200); x.fillStyle = '#b4693a'; x.fillRect(0, 0, 512, 10); x.fillStyle = '#2b2e31'; x.textAlign = 'center'; x.font = '700 50px Georgia, serif'; x.fillText(p.title[L] ?? p.title.en, 256, 92, 490); x.font = 'italic 34px Georgia, serif'; x.fillStyle = '#5a6a4a'; x.fillText(p.latin, 256, 150, 490); lm.map.needsUpdate = true; });
    g.traverse((m) => m.isMesh && pick(m, id, 0)); lab.userData.item = id;
    colBox(X0, z, small ? 1.2 : 1.1, small ? 1.2 : 1.1);
    const vh = Math.max(1.4, h + 0.2); view(id, V(X0, vh / 2, z), V(1, 0, 0.12), { w: 1.9, h: vh }, { sizeP: { w: 1.6, h: vh * 1.05 }, minD: 2.0 }); marker(id, 0, V(X0, h + 0.3, z));
    // gentle sway
    const ph0 = i * 1.3; tickers.push((dt, t) => { pg.rotation.z = Math.sin(t * 0.9 + ph0) * 0.015; pg.rotation.x = Math.cos(t * 0.7 + ph0) * 0.012; });
    out.plants.push({ id, z, h });
  });
  return out;
}
