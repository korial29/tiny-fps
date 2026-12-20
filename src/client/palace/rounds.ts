// The hall's round pieces over their ghost boxes (shared/palace/layout.ts; the user, 2026-12-19:
// no bare boxes, curved silhouettes where it matters): the columns, a round stone plinth under a
// fluted steel shaft with gold rings and a brazier, and the low cover, stone slabs with round ends
// and a rounded top, a red band round them and a dark foot. Each encloses its boxes.
import { COLUMNS, COVER } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import { GILT, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { tube } from '../shape/sweep';
import { lathe, ring } from '../shape/lathe';
import { circle, stadium, texSweep } from '../shape/textured';
import { BRAZIER, C, FLUTES, GLOW, SHAFT_R } from './data';

const UP = basis(0, Math.PI / 2);

/** The plinth's profile, [offset, height]: a foot, a straight drum, a rounded top edge. */
const PLINTH: [number, number][] = [
  [0.06, 0],
  [0.06, 0.14],
  [0, 0.2],
  [0, 0.74],
  [-0.05, 0.88],
  [-0.13, 0.96],
  [-0.24, 1],
];

/** The cover's profile: a dark foot, then the stone up to a rounded top a waist high. */
const SLAB: [number, number][] = [
  [0, 0.14],
  [0, 0.72],
  [-0.04, 0.86],
  [-0.12, 0.95],
  [-0.22, 1],
];

/** One column at (x, z): its plinth, its fluted shaft, its rings, its capital and brazier. */
const column = (out: number[], x: number, z: number, stone: number, steel: number) => {
  const [y0, y1] = [COLUMNS.base, COLUMNS.top];
  texSweep(
    out,
    circle(x, z, COLUMNS.plinth, 40),
    PLINTH.map(([o, y]) => [o, y * y0]),
    TEX.CONCRETE,
    stone,
    true,
  );
  texSweep(
    out,
    circle(x, z, SHAFT_R, FLUTES.n * 4, FLUTES.n, FLUTES.dip),
    [
      [0, y0],
      [0, y1 - 0.4],
    ],
    TEX.METAL,
    steel,
  );
  // The foot's and the head's gold rings, the capital flaring to the brazier.
  lathe(
    out,
    [
      [0, 0],
      [SHAFT_R + 0.14, 0],
      [SHAFT_R + 0.14, 0.2],
      [SHAFT_R + 0.02, 0.34],
      [0, 0.34],
    ],
    2,
    [x, y0, z],
    C.iron,
    -1,
    UP,
    1,
    10,
  );
  lathe(
    out,
    [
      [0, 0],
      [SHAFT_R, 0],
      [SHAFT_R + 0.08, 0.06],
      [SHAFT_R + 0.3, 0.3],
      [SHAFT_R + 0.3, 0.4],
      [0, 0.4],
    ],
    2,
    [x, y1 - 0.4, z],
    C.iron,
    -1,
    UP,
    1,
    10,
  );
  ring(out, SHAFT_R + 0.06, 0.07, 2, [x, y0 + 0.42, z], UP, C.gold, GILT);
  ring(out, SHAFT_R + 0.06, 0.08, 2, [x, y1 - 0.5, z], UP, C.gold, GILT);
  // The brazier: a gold bowl on the head, its fire glowing in it.
  lathe(
    out,
    [
      [0, 0],
      [0.3, 0],
      [0.45, 0.25],
      [BRAZIER.r, 0.55],
      [BRAZIER.r + 0.06, 0.62],
      [BRAZIER.r - 0.1, 0.62],
      [0, 0.45],
    ],
    2,
    [x, y1, z],
    C.gold,
    GILT,
    UP,
    1,
    6,
  );
  lathe(
    out,
    [
      [0, 0],
      [BRAZIER.r - 0.12, 0],
      [0.55, BRAZIER.flame * 0.4],
      [0.2, BRAZIER.flame * 0.8],
      [0, BRAZIER.flame],
    ],
    1,
    [x, y1 + 0.5, z],
    GLOW.fire,
    -2,
    UP,
    1,
    2,
  );
};

/**
 * One block of cover over [x0, x1, z0, z1]: dark steel like the tower's (the user, 2026-12-19: the
 * white slabs read as plastic sofas), a thin gold bead round its shoulder, a thin red band, a dark
 * foot.
 */
const cover = (out: number[], [x0, x1, z0, z1]: number[], red: number, iron: number) => {
  const plan = stadium(x0, x1, z0, z1, 10);
  const h = COVER.h;
  texSweep(
    out,
    plan,
    SLAB.map(([o, y]) => [o, y * h]),
    TEX.METAL,
    iron,
    true,
  );
  // The gold bead where the top starts to round, just proud of the side.
  const bead = plan.map(([x, z]): Vec3 => {
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const l = Math.hypot(x - cx, z - cz) || 1;
    const k = 0.015;
    return [x + ((x - cx) / l) * k, 0.72 * h, z + ((z - cz) / l) * k];
  });
  tube(
    out,
    bead,
    () => [0.03],
    4,
    () => C.gold,
    [0, 1, 0],
    true,
    GILT,
  );
  texSweep(
    out,
    plan,
    [
      [0.03, 0],
      [0.03, 0.14 * h],
    ],
    TEX.METAL,
    iron,
  );
  texSweep(
    out,
    plan,
    [
      [0.012, 0.5 * h],
      [0.012, 0.56 * h],
    ],
    TEX.PAINT,
    red,
  );
};

/**
 * The columns and the cover, `stone`, `steel`, `red` and `iron` the lights of their tints
 * (shape/textured.ts lightOf()).
 */
export const rounds = (out: number[], stone: number, steel: number, red: number, iron: number) => {
  for (const [ex, z] of COLUMNS.at) {
    for (const x of [ex, -ex]) {
      column(out, x, z, stone, steel);
    }
  }
  for (const c of COVER.middle) {
    cover(out, c, red, iron);
  }
  for (const [x0, x1, z0, z1] of COVER.east) {
    cover(out, [x0, x1, z0, z1], red, iron);
    cover(out, [-x1, -x0, z0, z1], red, iron);
  }
};
