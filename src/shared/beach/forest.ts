// The forest behind the first palms (the user, 2026-11-29): solid but for red's path, blue's and
// the glade they lead to (FOREST), where the bunker's hatch is (beach/bunker.ts). The solid is
// ghost boxes, the forest's complement of those: cut on every line of the paths, the glade and
// the bunker's footprint, cells merged into strips along z, then strips alike along x. Over the
// bunker the boxes stand on its ceiling, clear of its rooms; it lies in red's half (the user,
// 2026-11-30), and the solid is cut alike over its twin in blue's. No DOM, no Node API.
import type { Brush } from '../world';
import { box, ghost } from './boxes';
import { CEIL, FOOT } from './bunker';
import { MID, STONE, ZED } from './constants';
import { EDGE, FOREST } from './frame';

type Quad = [number, number, number, number];

/** How far east the solid runs, past anything walked: the forest's mass is drawn beyond. */
const FAR = 215;

/** The rectangles walked in the forest, x0, z0, x1, z1: the glade and both paths. */
export const WALKED: Quad[] = [
  [FOREST.glade[0], MID - FOREST.glade[2], FOREST.glade[1], MID + FOREST.glade[2]],
  ...FOREST.path.map(([x0, z0, x1, z1]): Quad => [x0, z0, x1, z1]),
  ...FOREST.path.map(([x0, z0, x1, z1]): Quad => [x0, ZED - z1, x1, ZED - z0]),
];

/** True when (x, z) is in the forest's glade or on a path. */
export const walkedIn = (x: number, z: number): boolean =>
  WALKED.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

const solid = (): Brush[] => {
  const [z0, z1] = [EDGE.cape - 2, ZED - EDGE.cape + 2];
  // The bunker's footprint, in red's half, and its twin in blue's: the solid stays the same on
  // both sides of the centre line (over blue's, where the ground is whole, its foot is in it).
  const holes: Quad[] = [FOOT, [FOOT[0], ZED - FOOT[3], FOOT[2], ZED - FOOT[1]]];
  const cuts = (k: 0 | 1, lo: number, hi: number) =>
    [
      ...new Set(
        [lo, hi, ...[...WALKED, ...holes].flatMap(q => [q[k], q[k + 2]])].filter(
          v => v >= lo && v <= hi,
        ),
      ),
    ].sort((a, b) => a - b);
  const [xs, zs] = [cuts(0, EDGE.east, FAR), cuts(1, z0, z1)];
  const under = (x: number, z: number) =>
    holes.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]);
  // Each column of cells: its runs of solid along z, each [z0, z1, its foot].
  const columns = xs.slice(1).map((x1, i) => {
    const x = (xs[i] + x1) / 2;
    const runs: number[][] = [];
    zs.slice(1).forEach((zb, j) => {
      const z = (zs[j] + zb) / 2;
      if (walkedIn(x, z)) {
        return;
      }
      const foot = under(x, z) ? CEIL + 0.1 : -10;
      const last = runs[runs.length - 1];
      if (last && last[1] === zs[j] && last[2] === foot) {
        last[1] = zb;
      } else {
        runs.push([zs[j], zb, foot]);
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
    for (const [a, b, foot] of columns[from]) {
      out.push({ ...ghost(box(xs[from], foot, a, xs[i], 40, b, STONE)), slick: true, sheer: true });
    }
    from = i;
  }
  return out;
};

/** The forest's solid: ghost boxes everywhere behind the first palms but the paths and the glade. */
export const FOREST_SOLID = solid();
