// Seraphfall's ruins (docs/SERAPH.md, the user, 2026-12-15): what is drawn over each box of the
// choir's ruins round a camp (shared/seraph/ruins.ts), and which of its faces a runner touches.
// A wall's run carries its ashlar face, its windows' bays over the sill and the rubble at its foot;
// a pier its shafts and broken core; the fallen block itself. Drawn red's way, then mirrored for blue.
import { MID, type Piece } from '../../../shared/seraph/constants';
import { FOOT, PIERS, type Wall } from '../../../shared/seraph/ruins';
import { PERCH } from '../../../shared/seraph/frame';
import { mirrored } from '../mesh';
import type { Face } from '../types';
import { BAYS } from './data';
import { frameOf } from './frame';
import { bay } from './window';
import { block, pier, rubble, run } from './wall';

/** Red's twin of a piece of blue's. */
const reddened = (p: Piece): Piece =>
  p.min[2] > MID
    ? p
    : { ...p, min: [p.min[0], p.min[1], 2 * MID - p.max[2]], max: [p.max[0], p.max[1], 2 * MID - p.min[2]] };

/** The wall a piece stands in, red's (none for a block). */
const wallOf = (p: Piece): Wall | undefined =>
  p.along == 'x'
    ? 'back'
    : p.along == 'z'
      ? p.min[0] < (PERCH.x[0] + PERCH.x[1]) / 2
        ? 'west'
        : 'east'
      : undefined;

/** The faces of a ruin's box a runner touches: a run's inner face and a side run's ends; a block's top and sides; no pier's. */
export const ruinFaces = (p: Piece): Face[] => {
  const w = wallOf(p);
  const red = p.min[2] > MID;
  if (!w) {
    return [{ a: 1, s: 1 }, ...[0, 2].flatMap(a => [-1, 1].map((s): Face => ({ a, s })))];
  }
  if (p.min[1] != FOOT) {
    return [];
  }
  if (w == 'back') {
    return [{ a: 2, s: red ? -1 : 1 }];
  }
  return [{ a: 0, s: w == 'west' ? 1 : -1 }, { a: 2, s: -1 }, { a: 2, s: 1 }];
};

/** The mesh over a ruin's box `p`. */
export const ruin = (o: number[], p: Piece) => {
  const red = p.min[2] > MID;
  const q = reddened(p);
  const w = wallOf(q);
  const t: number[] = [];
  if (!w) {
    block(t, q.min, q.max, red);
  } else {
    const f = frameOf(w);
    const [s0, s1] = w == 'back' ? [q.min[0], q.max[0]] : [q.min[2], q.max[2]];
    if (q.min[1] == FOOT) {
      run(t, f, w, s0, s1, red);
      BAYS.forEach((b, k) => {
        if (b.wall == w && b.at[0] >= s0 - 0.01 && b.at[1] <= s1 + 0.01) {
          bay(t, f, b, k, red);
        }
      });
      rubble(t, f, w, s0, s1, red);
    } else {
      const id = PIERS.findIndex(r => r.wall == w && r.at[0] == s0 && r.at[1] == s1);
      pier(t, f, s0, s1, q.max[1], w != 'back', red, id);
    }
  }
  const out = red ? t : mirrored(t, MID);
  for (const v of out) {
    o.push(v);
  }
};
