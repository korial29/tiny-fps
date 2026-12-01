// Seraphfall's sculpture (docs/SERAPH.md): which mesh family is drawn over each box of LAYOUT, and
// which faces of the box a runner touches: there the drawn surface stays within SKIN of the box
// (fit.test.ts). The rest of a piece is free: it bulges, tapers and hangs.
import { MID, type Piece } from '../../shared/seraph/constants';
import { LEVEL, WING } from '../../shared/seraph/frame';
import { collar, plate as iron, under } from './chain';
import { curtain } from './curtain';
import { quill, step } from './feather';
import { arc, crest } from './halo';
import { basin, rim } from './heart';
import { perch } from './perch';
import { bone, lintel, rib } from './rib';
import { skull } from './skull';
import { LEDGE } from './slab';
import { vertebra } from './spine';
import { blade, guard } from './sword';
import type { Face } from './types';

const size = (p: Piece) => p.max.map((v, i) => v - p.min[i]);
/** A floor: a box a metre or two thick, walked on. */
const flat = (p: Piece) => size(p)[1] <= 2;
/** A stair's link, not a platform: the chains' plates no longer than their lane is wide. */
const stair = (p: Piece) => size(p)[2] <= 3 && size(p)[0] <= 4;

/** The top, and the ledge round it. */
const FLOOR: Face[] = [
  { a: 1, s: 1 },
  ...[0, 2].flatMap(a => [-1, 1].map((s): Face => ({ a, s, band: LEDGE }))),
];
/** The two flanks of a wall thin across `a`. */
const flanks = (a: number): Face[] => [
  { a, s: -1 },
  { a, s: 1 },
];
const ALL: Face[] = [0, 1, 2].flatMap(a => [-1, 1].map((s): Face => ({ a, s })));

/** The curtain along the stair's flank: a wall of iron, not a floor (chains.ts CURTAIN). */
const tall = (p: Piece) => p.kind == 'link' && size(p)[1] > 4;
/** Its faces: all but its foot, under the play space. */
const WALL: Face[] = [{ a: 1, s: 1 }, ...flanks(0), ...flanks(2)];

/** The faces of the box of `p` a runner touches. */
export const touched = (p: Piece): Face[] => {
  const [, h] = size(p);
  switch (p.kind) {
    case 'feather':
      return flat(p) ? FLOOR : flanks(0);
    case 'rib':
      return flanks(0);
    case 'bone':
      // The skull: its top and the face the back's runners pull up on. The lintel: slid under, run into, landed on.
      return flat(p)
        ? FLOOR
        : h > 8
          ? [
              { a: 1, s: 1 },
              { a: 0, s: -1 },
            ]
          : [{ a: 1, s: 1 }, { a: 1, s: -1 }, ...flanks(2)];
    case 'vertebra':
      return [{ a: 1, s: 1 }, ...flanks(0)];
    case 'halo':
      return flat(p) ? FLOOR : flanks(2);
    case 'sword':
      // The blade over the guard: its two flats (its edges stand past the box, sword.ts). Under the guard nobody goes.
      return flat(p) ? FLOOR : p.max[1] > 0 ? flanks(0) : [];
    case 'heart':
      return flat(p) ? FLOOR : ALL.filter(f => f.a != 1 || f.s > 0);
    default:
      return tall(p) ? WALL : FLOOR;
  }
};

/** The mesh over the box of `p`, and what hangs off it that nobody touches. */
export const sculpt = (o: number[], p: Piece) => {
  switch (p.kind) {
    case 'feather':
      return flat(p) ? step(o, p) : quill(o, p);
    case 'rib':
      return rib(o, p);
    case 'bone':
      return flat(p) ? bone(o, p) : size(p)[1] > 8 ? skull(o, p) : lintel(o, p);
    case 'vertebra':
      return vertebra(o, p);
    case 'halo':
      return flat(p) ? arc(o, p) : crest(o, p);
    case 'sword':
      return flat(p) ? guard(o, p) : blade(o, p, p.max[1] > 0);
    case 'heart':
      return flat(p) ? basin(o, p) : rim(o, p);
    case 'perch':
      return perch(o, p, WING.flag);
    case 'link':
      if (tall(p)) {
        return curtain(o, p);
      }
      iron(o, p);
      if (stair(p)) {
        collar(o, p);
      }
      // Not under the stair's last link: the anchor is there.
      if (stair(p) && p.max[1] > LEVEL.low) {
        under(o, p, p.min[2] > MID ? -1 : 1);
      }
  }
};
