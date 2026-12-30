// v0.7 data-driven room pieces. A room's "pieces" in data/rooms/<id>.json become wall panels, labelled photo placeholders,
// browser frames and simple furniture, with no room-specific JavaScript. Coordinates are world metres (x, y, z).
import * as THREE from 'three';
import { PAINTERS } from './art2.js?v=0.9.14';
const MATS = { copper: 'copper', timber: 'timberDark', char: 'charInt', steel: 'steel', oak: 'oakTop', white: 'whiteInt', stone: 'stone', paper: 'paper', light: 'timberLight' };
export function buildPieces(ctx, room) {
  const { scene, M, frame, view, marker, colBox, blobAt, tex, langDraw, rb } = ctx; const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const out = [];
  for (const p of room.pieces || []) {
    if (p.type === 'panel') {
      const px = p.px || 1024, c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * p.h / p.w);
      const t = tex(c); c.__tex = t; const paint = PAINTERS[p.painter] || PAINTERS.placard;
      langDraw.push((L) => { paint(c, p.data || {}, L); t.needsUpdate = true; });
      // light panel: one pickable art plane (1 draw call) + an unpicked border that batches with the shared material
      const mat = M[MATS[p.frame || 'copper']] || M.copper, b = p.border ?? 0.05;
      const g = new THREE.Group(); g.position.set(p.pos[0], p.pos[1], p.pos[2]); g.rotation.y = p.rotY || 0; scene.add(g);
      const bord = new THREE.Mesh(new THREE.BoxGeometry(p.w + 2 * b, p.h + 2 * b, 0.05), mat); g.add(bord);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); art.position.z = 0.028; g.add(art);
      ctx.pick(art, p.item || room.id, p.view || 0); const f = { g, art, f: bord };
      if (room.id === 'workshop' && p.painter === 'photoSlot' && p.item === 'solar' && p.data && p.data.n >= 1 && p.data.n <= 4) {
        art.userData.solarPhoto = p.data.n - 1; art.name = 'solar-photo-' + p.data.n;
      }
      if (p.stand) { const g = f.g; const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, p.pos[1], 0.06), M.charInt); leg.position.set(0, -p.pos[1] / 2, -0.06); g.add(leg); const ft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.4), M.charInt); ft.position.set(0, -p.pos[1] + 0.02, -0.06); g.add(ft); colBox(p.pos[0], p.pos[2], 0.6, 0.6); }
      if (p.hang) { const top = (p.ceil ?? 4.4) - p.pos[1], len = top - p.h / 2; [-1, 1].forEach((sx) => { const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), M.charInt); cab.position.set(sx * p.w * 0.42, p.h / 2 + len / 2, -0.02); f.g.add(cab); }); }
      out.push(f);
    } else if (p.type === 'box') {
      const [x0, y0, z0] = p.min, [x1, y1, z1] = p.max; const m = rb(x0, y0, z0, x1, y1, z1, M[MATS[p.mat || 'timber']] || M.timberDark, p.r ?? 0.02);
      if (p.item) ctx.pick(m, p.item, 0);
      if (p.col) colBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0); if (p.blob) blobAt((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * 1.3, (z1 - z0) * 1.3);
    } else if (p.type === 'plant') {
      const g = new THREE.Group(); g.position.set(p.pos[0], 0, p.pos[2]); scene.add(g); const s = p.s || 1;
      if (p.tree) {   // v0.7.5: planted in the ground (food-forest edge): trunk + one or two crowns, no pot
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 1.4 * s, 7), M.bark || M.timberDark); tr.position.y = 0.7 * s; g.add(tr);
        const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 1), M.leafDark || M.leaf); cr.position.y = 1.75 * s; cr.scale.set(1, 0.85, 1); cr.rotation.y = p.pos[0]; g.add(cr);
        colBox(p.pos[0], p.pos[2], 0.4 * s, 0.4 * s); blobAt(p.pos[0], p.pos[2], 1.6 * s, 1.6 * s); continue;
      }
      if (p.shrub) { const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 * s, 1), M.boxwood || M.leaf); cr.position.y = 0.3 * s; cr.scale.set(1.2, 0.8, 1.2); g.add(cr); blobAt(p.pos[0], p.pos[2], 1.0 * s, 1.0 * s); continue; }
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.22 * s, 0.5 * s, 16), M.copper); pot.position.y = 0.25 * s; g.add(pot);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 * s, 1), M.leaf || M.boxwood); crown.position.y = 0.85 * s; crown.scale.y = 1.25; g.add(crown);
      colBox(p.pos[0], p.pos[2], 0.6 * s, 0.6 * s); blobAt(p.pos[0], p.pos[2], 0.9 * s, 0.9 * s);
    }
  }
  for (const v of room.views || []) view(v.item || room.id, V(v.center), V(v.normal), v.size, { minD: v.minD, sizeP: v.sizeP });
  for (const mk of room.markers || []) marker(mk.item || room.id, mk.view || 0, V(mk.pos));
  return out;
}
