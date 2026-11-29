// The bunker's computer (the user, 2026-11-29): a grey steel desk on the console's box (POST in
// shared/beach/bunker.ts, a ghost), the red button's yellow collar at its front, a keyboard beside
// it and a beige terminal at its back whose green screen bunker/screen.ts lights each frame; behind
// it along the east wall, cabinets of tape reels and lamps. Drawn once with the scenery.
import { BUNKER, CEIL, ZED } from '../../shared/beach';
import { knob } from '../../shared/station';
import type { StationDef } from '../../shared/station';
import { rounded as slab } from './round';
import type { Out } from '../station/kit';
import { SCREEN } from './screen';

const MID = ZED / 2;
const DESK = [0.34, 0.36, 0.35];
const TOP = [0.5, 0.48, 0.42];
const BEIGE = [0.58, 0.53, 0.42];
const DARK = [0.04, 0.05, 0.05];
const GLASS = [0.01, 0.05, 0.03];
const KEY = [0.52, 0.48, 0.38];
const YELLOW = [0.95, 0.72, 0.08];
const CABINET = [0.55, 0.53, 0.47];
const REEL = [0.12, 0.12, 0.13];
const LAMPS = [
  [1.6, 0.15, 0.08],
  [0.2, 1.4, 0.35],
  [1.6, 0.9, 0.12],
];

/** A small hash in [0, 1): which lamps of the cabinets are lit. */
const hash = (i: number, j: number) => {
  const h = Math.sin(i * 91.7 + j * 47.3) * 43758.5453;
  return h - Math.floor(h);
};

/** A cabinet of tape reels against the east wall, z0 to z1, facing -x. */
const cabinet = (o: Out, x: number, z0: number, z1: number, y: number) => {
  slab(o, [x - 0.7, y, z0], [x, y + 2.3, z1], CABINET);
  const zm = (z0 + z1) / 2;
  // Two reels behind a dark window, a row of lamps and a row of switches under it.
  slab(o, [x - 0.71, y + 1.25, z0 + 0.1], [x - 0.7, y + 2.15, z1 - 0.1], DARK);
  for (const s of [-1, 1]) {
    const zc = zm + s * (z1 - z0) * 0.22;
    slab(o, [x - 0.73, y + 1.45, zc - 0.17], [x - 0.71, y + 1.95, zc + 0.17], REEL);
    slab(o, [x - 0.74, y + 1.66, zc - 0.04], [x - 0.73, y + 1.74, zc + 0.04], CABINET);
  }
  for (let k = 0; k < 6; k++) {
    const z = z0 + 0.12 + ((z1 - z0 - 0.24) * k) / 5;
    const h = hash(x + z0, k);
    const [rgb, layer] = h < 0.6 ? [LAMPS[Math.floor(h * 5) % 3], -2] : [DARK, -1];
    slab(o, [x - 0.72, y + 1.05, z - 0.03], [x - 0.7, y + 1.11, z + 0.03], rgb, layer);
    slab(o, [x - 0.72, y + 0.85, z - 0.02], [x - 0.7, y + 0.95, z + 0.02], DARK);
  }
};

export const terminal = (o: Out, def: StationDef) => {
  const [lo, hi] = def.post;
  const { ROOM, LOW } = BUNKER;
  // The desk: a steel pedestal of drawers each side, its top over them.
  for (const [z0, z1] of [
    [lo[2], lo[2] + 0.5],
    [hi[2] - 0.5, hi[2]],
  ]) {
    slab(o, [lo[0] + 0.05, LOW, z0], [hi[0], hi[1] - 0.04, z1], DESK);
    for (let k = 0; k < 3; k++) {
      const y = LOW + 0.1 + 0.2 * k;
      slab(o, [lo[0] + 0.04, y, z0 + 0.2], [lo[0] + 0.05, y + 0.03, z1 - 0.2], TOP);
    }
  }
  slab(o, [lo[0] + 0.1, LOW + 0.2, lo[2] + 0.5], [hi[0], hi[1] - 0.04, hi[2] - 0.5], DESK);
  slab(o, [lo[0], hi[1] - 0.04, lo[2]], [hi[0], hi[1], hi[2]], TOP);
  // The button's collar: a yellow plate and a black seat in it (station/button.ts draws the cap).
  const b = knob(def);
  slab(o, [b[0] - 0.2, hi[1], b[2] - 0.2], [b[0] + 0.2, hi[1] + 0.015, b[2] + 0.2], YELLOW);
  slab(o, [b[0] - 0.14, hi[1], b[2] - 0.14], [b[0] + 0.14, hi[1] + 0.03, b[2] + 0.14], DARK);
  // The keyboard, north of the button: a beige case, rows of keys.
  const kz = b[2] + 0.55;
  slab(o, [lo[0] + 0.15, hi[1], kz - 0.25], [lo[0] + 0.45, hi[1] + 0.05, kz + 0.25], BEIGE);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 10; j++) {
      const [x, z] = [lo[0] + 0.19 + 0.065 * i, kz - 0.22 + 0.045 * j];
      slab(o, [x, hi[1] + 0.05, z], [x + 0.05, hi[1] + 0.07, z + 0.035], KEY);
    }
  }
  // The terminal at the back: a beige case, a deep hood round its glass.
  const [sx, sy, sz] = SCREEN.at;
  const [hw, hh] = [SCREEN.w / 2, SCREEN.h / 2];
  slab(o, [sx + 0.002, hi[1], sz - hw - 0.1], [hi[0] - 0.05, sy + hh + 0.12, sz + hw + 0.1], BEIGE);
  slab(o, [sx - 0.06, sy - hh - 0.12, sz - hw - 0.1], [sx + 0.002, sy - hh, sz + hw + 0.1], BEIGE);
  slab(o, [sx - 0.06, sy + hh, sz - hw - 0.1], [sx + 0.002, sy + hh + 0.12, sz + hw + 0.1], BEIGE);
  slab(o, [sx - 0.06, sy - hh, sz - hw - 0.1], [sx + 0.002, sy + hh, sz - hw], BEIGE);
  slab(o, [sx - 0.06, sy - hh, sz + hw], [sx + 0.002, sy + hh, sz + hw + 0.1], BEIGE);
  slab(o, [sx, sy - hh, sz - hw], [sx + 0.002, sy + hh, sz + hw], GLASS, -2);
  // The cabinets along the east wall, either side of the desk and behind it.
  const x = ROOM[1];
  for (let z = MID - ROOM[2] + 0.3; z + 1.1 < MID + ROOM[2]; z += 1.25) {
    cabinet(o, x, z, z + 1.15, LOW);
  }
  // A clock over them, its face dark, its hands still.
  slab(o, [x - 0.03, CEIL - 0.7, MID - 0.3], [x, CEIL - 0.1, MID + 0.3], DARK);
};
