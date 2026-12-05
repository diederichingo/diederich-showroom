// v0.6.0 performance helpers: static batching (fewer draw calls) and distance LOD for detail groups.
import * as THREE from 'three';

const OK_ATTR = new Set(['position', 'normal', 'uv']);

// Merge static meshes that share a material (and render order) into one mesh per material.
// Meshes with a material array (walls) are split per group first. Transforms are baked in
// relative to the mesh's parent (scene or the exterior group), so the mirror clone still works.
// The original meshes are detached but keep their world matrices, so raycasts against them
// (occluders) still work.
export function batchStatic(meshes, o = {}) {
  const skip = o.skip || new Set();
  const buckets = new Map();
  const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), nm = new THREE.Matrix3();
  let used = 0;
  for (const mesh of meshes) {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || !mesh.visible || skip.has(mesh) || mesh.userData.noBatch) continue;
    let parent = mesh.parent; if (!parent) continue;
    // v0.6.2: with o.roots, static meshes inside static groups merge into their scene-level root (far fewer draw calls)
    // Room meshes (userData.bcell) are also split into ~12 x 7 m cells so a room only draws its own batches.
    let cellKey = '';
    if (o.roots && mesh.userData.bcell) { let r = parent; while (r && !o.roots.has(r) && !r.userData.noBatch) r = r.parent; if (r && o.roots.has(r)) parent = r;
      mesh.updateWorldMatrix(true, false); const wp = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld); cellKey = '|c' + Math.floor((wp.x + 21) / 12) + "," + Math.floor((wp.z + 3) / 7);
      // flat decals and tiny emissive bits (o.global) are cheap to draw anywhere: one batch for the whole building
      const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; if (o.global && ms.every((x) => o.global.has(x))) cellKey = ''; }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (mats.some((x) => !x || x.isShaderMaterial || x.isRawShaderMaterial || x.isPointsMaterial || x.isSpriteMaterial)) continue;
    const g = mesh.geometry; if (!g || !g.attributes.position || g.morphAttributes.position) continue;
    if (Object.keys(g.attributes).some((k) => !OK_ATTR.has(k))) continue;
    mesh.updateWorldMatrix(true, false);
    inv.copy(parent.matrixWorld).invert(); m.multiplyMatrices(inv, mesh.matrixWorld);
    const flip = m.determinant() < 0;
    nm.getNormalMatrix(m);
    const geo = g.index ? g.toNonIndexed() : g;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const groups = Array.isArray(mesh.material) ? (geo.groups.length ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }]) : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }];
    for (const gr of groups) {
      const mat = mats[gr.materialIndex ?? 0]; if (!mat) continue;
      const key = parent.uuid + '|' + mat.uuid + '|' + mesh.renderOrder + '|' + (mesh.castShadow ? 1 : 0) + cellKey;
      let b = buckets.get(key); if (!b) { b = { parent, mat, ro: mesh.renderOrder, parts: [], n: 0, meshes: new Set() }; buckets.set(key, b); }
      const cnt = Math.min(gr.count, geo.attributes.position.count - gr.start);
      b.parts.push({ geo, start: gr.start, count: cnt, m: m.clone(), nm: nm.clone(), flip }); b.n += cnt; b.meshes.add(mesh);
    }
  }
  const out = []; const v = new THREE.Vector3();
  for (const b of buckets.values()) {
    if (b.meshes.size < 2) continue;              // nothing to gain
    const P = new Float32Array(b.n * 3), N = new Float32Array(b.n * 3), UV = new Float32Array(b.n * 2);
    let k = 0;
    for (const p of b.parts) {
      const pa = p.geo.attributes.position, na = p.geo.attributes.normal, ua = p.geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        // flip winding for mirrored transforms: swap the 2nd and 3rd vertex of every triangle
        let j = p.start + i; if (p.flip) { const r = i % 3; if (r === 1) j += 1; else if (r === 2) j -= 1; }
        v.fromBufferAttribute(pa, j).applyMatrix4(p.m); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z;
        v.fromBufferAttribute(na, j).applyMatrix3(p.nm).normalize(); N[k * 3] = v.x; N[k * 3 + 1] = v.y; N[k * 3 + 2] = v.z;
        if (ua) { UV[k * 2] = ua.getX(j); UV[k * 2 + 1] = ua.getY(j); }
        k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const mm = new THREE.Mesh(g, b.mat); mm.renderOrder = b.ro; mm.name = 'batch'; mm.matrixAutoUpdate = false; mm.updateMatrix();
    b.parent.add(mm); out.push(mm);
    for (const s of b.meshes) { if (s.parent) { s.updateWorldMatrix(true, false); s.parent.remove(s); s.matrixAutoUpdate = false; } used++; }
  }
  return { batches: out.length, merged: used };
}

// Detail groups far from the camera are hidden (wrapped in a parent only this code touches,
// so a story or the info model can still show/hide its own group as before).
export function installLOD(scene, o = {}) {
  const exclude = new Set(o.exclude || []);
  const keep = o.keep || (() => false);
  const items = [];
  const kids = scene.children.slice();
  for (const c of kids) {
    if (exclude.has(c) || c.isLight || !(c.isGroup || c.type === 'Object3D') || c.userData.noLOD) continue;
    let meshes = 0; c.traverse((x) => { if (x.isMesh) meshes++; });
    if (meshes < (o.minMeshes ?? 6)) continue;
    const box = new THREE.Box3().setFromObject(c); if (box.isEmpty()) continue;
    const kept = keep(box, c);
    const w = new THREE.Group(); w.name = 'lod'; w.userData.noLOD = true;
    scene.add(w); w.attach(c);
    items.push({ w, box, meshes, kept, near: o.near ? o.near(box, c) : 0 });
  }
  let dist = o.dist ?? 30;
  return {
    items,
    setDist: (d) => { dist = d; },
    update(cam) {
      // v0.8.0: from the east wing, hide west/lobby interiors (they sit in the
      // workshop glass frustum and would blow the desktop draw-call budget).
      const eastWing = cam.x > 9 && cam.z < -14;
      for (const it of items) {
        let vis = it.kept || it.box.distanceToPoint(cam) < (it.near ? Math.min(dist, it.near) : dist);
        if (eastWing && it.box.max.x < 8) vis = false;
        it.w.visible = vis;
      }
    },
  };
}
