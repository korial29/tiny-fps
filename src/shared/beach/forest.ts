// The forest behind the first palms (the user, 2026-11-29): solid but for red's path, blue's and
// the glade they lead to (FOREST), where the bunker's hatch is (beach/bunker.ts). The solid is
// ghost boxes, the forest's complement of those: cut on every line of the paths, the glade and
// the bunker's footprint and every SOLID.step, cells of the same top merged into strips along z,
// then strips alike along x. Each is as tall as the trees drawn over it (the user, 2026-12-07: it
// stood 40 m high) and a bound no body gets over or holds on (world.ts Brush.sheer). Over the
// bunker the boxes stand on its ceiling, clear of its rooms. No DOM, no Node API.
import type { Brush } from '../world';
import { box, ghost } from './boxes';
import { CEIL, FOOT } from './bunker';
import { MID, STONE, ZED } from './constants';
import { NOSE, burn, dense, lying, mass, nearness, notch } from './canopy';
import { EDGE, FOREST, SOLID } from './frame';
import { NODE, at, walked } from './ground';

export type Quad = [number, number, number, number];

/** How far east the solid runs, past anything walked: the forest's mass is drawn beyond. */
const FAR = 215;

/** The rectangles walked in the forest, x0, z0, x1, z1: the glade and both paths. */
export const WALKED: Quad[] = [
  [FOREST.glade[0], MID - FOREST.glade[2], FOREST.glade[1], MID + FOREST.glade[2]],
  ...FOREST.path.map(([x0, z0, x1, z1]): Quad => [x0, z0, x1, z1]),
  ...FOREST.path.map(([x0, z0, x1, z1]): Quad => [x0, ZED - z1, x1, ZED - z0]),
];

/** True when (x, z) is in the forest's glade or on a path (of `walked`: a generated beach's own, gen/beach/forest/). */
export const walkedIn = (x: number, z: number, walked: Quad[] = WALKED): boolean =>
  walked.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

/** Metres from (x, z) to the nearest walked rectangle of the forest: 0 in one. */
export const off = (x: number, z: number, walked: Quad[] = WALKED): number =>
  Math.min(
    ...walked.map(([x0, z0, x1, z1]) =>
      Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)),
    ),
  );

/**
 * The highest the drawn forest's sheet stands at (x, z), east of the line along the beach (the
 * sheet's points, client/jungle/canopy.ts, at their nominal places): mass() with its lump and its
 * jitter at their highest. `line` is the ground at the line, `ground` the ground at the point.
 */
export const crown = (
  x: number,
  z: number,
  line: number,
  ground: number,
  walked: Quad[] = WALKED,
): number => {
  const o = off(x, z, walked);
  const d = x - EDGE.east - NOSE * notch(z);
  const [low, near] = [lying(x, z, o), nearness(o)];
  return mass(x, z, d, dense(EDGE.east), line, ground, low, near, 0.75, 0.5, burn(x, z, 1.3));
};

/** The ground at the forest's line across z (client/jungle/constants.ts spot(), d 0): EDGE.east, stepped back round the nose. */
export const lineGround = (z: number): number => walked(EDGE.east + NOSE * notch(z), z);

/** The cuts in [lo, hi]: its ends, those given, and one every `step` from `from` either way. */
const cuts = (lo: number, hi: number, given: number[], step: number, from = lo): number[] =>
  [
    ...new Set(
      [
        lo,
        hi,
        ...given,
        ...Array.from(
          { length: 2 * Math.ceil((hi - lo) / step) + 1 },
          (_, i) => from + (i - Math.ceil((hi - lo) / step)) * step,
        ),
      ].filter(v => v >= lo && v <= hi),
    ),
  ].sort((a, b) => a - b);

/**
 * crown() on a lattice of SOLID.grid over the forest [x0, x1] by [z0, ZED - z0] and SOLID.reach
 * past it, the higher of each point and its mirror twin's: the boxes' tops, as a function of a
 * cell, the same for a cell and its twin.
 */
const sheet = (x0: number, x1: number, z0: number, walked: Quad[]) => {
  const { grid, reach, margin } = SOLID;
  // On the relief's nodes: the ground walked is flat between them, so its highest is on one.
  const gx = grid * Math.floor((x0 - reach) / grid);
  const gz = NODE + grid * Math.floor((z0 - reach - NODE) / grid);
  const [nx, nz] = [Math.ceil((x1 + reach - gx) / grid), Math.round((ZED - 2 * gz) / grid)];
  const h = new Float64Array((nx + 1) * (nz + 1));
  for (let j = 0; 2 * j <= nz; j++) {
    const z = gz + j * grid;
    const [a, b] = [lineGround(z), lineGround(ZED - z)];
    for (let i = 0; i <= nx; i++) {
      // On a node the ground walked is at()'s, in float32 (walked()).
      const x = gx + i * grid;
      h[i * (nz + 1) + j] = h[i * (nz + 1) + nz - j] = Math.max(
        crown(x, z, a, Math.fround(at(x, z)), walked),
        crown(x, ZED - z, b, Math.fround(at(x, ZED - z)), walked),
      );
    }
  }
  /** The top over [a, b] by [c, e]: the lattice's highest SOLID.reach past each side, plus the margin, up to a whole metre. */
  return (a: number, c: number, b: number, e: number): number => {
    let top = -Infinity;
    const [i0, i1] = [Math.floor((a - gx - reach) / grid), Math.ceil((b - gx + reach) / grid)];
    const [j0, j1] = [Math.floor((c - gz - reach) / grid), Math.ceil((e - gz + reach) / grid)];
    for (let i = Math.max(i0, 0); i <= Math.min(i1, nx); i++) {
      for (let j = Math.max(j0, 0); j <= Math.min(j1, nz); j++) {
        top = Math.max(top, h[i * (nz + 1) + j]);
      }
    }
    return Math.ceil(top + margin);
  };
};

/**
 * The solid of a forest walked in `walked` (a generated beach's clearings and paths, gen/beach/forest/;
 * the hand-made map's glade and paths by default).
 */
export const forestSolid = (walked: Quad[] = WALKED): Brush[] => {
  const [z0, z1] = [EDGE.cape - 2, ZED - EDGE.cape + 2];
  const edges = (k: 0 | 1) => [...walked, FOOT].flatMap(q => [q[k], q[k + 2]]);
  const [xs, zs] = [
    cuts(EDGE.east, FAR, edges(0), SOLID.step[0]),
    cuts(z0, z1, edges(1), SOLID.step[1], MID),
  ];
  const under = (x: number, z: number) => x > FOOT[0] && x < FOOT[2] && z > FOOT[1] && z < FOOT[3];
  const top = sheet(EDGE.east, FAR, z0, walked);
  // Each column of cells: its runs of solid along z, each [z0, z1, its foot, its top].
  const columns = xs.slice(1).map((xb, i) => {
    const x = (xs[i] + xb) / 2;
    const runs: number[][] = [];
    zs.slice(1).forEach((zb, j) => {
      const z = (zs[j] + zb) / 2;
      if (walkedIn(x, z, walked)) {
        return;
      }
      const foot = under(x, z) ? CEIL + 0.1 : -10;
      const y = top(xs[i], zs[j], xb, zb);
      const last = runs[runs.length - 1];
      if (last && last[1] === zs[j] && last[2] === foot && last[3] === y) {
        last[1] = zb;
      } else {
        runs.push([zs[j], zb, foot, y]);
      }
    });
    return runs;
  });
  // Neighbouring columns with the same runs make one box each.
  const out: Brush[] = [];
  let from = 0;
  for (let i = 1; i <= columns.length; i++) {
    if (i < columns.length && `${columns[i]}` === `${columns[from]}`) {
      continue;
    }
    for (const [a, b, foot, y] of columns[from]) {
      out.push({ ...ghost(box(xs[from], foot, a, xs[i], y, b, STONE)), slick: true, sheer: true });
    }
    from = i;
  }
  return out;
};

/** The forest's solid: ghost boxes everywhere behind the first palms but the paths and the glade. */
export const FOREST_SOLID = forestSolid();
