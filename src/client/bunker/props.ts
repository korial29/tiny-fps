// The bunker's small things (the user, 2026-11-29: "much more detailed"), drawn only, in flat
// colours over the rooms of bunker/rooms.ts: the numbers stencilled on the hatch's leaves, the
// doorways' lintels and an open steel door, the stair's handrails, cable trays and conduits, an
// extinguisher and an electrical panel in the corridor; footlockers, ladders, a table and chairs,
// a bookshelf, a record player, posters and a rug in the dormitory; a workbench under a pegboard
// of tools, shelves of ammunition cans and a cleaning table in the armoury; a kitchen corner, a
// pantry of tins, a sofa, a second desk and its printer, filing cabinets and a wall map in the
// computer room. Nothing here collides: it stands clear of the ways a runner walks.
import { BUNKER, CEIL, STEP, ZED } from '../../shared/beach';
import type { Vec3 } from '../mesh';
import { bar, slab } from '../station/kit';
import type { Out } from '../station/kit';
import { GLYPH } from './font';
import { obox } from './hatch';

const MID = ZED / 2;

/** A box between two corners in any order, on layer -1 unless told. */
const sl = (o: Out, a: Vec3, b: Vec3, rgb: number[], layer = -1) =>
  slab(
    o,
    [0, 1, 2].map(k => Math.min(a[k], b[k])) as Vec3,
    [0, 1, 2].map(k => Math.max(a[k], b[k])) as Vec3,
    rgb,
    layer,
  );

const STEEL = [0.32, 0.33, 0.33];
const DARK = [0.06, 0.06, 0.07];
const OLIVE = [0.27, 0.31, 0.22];
const CREAM = [0.7, 0.66, 0.54];
const WHITE = [0.82, 0.8, 0.72];
const RED = [0.62, 0.08, 0.06];
const YELLOW = [0.85, 0.65, 0.1];
const WOOD = [0.38, 0.25, 0.13];
const PALE = [0.55, 0.4, 0.24];
const BROWN = [0.3, 0.19, 0.11];
const GREEN = [0.22, 0.3, 0.17];
const BEIGE = [0.6, 0.55, 0.43];
const ORANGE = [0.7, 0.33, 0.08];
const TEAL = [0.1, 0.36, 0.38];
const SPINES = [RED, TEAL, YELLOW, GREEN, ORANGE, BROWN, CREAM, [0.2, 0.22, 0.45]];

/** A small hash in [0, 1). */
const hash = (i: number, j: number) => {
  const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return h - Math.floor(h);
};

/** The numbers, stencilled in white along each leaf of the hatch, read from outside. */
const NUMBERS = '4 8 15 16 23 42';

const numbers = (o: Out) => {
  const { HATCH, W, ROOF } = BUNKER;
  const OPEN = 0.35;
  const [x0, x1] = HATCH;
  const mid = (x0 + x1) / 2;
  const y1 = ROOF + 0.14;
  const dot = 0.045;
  const wide = (6 * NUMBERS.length - 1) * dot;
  for (const s of [-1, 1]) {
    const hinge: Vec3 = [mid, y1 + 0.03, MID + s * W];
    const up: Vec3 = [0, Math.cos(OPEN), s * Math.sin(OPEN)];
    const n: Vec3 = [0, -Math.sin(OPEN), s * Math.cos(OPEN)];
    // Seen from outside the north leaf's text runs toward +x, the south's toward -x.
    const dir = s;
    [...NUMBERS].forEach((c, k) => {
      for (const [i, j] of GLYPH[c] ?? []) {
        const along = -wide / 2 + (6 * k + i + 0.5) * dot;
        const kk = 1.62 - (j + 0.5) * dot;
        const at: Vec3 = [
          mid + dir * along,
          hinge[1] + up[1] * kk + n[1] * 0.083,
          hinge[2] + up[2] * kk + n[2] * 0.083,
        ];
        obox(o, at, [[1, 0, 0], up, n], [dot * 0.45, dot * 0.45, 0.004], WHITE);
      }
    });
  }
};

/** A chair at (x, z) on the floor y, its back toward `bx`, `bz` (one of them 0). */
const chair = (o: Out, x: number, z: number, y: number, bx: number, bz: number, rgb = WOOD) => {
  for (const dx of [-0.2, 0.2]) {
    for (const dz of [-0.2, 0.2]) {
      sl(o, [x + dx - 0.02, y, z + dz - 0.02], [x + dx + 0.02, y + 0.45, z + dz + 0.02], STEEL);
    }
  }
  sl(o, [x - 0.23, y + 0.45, z - 0.23], [x + 0.23, y + 0.5, z + 0.23], rgb);
  const [cx, cz] = [x + bx * 0.22, z + bz * 0.22];
  const [hx, hz] = bx ? [0.02, 0.23] : [0.23, 0.02];
  sl(o, [cx - hx, y + 0.5, cz - hz], [cx + hx, y + 0.95, cz + hz], rgb);
};

/** A table at x0..x1, z0..z1 on the floor y, its top at y + h. */
const table = (o: Out, [x0, z0, x1, z1]: number[], y: number, h: number, top = WOOD) => {
  for (const x of [x0 + 0.06, x1 - 0.06]) {
    for (const z of [z0 + 0.06, z1 - 0.06]) {
      sl(o, [x - 0.03, y, z - 0.03], [x + 0.03, y + h - 0.04, z + 0.03], STEEL);
    }
  }
  sl(o, [x0, y + h - 0.04, z0], [x1, y + h, z1], top);
};

type Put = (
  ua: number,
  ub: number,
  da: number,
  db: number,
  ya: number,
  yb: number,
  c: number[],
) => void;

/**
 * Shelves against a wall, u0 to u1 along it, `at` placing a point u along the wall, d out of it
 * and y up; from y up to y + h, n boards, 0.4 m deep, `fill` stocking each board but the top.
 */
const shelves = (
  o: Out,
  at: (u: number, d: number, y: number) => Vec3,
  u0: number,
  u1: number,
  y: number,
  h: number,
  n: number,
  fill: (put: Put, yy: number, k: number) => void,
  rgb = STEEL,
) => {
  const put: Put = (ua, ub, da, db, ya, yb, c) => sl(o, at(ua, da, ya), at(ub, db, yb), c);
  for (const u of [u0, u1 - 0.04]) {
    put(u, u + 0.04, 0, 0.4, y, y + h, rgb);
  }
  for (let k = 0; k < n; k++) {
    const yy = y + 0.08 + (k * (h - 0.12)) / (n - 1);
    put(u0, u1, 0, 0.4, yy - 0.03, yy, rgb);
    if (k < n - 1) {
      fill(put, yy, k);
    }
  }
};

/** The corridor and the stair. */
const corridor = (o: Out) => {
  const { HATCH, W, STAIR, SIDE, DOOR, ROOM, FLOOR, ROOF } = BUNKER;
  const [dx, rise] = STEP;
  // The handrails down the shaft, on brackets, either wall.
  for (const s of [-1, 1]) {
    const z = MID + s * (W - 0.09);
    const y = (x: number) => ROOF - ((x - HATCH[0]) / dx) * rise + 0.95;
    bar(o, [HATCH[0] + 1, y(HATCH[0] + 1), z], [STAIR, FLOOR + 0.95, z], 0.03, STEEL);
    for (let x = HATCH[0] + 1.3; x < STAIR; x += 1.5) {
      sl(o, [x - 0.02, y(x) - 0.08, z - s * 0.01], [x + 0.02, y(x), MID + s * W], STEEL);
    }
  }
  // The doorways' concrete lintels, an open steel door against the corridor's wall at each, and
  // a plate over it: yellow the dormitory's, red the armoury's.
  for (const s of [-1, 1]) {
    const [za, zb] = [MID + s * W, MID + s * SIDE[2]].sort((a, b) => a - b);
    sl(o, [DOOR[0], FLOOR + 2.15, za], [DOOR[1], CEIL, zb], CREAM);
    for (const x of [DOOR[0] - 0.08, DOOR[1]]) {
      sl(o, [x, FLOOR, za - 0.02], [x + 0.08, FLOOR + 2.15, zb + 0.02], STEEL);
    }
    sl(
      o,
      [DOOR[0] - 0.08, FLOOR + 2.1, za - 0.02],
      [DOOR[1] + 0.08, FLOOR + 2.18, zb + 0.02],
      STEEL,
    );
    const zf = MID + s * (W - 0.07);
    const [fa, fb] = [zf, MID + s * (W - 0.01)].sort((a, b) => a - b);
    sl(o, [DOOR[1] + 0.1, FLOOR + 0.02, fa], [DOOR[1] + 1.65, FLOOR + 2.1, fb], OLIVE);
    for (const y of [FLOOR + 0.5, FLOOR + 1.6]) {
      sl(o, [DOOR[1] + 0.15, y, fa - 0.02], [DOOR[1] + 1.6, y + 0.06, fb + 0.02], STEEL);
    }
    bar(
      o,
      [DOOR[1] + 1.45, FLOOR + 1.0, zf - s * 0.02],
      [DOOR[1] + 1.45, FLOOR + 1.2, zf - s * 0.02],
      0.025,
      STEEL,
    );
    const zc = MID + s * W;
    sl(
      o,
      [DOOR[0] + 0.3, FLOOR + 2.25, zc],
      [DOOR[1] - 0.3, FLOOR + 2.45, zc - s * 0.015],
      s > 0 ? YELLOW : RED,
    );
  }
  // A kick plate along the walls, dark, and cable trays under the ceiling with their cables.
  for (const s of [-1, 1]) {
    const z = MID + s * (W - 0.015);
    for (const [a, b] of [
      [STAIR, DOOR[0]],
      [DOOR[1], ROOM[0]],
    ]) {
      sl(
        o,
        [a, FLOOR, Math.min(z, z + s * 0.015)],
        [b, FLOOR + 0.12, Math.max(z, z + s * 0.015)],
        DARK,
      );
    }
    const zt = MID + s * (W - 0.35);
    sl(o, [HATCH[1], CEIL - 0.32, zt - 0.15], [ROOM[0], CEIL - 0.3, zt + 0.15], STEEL);
    for (const [k, c] of [RED, YELLOW, DARK, TEAL].entries()) {
      bar(
        o,
        [HATCH[1], CEIL - 0.28, zt - 0.1 + 0.065 * k],
        [ROOM[0], CEIL - 0.28, zt - 0.1 + 0.065 * k],
        0.02,
        c,
      );
    }
    for (let x = HATCH[1] + 1; x < ROOM[0]; x += 2) {
      sl(o, [x - 0.02, CEIL - 0.3, zt - 0.16], [x + 0.02, CEIL, zt - 0.12], STEEL);
    }
  }
  // An extinguisher by the stair's foot, a fire hose reel, and a vent in the ceiling every 5 m.
  const ze = MID - W + 0.12;
  bar(o, [STAIR + 0.4, FLOOR + 0.5, ze], [STAIR + 0.4, FLOOR + 1.05, ze], 0.08, RED);
  bar(o, [STAIR + 0.4, FLOOR + 1.05, ze], [STAIR + 0.4, FLOOR + 1.15, ze], 0.03, DARK);
  sl(o, [STAIR + 0.3, FLOOR + 0.85, MID - W], [STAIR + 0.5, FLOOR + 0.9, ze - 0.06], STEEL);
  sl(o, [STAIR + 0.9, FLOOR + 1.1, MID - W], [STAIR + 1.6, FLOOR + 1.8, MID - W + 0.06], RED);
  bar(
    o,
    [STAIR + 1.25, FLOOR + 1.45, MID - W + 0.07],
    [STAIR + 1.25, FLOOR + 1.45, MID - W + 0.25],
    0.28,
    [0.55, 0.12, 0.08],
  );
  for (let x = STAIR + 4; x < ROOM[0] - 1; x += 4) {
    sl(o, [x - 0.3, CEIL - 0.02, MID - 0.3], [x + 0.3, CEIL, MID + 0.3], STEEL);
    for (let k = 0; k < 5; k++) {
      const z = MID - 0.24 + 0.12 * k;
      sl(o, [x - 0.26, CEIL - 0.025, z - 0.02], [x + 0.26, CEIL - 0.02, z + 0.02], DARK);
    }
  }
  // An electrical panel on the north wall: a grey cabinet, its breakers, a conduit up to the
  // tray, a warning plate; a wall telephone further on.
  const zp = MID + W;
  const px = SIDE[1] - 1.5;
  sl(o, [px, FLOOR + 1.0, zp - 0.18], [px + 0.9, FLOOR + 2.1, zp], [0.42, 0.44, 0.42]);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 6; j++) {
      const [x, y] = [px + 0.15 + 0.35 * i, FLOOR + 1.2 + 0.13 * j];
      sl(o, [x, y, zp - 0.2], [x + 0.25, y + 0.07, zp - 0.18], j % 3 ? DARK : RED);
    }
  }
  sl(o, [px + 0.3, FLOOR + 1.85, zp - 0.19], [px + 0.6, FLOOR + 2.0, zp - 0.18], YELLOW);
  bar(o, [px + 0.45, FLOOR + 2.1, zp - 0.08], [px + 0.45, CEIL - 0.3, zp - 0.08], 0.03, STEEL);
  const tx = SIDE[1] + 2.5;
  sl(o, [tx, FLOOR + 1.3, zp - 0.1], [tx + 0.22, FLOOR + 1.65, zp], BEIGE);
  sl(o, [tx + 0.03, FLOOR + 1.45, zp - 0.16], [tx + 0.19, FLOOR + 1.6, zp - 0.1], DARK);
  // Yellow and black chevrons on the floor where the steps go down to the computer room.
  for (let k = 0; k < 10; k++) {
    const z = MID - W + 0.4 * k;
    sl(o, [ROOM[0] - 0.25, FLOOR, z], [ROOM[0], FLOOR + 0.006, z + 0.4], k % 2 ? DARK : YELLOW);
  }
};

/** The dormitory, north of the corridor. */
const dormitory = (o: Out) => {
  const { SIDE, FLOOR } = BUNKER;
  const [n, f] = [MID + SIDE[2], MID + SIDE[3]];
  const y = FLOOR;
  for (let k = 0; k < 4; k++) {
    const x0 = SIDE[0] + 0.4 + 2.6 * k;
    // A footlocker before each bunk, a ladder at its end, a towel over the rail.
    sl(o, [x0 + 0.5, y, f - 1.6], [x0 + 1.4, y + 0.42, f - 1.0], [GREEN, BROWN, OLIVE, TEAL][k]);
    sl(o, [x0 + 0.5, y + 0.42, f - 1.6], [x0 + 1.4, y + 0.45, f - 1.0], DARK);
    sl(o, [x0 + 0.9, y + 0.2, f - 1.62], [x0 + 1.0, y + 0.3, f - 1.6], STEEL);
    for (const z of [f - 0.95, f - 0.6]) {
      bar(o, [x0 + 2.05, y, z], [x0 + 2.05, y + 1.75, z], 0.015, STEEL);
    }
    for (let r = 1; r < 6; r++) {
      bar(o, [x0 + 2.05, y + 0.3 * r, f - 0.95], [x0 + 2.05, y + 0.3 * r, f - 0.6], 0.012, STEEL);
    }
    sl(
      o,
      [x0 + 1.96, y + 1.0, f - 0.85],
      [x0 + 2.02, y + 1.4, f - 0.55],
      [WHITE, ORANGE, TEAL, YELLOW][k],
    );
  }
  // A table and four chairs in the middle, cards and mugs on it.
  const t = [SIDE[0] + 6.5, n + 1.7, SIDE[0] + 8.1, n + 2.6];
  table(o, t, y, 0.75, PALE);
  chair(o, t[0] - 0.35, (t[1] + t[3]) / 2, y, -1, 0);
  chair(o, t[2] + 0.35, (t[1] + t[3]) / 2, y, 1, 0);
  chair(o, t[0] + 0.45, t[1] - 0.35, y, 0, -1);
  chair(o, t[2] - 0.45, t[3] + 0.35, y, 0, 1);
  for (let k = 0; k < 6; k++) {
    const [x, z] = [t[0] + 0.3 + 0.17 * k, t[1] + 0.3 + 0.12 * (k % 3)];
    sl(o, [x, y + 0.75, z], [x + 0.06, y + 0.755, z + 0.09], k % 2 ? WHITE : RED);
  }
  for (const [x, z] of [
    [t[0] + 0.2, t[3] - 0.2],
    [t[2] - 0.2, t[1] + 0.2],
  ]) {
    bar(o, [x, y + 0.75, z], [x, y + 0.85, z], 0.04, CREAM);
  }
  // A rug under it, striped.
  sl(o, [t[0] - 0.9, y, t[1] - 0.6], [t[2] + 0.9, y + 0.008, t[3] + 0.6], ORANGE);
  for (let k = 0; k < 4; k++) {
    const x = t[0] - 0.7 + 0.15 * k;
    sl(o, [x, y, t[1] - 0.5], [x + 0.07, y + 0.01, t[3] + 0.5], [BROWN, YELLOW][k % 2]);
    sl(
      o,
      [t[2] + 0.7 - 0.15 * k - 0.07, y, t[1] - 0.5],
      [t[2] + 0.7 - 0.15 * k, y + 0.01, t[3] + 0.5],
      [BROWN, YELLOW][k % 2],
    );
  }
  // A bookshelf on the west wall, full of spines of every colour.
  const west = (u: number, d: number, yy: number): Vec3 => [SIDE[0] + d, yy, u];
  shelves(
    o,
    west,
    n + 2.2,
    n + 3.8,
    y,
    1.9,
    5,
    (put, yy, k) => {
      let z = n + 2.26;
      for (let b = 0; z < n + 3.7; b++) {
        const w = 0.04 + 0.04 * hash(k, b);
        const h = 0.2 + 0.12 * hash(b, k + 9);
        if (hash(k + 3, b) > 0.1) {
          put(z, z + w, 0.05, 0.32, yy, yy + h, SPINES[Math.floor(hash(b, k) * 8)]);
        }
        z += w + 0.005;
      }
    },
    WOOD,
  );
  // A record player on a low cabinet on the east wall, its records leaning beside it.
  const x1 = SIDE[1];
  sl(o, [x1 - 0.5, y, n + 2.4], [x1, y + 0.7, n + 3.6], WOOD);
  sl(o, [x1 - 0.45, y + 0.7, n + 2.6], [x1 - 0.05, y + 0.8, n + 3.1], DARK);
  bar(o, [x1 - 0.25, y + 0.8, n + 2.85], [x1 - 0.25, y + 0.81, n + 2.85], 0.15, [0.03, 0.03, 0.03]);
  bar(o, [x1 - 0.12, y + 0.83, n + 3.0], [x1 - 0.2, y + 0.83, n + 2.8], 0.008, STEEL);
  for (let k = 0; k < 6; k++) {
    const z = n + 3.2 + 0.04 * k;
    sl(o, [x1 - 0.4, y + 0.7, z], [x1 - 0.08, y + 1.02, z + 0.02], SPINES[(k * 3) % 8]);
  }
  // Posters on the east wall and over the bunks: flat colours, a stripe of each.
  for (const [z0, c0, c1] of [
    [n + 0.6, TEAL, ORANGE],
    [n + 4.2, YELLOW, RED],
  ] as [number, number[], number[]][]) {
    sl(o, [x1 - 0.012, y + 1.2, z0], [x1, y + 2.0, z0 + 0.6], c0);
    sl(o, [x1 - 0.015, y + 1.45, z0 + 0.1], [x1 - 0.012, y + 1.7, z0 + 0.5], c1);
    sl(o, [x1 - 0.015, y + 1.3, z0 + 0.1], [x1 - 0.012, y + 1.36, z0 + 0.5], WHITE);
  }
  // Shirts and a jacket hung on pegs beside the lockers.
  for (const [k, c] of [OLIVE, ORANGE, TEAL].entries()) {
    const x = SIDE[0] + 2.6 + 0.35 * k;
    bar(o, [x, y + 1.75, n], [x, y + 1.75, n + 0.1], 0.015, STEEL);
    sl(o, [x - 0.14, y + 1.05, n + 0.05], [x + 0.14, y + 1.75, n + 0.12], c);
  }
};

/** The armoury, south of the corridor. */
const armoury = (o: Out) => {
  const { SIDE, FLOOR } = BUNKER;
  const [n, f] = [MID - SIDE[2], MID - SIDE[3]];
  const y = FLOOR;
  const x1 = SIDE[1];
  // A workbench on the east wall: its top, a vise, tools laid on it, and a pegboard of tools.
  const [za, zb] = [f + 0.4, f + 3.2];
  table(o, [x1 - 0.75, za, x1, zb], y, 0.9, WOOD);
  sl(o, [x1 - 0.7, y + 0.2, za + 0.05], [x1 - 0.05, y + 0.23, zb - 0.05], WOOD);
  sl(o, [x1 - 0.7, y + 0.9, za + 0.2], [x1 - 0.5, y + 1.05, za + 0.45], STEEL);
  bar(o, [x1 - 0.8, y + 0.97, za + 0.32], [x1 - 0.5, y + 0.97, za + 0.32], 0.012, STEEL);
  sl(o, [x1 - 0.5, y + 0.9, za + 1.0], [x1 - 0.2, y + 0.94, za + 1.08], RED);
  sl(o, [x1 - 0.45, y + 0.9, za + 1.4], [x1 - 0.4, y + 0.93, za + 1.75], STEEL);
  sl(o, [x1 - 0.03, y + 1.1, za + 0.1], [x1, y + 2.1, zb - 0.1], PALE);
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 5; j++) {
      const [z, yy] = [za + 0.2 + 0.18 * i, y + 1.2 + 0.2 * j];
      sl(o, [x1 - 0.033, yy, z], [x1 - 0.03, yy + 0.015, z + 0.015], BROWN);
    }
  }
  for (let k = 0; k < 9; k++) {
    const z = za + 0.3 + 0.28 * k;
    const h = 0.2 + 0.15 * hash(k, 4);
    const c = [RED, STEEL, YELLOW, DARK][k % 4];
    sl(o, [x1 - 0.06, y + 1.85 - h, z], [x1 - 0.035, y + 1.85, z + 0.03], c);
    sl(o, [x1 - 0.06, y + 1.85 - h - 0.05, z - 0.03], [x1 - 0.035, y + 1.85 - h, z + 0.06], STEEL);
  }
  // Steel shelves of ammunition cans on the west wall.
  const west = (u: number, d: number, yy: number): Vec3 => [SIDE[0] + d, yy, u];
  shelves(o, west, f + 1.2, f + 3.6, y, 1.9, 4, (put, yy, k) => {
    for (let b = 0; b < 7; b++) {
      if (hash(b, k + 2) < 0.15) {
        continue;
      }
      const z = f + 1.28 + 0.32 * b;
      put(z, z + 0.27, 0.06, 0.34, yy, yy + 0.2, GREEN);
      put(z + 0.1, z + 0.17, 0.06, 0.34, yy + 0.2, yy + 0.23, DARK);
      put(z + 0.05, z + 0.22, 0.34, 0.341, yy + 0.08, yy + 0.12, YELLOW);
    }
  });
  // A cleaning table in the middle, a rifle laid on it in pieces, a stool by it.
  const t = [SIDE[0] + 4.8, f + 2.2, SIDE[0] + 6.6, f + 3.0];
  table(o, t, y, 0.8, OLIVE);
  sl(o, [t[0] + 0.2, y + 0.8, t[1] + 0.3], [t[0] + 1.2, y + 0.84, t[1] + 0.36], DARK);
  sl(o, [t[0] + 1.2, y + 0.8, t[1] + 0.28], [t[0] + 1.5, y + 0.87, t[1] + 0.4], BROWN);
  sl(o, [t[0] + 0.4, y + 0.8, t[1] + 0.55], [t[0] + 0.7, y + 0.83, t[1] + 0.62], DARK);
  sl(o, [t[0] + 1.0, y + 0.8, t[1] + 0.55], [t[0] + 1.3, y + 0.81, t[1] + 0.7], WHITE);
  chair(o, (t[0] + t[2]) / 2, t[3] + 0.4, y, 0, 1, OLIVE);
  // A target pinned on the corridor's wall, its rings.
  const tx = SIDE[0] + 3.2;
  for (const [k, c] of [WHITE, DARK, WHITE, RED].entries()) {
    const r = 0.3 - 0.07 * k;
    sl(o, [tx - r, y + 1.5 - r, n - 0.012 - 0.002 * k], [tx + r, y + 1.5 + r, n], c);
  }
  // Helmets on a shelf over the racks' end: a row of olive domes, a box each.
  for (let k = 0; k < 5; k++) {
    const x = SIDE[0] + 0.7 + 0.4 * k;
    sl(o, [x, y + 2.0, f], [x + 0.36, y + 2.03, f + 0.35], STEEL);
    sl(o, [x + 0.04, y + 2.03, f + 0.04], [x + 0.32, y + 2.17, f + 0.31], OLIVE);
    sl(o, [x + 0.08, y + 2.17, f + 0.08], [x + 0.28, y + 2.21, f + 0.27], OLIVE);
  }
  // A stencilled stripe along the floor: keep clear of the racks.
  sl(o, [SIDE[0] + 0.5, y, f + 0.75], [x1 - 1.0, y + 0.006, f + 0.82], YELLOW);
};

/** The computer room. */
const computer = (o: Out) => {
  const { ROOM, LOW, W } = BUNKER;
  const [r0, r1, rz] = ROOM;
  const y = LOW;
  const [s0, s1] = [MID - rz, MID + rz];
  // The kitchen corner, north-west: a counter with its cupboards, a sink, a hot plate and a kettle,
  // cupboards on the wall over it, a cream refrigerator at its end.
  const [ka, kb] = [r0 + 1.6, r0 + 4.4];
  sl(o, [ka, y, s1 - 0.6], [kb, y + 0.88, s1], CREAM);
  sl(o, [ka, y + 0.88, s1 - 0.62], [kb, y + 0.92, s1], [0.55, 0.42, 0.2]);
  for (let k = 0; k < 4; k++) {
    const x = ka + 0.05 + 0.7 * k;
    sl(o, [x, y + 0.1, s1 - 0.605], [x + 0.6, y + 0.8, s1 - 0.6], BEIGE);
    sl(o, [x + 0.25, y + 0.65, s1 - 0.62], [x + 0.35, y + 0.68, s1 - 0.605], STEEL);
    sl(o, [x, y + 1.5, s1 - 0.35], [x + 0.65, y + 2.2, s1], CREAM);
    sl(o, [x + 0.28, y + 1.55, s1 - 0.37], [x + 0.37, y + 1.58, s1 - 0.35], STEEL);
  }
  sl(o, [ka + 0.8, y + 0.9, s1 - 0.5], [ka + 1.4, y + 0.93, s1 - 0.1], STEEL);
  sl(o, [ka + 0.85, y + 0.88, s1 - 0.45], [ka + 1.35, y + 0.931, s1 - 0.15], DARK);
  bar(o, [ka + 1.1, y + 0.92, s1 - 0.08], [ka + 1.1, y + 1.2, s1 - 0.08], 0.015, STEEL);
  bar(o, [ka + 1.1, y + 1.2, s1 - 0.08], [ka + 1.1, y + 1.2, s1 - 0.25], 0.015, STEEL);
  sl(o, [ka + 1.9, y + 0.92, s1 - 0.5], [ka + 2.5, y + 0.97, s1 - 0.1], DARK);
  bar(o, [ka + 2.05, y + 0.97, s1 - 0.3], [ka + 2.05, y + 0.98, s1 - 0.3], 0.1, RED);
  bar(o, [ka + 2.05, y + 0.98, s1 - 0.3], [ka + 2.05, y + 1.15, s1 - 0.3], 0.07, STEEL);
  sl(o, [kb, y, s1 - 0.75], [kb + 0.8, y + 1.75, s1], WHITE);
  sl(o, [kb + 0.05, y + 1.1, s1 - 0.76], [kb + 0.75, y + 1.12, s1 - 0.75], STEEL);
  bar(o, [kb + 0.7, y + 1.2, s1 - 0.78], [kb + 0.7, y + 1.55, s1 - 0.78], 0.015, STEEL);
  // A pantry along the south wall: shelves of tins and boxes, plain labelled.
  const south = (u: number, d: number, yy: number): Vec3 => [u, yy, s0 + d];
  shelves(o, south, ka, kb + 0.6, y, 2.1, 5, (put, yy, k) => {
    for (let b = 0; b < 14; b++) {
      if (hash(b, k + 11) < 0.2) {
        continue;
      }
      const x = ka + 0.08 + 0.24 * b;
      const box = hash(b + 7, k) < 0.35;
      const c = box ? [WHITE, YELLOW, ORANGE][b % 3] : [0.6, 0.6, 0.58];
      put(x, x + 0.18, 0.08, 0.26, yy, yy + (box ? 0.3 : 0.16), c);
      if (!box) {
        put(x - 0.002, x + 0.182, 0.078, 0.262, yy + 0.04, yy + 0.12, WHITE);
      }
    }
  });
  // A sofa against the north wall, its cushions; a low table before it with magazines.
  const [fa, fb] = [r0 + 5.6, r0 + 7.8];
  sl(o, [fa, y, s1 - 0.85], [fb, y + 0.42, s1], BROWN);
  sl(o, [fa, y + 0.42, s1 - 0.25], [fb, y + 0.9, s1], BROWN);
  for (const x of [fa - 0.15, fb]) {
    sl(o, [x, y, s1 - 0.85], [x + 0.15, y + 0.62, s1], BROWN);
  }
  for (let k = 0; k < 3; k++) {
    const x = fa + 0.05 + 0.7 * k;
    sl(o, [x, y + 0.42, s1 - 0.8], [x + 0.65, y + 0.52, s1 - 0.26], ORANGE);
  }
  table(o, [fa + 0.4, s1 - 1.9, fb - 0.4, s1 - 1.3], y, 0.42, WOOD);
  sl(o, [fa + 0.6, y + 0.42, s1 - 1.8], [fa + 0.9, y + 0.425, s1 - 1.55], TEAL);
  sl(o, [fa + 1.0, y + 0.42, s1 - 1.75], [fa + 1.3, y + 0.427, s1 - 1.45], RED);
  // A second desk on the south side: a typewriter, a printer and its paper, a lamp, a chair.
  const [da, db] = [r0 + 5.4, r0 + 7.6];
  table(o, [da, s0 + 0.1, db, s0 + 0.85], y, 0.76, [0.36, 0.38, 0.36]);
  sl(o, [da + 0.2, y + 0.76, s0 + 0.3], [da + 0.65, y + 0.88, s0 + 0.65], [0.25, 0.3, 0.28]);
  sl(o, [da + 0.25, y + 0.88, s0 + 0.3], [da + 0.6, y + 0.95, s0 + 0.4], DARK);
  sl(o, [da + 1.0, y + 0.76, s0 + 0.15], [da + 1.6, y + 1.0, s0 + 0.6], BEIGE);
  sl(o, [da + 1.1, y + 1.0, s0 + 0.2], [da + 1.5, y + 1.25, s0 + 0.22], WHITE);
  sl(o, [da + 1.1, y + 0.76, s0 + 0.6], [da + 1.5, y + 0.8, s0 + 0.85], WHITE);
  bar(o, [db - 0.25, y + 0.76, s0 + 0.3], [db - 0.25, y + 1.15, s0 + 0.3], 0.012, STEEL);
  sl(o, [db - 0.38, y + 1.1, s0 + 0.25], [db - 0.12, y + 1.2, s0 + 0.5], [0.15, 0.3, 0.2]);
  chair(o, (da + db) / 2 - 0.4, s0 + 1.2, y, 0, 1, [0.2, 0.22, 0.25]);
  // A swivel chair at the console, out from its desk.
  const cx = r1 - 3.0;
  const cz = MID + 1.4;
  bar(o, [cx, y, cz], [cx, y + 0.45, cz], 0.03, STEEL);
  for (const [dx, dz] of [
    [0.25, 0],
    [-0.25, 0],
    [0, 0.25],
    [0, -0.25],
  ]) {
    sl(
      o,
      [cx + Math.min(dx, 0) - 0.02, y, cz + Math.min(dz, 0) - 0.02],
      [cx + Math.max(dx, 0) + 0.02, y + 0.05, cz + Math.max(dz, 0) + 0.02],
      DARK,
    );
  }
  sl(o, [cx - 0.24, y + 0.45, cz - 0.24], [cx + 0.24, y + 0.55, cz + 0.24], [0.3, 0.12, 0.08]);
  sl(o, [cx - 0.3, y + 0.55, cz - 0.24], [cx - 0.22, y + 1.05, cz + 0.24], [0.3, 0.12, 0.08]);
  // Filing cabinets on the west wall, either side of the way in, and a coffee mug on the console.
  for (const z of [s0 + 0.4, MID + W + 0.6, s1 - 2.6]) {
    for (let k = 0; k < 2; k++) {
      const z0 = z + 0.5 * k;
      sl(o, [r0, y, z0], [r0 + 0.6, y + 1.3, z0 + 0.48], [0.45, 0.47, 0.44]);
      for (let d = 0; d < 4; d++) {
        const yy = y + 0.12 + 0.3 * d;
        sl(o, [r0 + 0.6, yy, z0 + 0.04], [r0 + 0.605, yy + 0.25, z0 + 0.44], [0.4, 0.42, 0.4]);
        sl(o, [r0 + 0.605, yy + 0.17, z0 + 0.18], [r0 + 0.625, yy + 0.2, z0 + 0.3], STEEL);
      }
    }
  }
  // A map of the island on the west wall over them: sea, the island's green, red pins.
  const [ma, mb] = [MID + W + 0.4, MID + W + 2.4];
  sl(o, [r0, y + 1.5, ma], [r0 + 0.012, y + 2.7, mb], [0.2, 0.35, 0.45]);
  sl(o, [r0 + 0.012, y + 1.75, ma + 0.4], [r0 + 0.016, y + 2.4, mb - 0.5], [0.4, 0.48, 0.25]);
  sl(o, [r0 + 0.016, y + 1.95, ma + 0.7], [r0 + 0.02, y + 2.2, mb - 0.8], [0.3, 0.38, 0.2]);
  for (let k = 0; k < 6; k++) {
    const [z, yy] = [ma + 0.5 + 1.1 * hash(k, 1), y + 1.8 + 0.55 * hash(k, 2)];
    sl(o, [r0 + 0.016, yy, z], [r0 + 0.045, yy + 0.03, z + 0.03], RED);
  }
  // Cables from the console's desk to the cabinets, laid along the floor.
  for (const [k, c] of [DARK, [0.25, 0.25, 0.27], DARK].entries()) {
    const z = MID - 0.6 + 0.6 * k;
    bar(o, [r1 - 2.2, y + 0.015, z], [r1 - 0.7, y + 0.015, z], 0.015, c);
  }
  // Two benches of equipment either side of the way from the steps to the console: radio sets
  // with their dials and lamps, an oscilloscope's green trace, a reel-to-reel recorder, stools.
  for (const sd of [-1, 1]) {
    const [za, zb] = [MID + sd * 3, MID + sd * 3.9].sort((a, b) => a - b);
    const [xa, xb] = [r0 + 3.4, r0 + 6.6];
    table(o, [xa, za, xb, zb], y, 0.8, [0.36, 0.38, 0.36]);
    sl(o, [xa + 0.05, y + 0.15, za + 0.05], [xb - 0.05, y + 0.18, zb - 0.05], STEEL);
    const back = sd > 0 ? zb - 0.05 : za + 0.05;
    const face = sd > 0 ? za + 0.25 : zb - 0.25;
    for (let k = 0; k < 3; k++) {
      const x = xa + 0.15 + 1.0 * k;
      const h = [0.45, 0.32, 0.4][k];
      sl(o, [x, y + 0.8, back], [x + 0.8, y + 0.8 + h, face], k === 1 ? BEIGE : [0.2, 0.22, 0.2]);
      const fz = face - sd * 0.006;
      if (k === 1) {
        // The oscilloscope: its round-cornered screen, a lit trace.
        sl(o, [x + 0.1, y + 0.88, face], [x + 0.45, y + 1.08, fz], DARK);
        for (let t = 0; t < 10; t++) {
          const tx = x + 0.12 + 0.031 * t;
          const ty = y + 0.97 + 0.05 * Math.sin(t * 1.3);
          sl(o, [tx, ty, fz], [tx + 0.03, ty + 0.012, fz - sd * 0.002], [0.3, 1.6, 0.5], -2);
        }
      } else {
        // A radio set: two dials, a row of switches, a lamp lit or not.
        for (const dx of [0.2, 0.55]) {
          bar(
            o,
            [x + dx, y + 0.8 + h * 0.6, face],
            [x + dx, y + 0.8 + h * 0.6, fz - sd * 0.03],
            0.07,
            [0.75, 0.72, 0.6],
          );
        }
        for (let w = 0; w < 6; w++) {
          const wx = x + 0.1 + 0.11 * w;
          sl(o, [wx, y + 0.86, face], [wx + 0.05, y + 0.92, fz - sd * 0.02], w % 2 ? STEEL : DARK);
        }
        const lit = hash(k, sd) > 0.3;
        sl(
          o,
          [x + 0.7, y + 0.8 + h - 0.1, face],
          [x + 0.75, y + 0.8 + h - 0.05, fz - sd * 0.01],
          lit ? [1.6, 0.4, 0.1] : DARK,
          lit ? -2 : -1,
        );
      }
    }
    // A reel-to-reel recorder at the end, its two reels.
    const rx = xb - 0.5;
    sl(o, [rx - 0.35, y + 0.8, back], [rx + 0.35, y + 0.9, face], [0.5, 0.48, 0.42]);
    for (const dx of [-0.17, 0.17]) {
      bar(
        o,
        [rx + dx, y + 0.9, (back + face) / 2],
        [rx + dx, y + 0.92, (back + face) / 2],
        0.13,
        DARK,
      );
    }
    // Headphones and a microphone on the bench.
    bar(
      o,
      [xa + 2.4, y + 0.8, face - sd * 0.05],
      [xa + 2.4, y + 1.05, face - sd * 0.05],
      0.012,
      STEEL,
    );
    sl(o, [xa + 2.37, y + 1.05, face - sd * 0.08], [xa + 2.43, y + 1.12, face - sd * 0.02], DARK);
    for (const dx of [0, 0.9, 1.8]) {
      const [sx, sz] = [xa + 0.6 + dx, (sd > 0 ? za : zb) - sd * 0.45];
      bar(o, [sx, y, sz], [sx, y + 0.6, sz], 0.02, STEEL);
      bar(o, [sx, y + 0.6, sz], [sx, y + 0.64, sz], 0.17, [0.3, 0.12, 0.08]);
    }
  }
  // A clock and a calendar on the north wall, a fan on the south desk.
  sl(o, [r0 + 9.0, y + 2.6, s1 - 0.02], [r0 + 9.4, y + 3.0, s1], WHITE);
  sl(o, [r0 + 9.18, y + 2.8, s1 - 0.03], [r0 + 9.22, y + 2.95, s1 - 0.02], DARK);
  sl(o, [r0 + 8.5, y + 1.3, s1 - 0.01], [r0 + 8.9, y + 1.9, s1], WHITE);
  sl(o, [r0 + 8.5, y + 1.75, s1 - 0.012], [r0 + 8.9, y + 1.9, s1 - 0.01], RED);
  // A drain in the floor.
  sl(o, [r0 + 4.6, y, MID - 0.15], [r0 + 4.9, y + 0.006, MID + 0.15], DARK);
};

export const props = (o: Out) => {
  numbers(o);
  corridor(o);
  dormitory(o);
  armoury(o);
  computer(o);
};
