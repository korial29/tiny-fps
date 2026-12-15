// Seraphfall's ruins (docs/SERAPH.md, the user, 2026-12-15): what is drawn over each box of the
// sanctuary's ruins round a camp (shared/seraph/ruins.ts), and which of its faces a runner touches.
// A low section's step draws its own masonry; a windowed section and the arch are drawn whole with
// their first box; the first fallen block brings the rubble. Drawn red's way, then mirrored for blue.
import { MID, type Piece } from '../../../shared/seraph/constants';
import { BLOCKS, SECTIONS, sectionBoxes } from '../../../shared/seraph/ruins';
import { mirrored } from '../mesh';
import type { Face } from '../types';
import { boxed, rubble } from './rubble';
import { section } from './section';

/** Red's twin of a piece of blue's. */
const reddened = (p: Piece): Piece =>
  p.min[2] > MID
    ? p
    : {
        ...p,
        min: [p.min[0], p.min[1], 2 * MID - p.max[2]],
        max: [p.max[0], p.max[1], 2 * MID - p.min[2]],
      };

const same = (a: Piece, b: Piece) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-6 && Math.abs(a.max[k] - b.max[k]) < 1e-6,
  );

/** The section a ruin's box belongs to, and which of its boxes it is; none for a fallen block. */
const placeOf = (p: Piece) => {
  for (let i = 0; i < SECTIONS.length; i++) {
    const k = sectionBoxes(SECTIONS[i]).findIndex(b => same(b, p));
    if (k >= 0) {
      return { i, k };
    }
  }
  return undefined;
};

/** The faces a runner touches: a section's inner face up to where it is tight; a low step's top and ends; a fallen block's top and sides. */
export const ruinFaces = (p: Piece): Face[] => {
  const q = reddened(p);
  const red = p.min[2] > MID;
  const at = placeOf(q);
  if (!at) {
    return [{ a: 1, s: 1 }, ...[0, 2].flatMap(a => [-1, 1].map((s): Face => ({ a, s })))];
  }
  const s = SECTIONS[at.i];
  if (at.k > 0 && !s.steps) {
    return [];
  }
  const inner: Face =
    s.wall == 'back' ? { a: 2, s: red ? -1 : 1 } : { a: 0, s: s.wall == 'west' ? 1 : -1 };
  if (!s.steps) {
    return [inner];
  }
  const a = s.wall == 'back' ? 0 : 2;
  return [inner, { a: 1, s: 1 }, { a, s: -1 }, { a, s: 1 }];
};

/** The mesh over a ruin's box `p`. */
export const ruin = (o: number[], p: Piece) => {
  const red = p.min[2] > MID;
  const q = reddened(p);
  const at = placeOf(q);
  const t: number[] = [];
  if (at) {
    section(t, SECTIONS[at.i], at.k, red, at.i);
  } else {
    const k = BLOCKS.findIndex(
      b => Math.abs(b.x[0] - q.min[0]) < 1e-6 && Math.abs(b.z[0] - q.min[2]) < 1e-6,
    );
    boxed(t, q.min, q.max, red, k);
    if (k == 0) {
      rubble(t, red);
    }
  }
  const out = red ? t : mirrored(t, MID);
  for (const v of out) {
    o.push(v);
  }
};
