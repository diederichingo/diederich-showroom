// v0.7.2 room transforms. A room is built in its home coordinates, then moved as a whole:
// xf = { rot, px, pz, dx, dz }: rotate by rot (radians, about +y) around (px, pz), then shift by (dx, dz).
import * as THREE from 'three';
const UP = new THREE.Vector3(0, 1, 0);
export const isXf = (xf) => !!xf && (xf.rot || xf.dx || xf.dz);
export function xfXZ(xf, x, z) {
  const r = xf.rot || 0, c = Math.cos(r), s = Math.sin(r), px = xf.px || 0, pz = xf.pz || 0, ux = x - px, uz = z - pz;
  return [px + ux * c + uz * s + (xf.dx || 0), pz - ux * s + uz * c + (xf.dz || 0)];
}
export function xfVec(xf, v) { const [x, z] = xfXZ(xf, v.x, v.z); v.x = x; v.z = z; return v; }
export function xfDir(xf, v) { const r = xf.rot || 0, c = Math.cos(r), s = Math.sin(r), x = v.x, z = v.z; v.x = x * c + z * s; v.z = -x * s + z * c; return v; }
export function xfObject(xf, o) { xfVec(xf, o.position); if (xf.rot) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, xf.rot)); o.updateMatrixWorld(true); }
export function xfBox(xf, b) {   // axis-aligned {x0,x1,z0,z1}; exact for quarter turns
  const p = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].map(([x, z]) => xfXZ(xf, x, z));
  b.x0 = Math.min(...p.map((q) => q[0])); b.x1 = Math.max(...p.map((q) => q[0])); b.z0 = Math.min(...p.map((q) => q[1])); b.z1 = Math.max(...p.map((q) => q[1])); return b;
}
// wrap a story whose camera path is in world coordinates
export function xfStoryPath(xf, story) {
  const path = story.path; story.path = (T) => { const p = path(T); xfVec(xf, p.pos); xfVec(xf, p.look); return p; }; return story;
}
