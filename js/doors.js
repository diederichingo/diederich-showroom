// Automatic glass sliding / roller doors. Closed by default; open when the visitor is within ~3 m.
import * as THREE from 'three';
import { DOOR_H_LOBBY, DOOR_H_WING } from './config.js?v=0.9.15';

const SENSE = 3.0;
const OPEN_K = 5.2;

function distToOpening(px, pz, d) {
  if (d.axis === 'x') {
    const x = Math.min(d.a1, Math.max(d.a0, px));
    return Math.hypot(px - x, pz - d.fixed);
  }
  const z = Math.min(d.a1, Math.max(d.a0, pz));
  return Math.hypot(px - d.fixed, pz - z);
}

function setCol(c, x0, x1, z0, z1) {
  c.x0 = Math.min(x0, x1); c.x1 = Math.max(x0, x1);
  c.z0 = Math.min(z0, z1); c.z1 = Math.max(z0, z1);
}

export function installDoors({ scene, ext, M, box, bbox, addCol }) {
  const glassM = new THREE.MeshPhysicalMaterial({
    color: 0x9fb4c8, transparent: true, opacity: 0.44, roughness: 0.06, metalness: 0.55,
    envMapIntensity: 0.95, depthWrite: false, side: THREE.DoubleSide,
  });
  const frameM = M.char;
  const doors = [];

  function addSidelight(axis, fixed, a0, a1, h, parent) {
    const mid = (a0 + a1) / 2, w = Math.abs(a1 - a0);
    const f = 0.07;
    if (axis === 'x') {
      box(mid, h / 2, fixed, w - 0.04, h - 0.08, 0.03, glassM, parent);
      box(mid, f / 2, fixed, w, f, 0.09, frameM, parent);
      box(mid, h - f / 2, fixed, w, f, 0.09, frameM, parent);
      box(a0 + f / 2, h / 2, fixed, f, h, 0.09, frameM, parent);
      box(a1 - f / 2, h / 2, fixed, f, h, 0.09, frameM, parent);
      addCol(a0, a1, fixed - 0.06, fixed + 0.06);
    } else {
      box(fixed, h / 2, mid, 0.03, h - 0.08, w - 0.04, glassM, parent);
      box(fixed, f / 2, mid, 0.09, f, w, frameM, parent);
      box(fixed, h - f / 2, mid, 0.09, f, w, frameM, parent);
      box(fixed, h / 2, a0 + f / 2, 0.09, h, f, frameM, parent);
      box(fixed, h / 2, a1 - f / 2, 0.09, h, f, frameM, parent);
      addCol(fixed - 0.06, fixed + 0.06, a0, a1);
    }
  }

  function frameOpening(axis, fixed, a0, a1, h, parent) {
    // Frame only around the opening: jambs + lintel. No transom, no mid-rail, no threshold bar at eye level.
    const mid = (a0 + a1) / 2, span = a1 - a0;
    const lintel = 0.14, jamb = 0.14, JP = 0.012, LD = 0.014;
    if (axis === 'x') {
      // v0.8.2: the frame no longer shares planes with the wall around it (jamb face == wall end face, lintel underside == header
      // underside, bar top == floor top all z-fought in the doorway): jambs stand 12 mm proud into the opening, the lintel hangs 14 mm
      // lower, the floor contact bar sits 4 mm above the floor slab.
      box(mid, h + (lintel - LD) / 2, fixed, span + 0.18, lintel + LD, 0.16, frameM, parent);
      box(a0 - (jamb - JP) / 2, h / 2, fixed, jamb + JP, h + lintel, 0.14, frameM, parent);
      box(a1 + (jamb - JP) / 2, h / 2, fixed, jamb + JP, h + lintel, 0.14, frameM, parent);
      box(mid, 0.012, fixed, span + 0.1 - 2 * JP, 0.024, 0.12, frameM, parent);   // threshold bar: top at 24 mm (floor slab top is 20 mm)
    } else {
      box(fixed, h + (lintel - LD) / 2, mid, 0.16, lintel + LD, span + 0.18, frameM, parent);
      box(fixed, h / 2, a0 - (jamb - JP) / 2, 0.14, h + lintel, jamb + JP, frameM, parent);
      box(fixed, h / 2, a1 + (jamb - JP) / 2, 0.14, h + lintel, jamb + JP, frameM, parent);
      box(fixed, 0.012, mid, 0.12, 0.024, span + 0.1 - 2 * JP, frameM, parent);
    }
  }

  function makeLeaf(axis, h, leafW, side, parent) {
    const leaf = new THREE.Group(); parent.add(leaf);
    const paneW = leafW - 0.04, f = 0.07;
    if (axis === 'x') {
      box(0, h / 2, 0, paneW - 0.08, h - 0.14, 0.03, glassM, leaf);
      box(0, f / 2 + 0.02, 0, paneW, f, 0.08, frameM, leaf);
      box(0, h - f / 2 - 0.02, 0, paneW, f, 0.08, frameM, leaf);
      box(-paneW / 2 + f / 2, h / 2, 0, f, h - 0.04, 0.08, frameM, leaf);
      box(paneW / 2 - f / 2, h / 2, 0, f, h - 0.04, 0.08, frameM, leaf);
      box(side * paneW * 0.22, 1.05, 0, 0.03, 0.36, 0.05, M.copper, leaf);
    } else {
      box(0, h / 2, 0, 0.03, h - 0.14, paneW - 0.08, glassM, leaf);
      box(0, f / 2 + 0.02, 0, 0.08, f, paneW, frameM, leaf);
      box(0, h - f / 2 - 0.02, 0, 0.08, f, paneW, frameM, leaf);
      box(0, h / 2, -paneW / 2 + f / 2, 0.08, h - 0.04, f, frameM, leaf);
      box(0, h / 2, paneW / 2 - f / 2, 0.08, h - 0.04, f, frameM, leaf);
      box(0, 1.05, side * paneW * 0.22, 0.05, 0.36, 0.03, M.copper, leaf);
    }
    return leaf;
  }

  function addPortal(axis, fixed, a0, a1, h, parent) {
    const mid = (a0 + a1) / 2, span = a1 - a0;
    frameOpening(axis, fixed, a0, a1, h, parent);
    if (axis === 'x') {
      box(mid, 0.015, fixed, span + 0.22, 0.03, 0.45, M.stone, parent);
      box(mid, 0.075, fixed + 0.02, span - 0.12, 0.02, 0.1, M.led, parent);
      box(mid, h + 0.015, fixed, span + 0.16, 0.035, 0.07, M.led, parent);
      box(a0 - 0.035, h / 2, fixed, 0.035, h, 0.07, M.led, parent);
      box(a1 + 0.035, h / 2, fixed, 0.035, h, 0.07, M.led, parent);
    } else {
      box(fixed, 0.015, mid, 0.45, 0.03, span + 0.22, M.stone, parent);
      box(fixed + 0.02, 0.075, mid, 0.1, 0.02, span - 0.12, M.led, parent);
      box(fixed, h + 0.015, mid, 0.07, 0.035, span + 0.16, M.led, parent);
      box(fixed, h / 2, a0 - 0.035, 0.07, h, 0.035, M.led, parent);
      box(fixed, h / 2, a1 + 0.035, 0.07, h, 0.035, M.led, parent);
    }
  }

  function addSlide(spec) {
    const { axis, fixed, a0, a1, h } = spec;
    const n = spec.leaves || 2;
    const pocket = spec.pocket !== false;   // default: leaves fully clear the opening
    const off = spec.offset ?? (axis === 'x' ? 0.09 : 0.09);
    const parent = spec.parent || scene;
    const mid = (a0 + a1) / 2, span = a1 - a0, leafW = span / n;
    const group = new THREE.Group(); parent.add(group);
    if (spec.portal) addPortal(axis, fixed, a0, a1, h, group);
    else frameOpening(axis, fixed, a0, a1, h, group);
    const full = addCol(0, 0, 0, 0, { door: true });
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const side = i < n / 2 ? -1 : 1;
      const leaf = makeLeaf(axis, h, leafW, side, group);
      const u0 = a0 + (i + 0.5) * leafW;
      const col = addCol(0, 0, 0, 0, { door: true });
      leaves.push({ leaf, side, u0, col });
    }
    const travel = pocket ? leafW * (n / 2) : Math.max(0.2, leafW - 0.07);
    const apply = (amt) => {
      const slide = amt * travel;
      const half = leafW / 2 + (n === 2 && !pocket ? 0.05 : 0.02);
      const open = amt > 0.9;
      if (amt < 0.18) {
        if (axis === 'x') setCol(full, a0, a1, fixed - 0.08, fixed + 0.08);
        else setCol(full, fixed - 0.08, fixed + 0.08, a0, a1);
      } else {
        setCol(full, 0, 0, 0, 0);
      }
      leaves.forEach(({ leaf, side, u0, col }) => {
        const u = u0 + side * slide;
        if (axis === 'x') {
          leaf.position.set(u, 0, fixed + off);
          if (open) setCol(col, 0, 0, 0, 0);
          else setCol(col, u - half, u + half, fixed + off - 0.08, fixed + off + 0.08);
        } else {
          leaf.position.set(fixed + off, 0, u);
          if (open) setCol(col, 0, 0, 0, 0);
          else setCol(col, fixed + off - 0.08, fixed + off + 0.08, u - half, u + half);
        }
      });
    };
    apply(0);
    doors.push({ ...spec, amt: 0, apply });
  }

  function addRoller(spec) {
    const { axis, fixed, a0, a1, h } = spec;
    const parent = spec.parent || scene;
    const mid = (a0 + a1) / 2, span = a1 - a0;
    const group = new THREE.Group(); parent.add(group);
    frameOpening(axis, fixed, a0, a1, h, group);
    // housing box above the opening
    if (axis === 'x') box(mid, h + 0.22, fixed, span + 0.3, 0.28, 0.28, frameM, group);
    else box(fixed, h + 0.22, mid, 0.28, 0.28, span + 0.3, frameM, group);
    const curtain = new THREE.Group(); group.add(curtain);
    const slats = 11;
    for (let i = 0; i < slats; i++) {
      const y = (i + 0.5) / slats * h;
      const slatH = h / slats - 0.012;
      if (axis === 'x') box(mid, y, fixed, span - 0.08, slatH, 0.05, i % 4 === 2 ? glassM : frameM, curtain);
      else box(fixed, y, mid, 0.05, slatH, span - 0.08, i % 4 === 2 ? glassM : frameM, curtain);
    }
    const col = addCol(0, 0, 0, 0, { door: true });
    const apply = (amt) => {
      curtain.position.y = amt * (h + 0.15);
      curtain.visible = amt < 0.98;
      if (amt > 0.88) setCol(col, 0, 0, 0, 0);
      else if (axis === 'x') setCol(col, a0, a1, fixed - 0.1, fixed + 0.1);
      else setCol(col, fixed - 0.1, fixed + 0.1, a0, a1);
    };
    apply(0);
    doors.push({ ...spec, amt: 0, apply });
  }

  // ---- all building passages ----
  // Main entrance under the full arch: four leaves that slide into the facade pockets,
  // plus a lit threshold so the doorway is obvious. No fixed sidelights in the opening.
  const zg = 4.42;
  addSlide({ id: 'entrance', axis: 'x', fixed: zg, a0: -4.15, a1: 4.15, h: DOOR_H_LOBBY, parent: ext, leaves: 4, pocket: true, portal: true });

  // Inner vestibule door, same width, slightly in front of the lobby wall so leaves can pocket
  addSlide({ id: 'lobbyFront', axis: 'x', fixed: 3.16, a0: -4.15, a1: 4.15, h: DOOR_H_LOBBY, leaves: 4, pocket: true, portal: true });
  addSlide({ id: 'courtyard', axis: 'x', fixed: -10, a0: -2, a1: 2, h: DOOR_H_LOBBY, pocket: true });
  addSlide({ id: 'officeWing', axis: 'z', fixed: -9, a0: -7.2, a1: -4.8, h: DOOR_H_LOBBY, pocket: true });
  addSlide({ id: 'daysWing', axis: 'z', fixed: 9, a0: -7.2, a1: -4.8, h: DOOR_H_LOBBY, pocket: true });
  if (false) [-10, -17, -24, -31].forEach((z, i) => addSlide({ id: 'office' + i, axis: 'x', fixed: z, a0: -13, a1: -11, h: DOOR_H_WING, pocket: true }));
  addSlide({ id: 'rentalCourt', axis: 'z', fixed: -9, a0: -34.5, a1: -32.5, h: DOOR_H_WING, pocket: true });
  addSlide({ id: 'platformHall', axis: 'x', fixed: -27, a0: -11.9, a1: -10.1, h: DOOR_H_WING, pocket: true });   // v0.8.8: House process hall <-> Aperto Platform room
  addSlide({ id: 'daysShop', axis: 'x', fixed: -10, a0: 13, a1: 16, h: DOOR_H_WING, pocket: true });
  addSlide({ id: 'shopCourt', axis: 'z', fixed: 9, a0: -19.5, a1: -17.5, h: DOOR_H_WING, pocket: true });
  addSlide({ id: 'yardCourt', axis: 'z', fixed: 9, a0: -34, a1: -32, h: DOOR_H_WING, pocket: true });
  addRoller({ id: 'shopYard', axis: 'x', fixed: -28, a0: 12, a1: 18, h: DOOR_H_WING });
  addRoller({ id: 'yardEast', axis: 'z', fixed: 21, a0: -35, a1: -29.5, h: DOOR_H_WING, parent: ext });

  function updateDoors(dt, visitor, dests = []) {
    const px = visitor.x, pz = visitor.z;
    for (const d of doors) {
      let want = distToOpening(px, pz, d) < SENSE;
      if (!want) {
        for (const p of dests) {
          if (p && distToOpening(p.x ?? p.X, p.z ?? p.Z, d) < SENSE) { want = true; break; }
        }
      }
      const tgt = want ? 1 : 0;
      d.amt += (tgt - d.amt) * (1 - Math.exp(-OPEN_K * dt));
      if (Math.abs(d.amt - tgt) < 0.003) d.amt = tgt;
      d.apply(d.amt);
    }
  }

  return { doors, updateDoors };
}
