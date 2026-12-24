// Seraphfall's sculpture (docs/SERAPH.md): which mesh family is drawn over each box of LAYOUT, and
// which faces of the box a runner touches: there the drawn surface stays within SKIN of the box
// (fit.test.ts). The rest of a piece is free: it bulges, tapers and hangs.
import { MID, type Piece } from '../../shared/seraph/constants';
import { WING } from '../../shared/seraph/frame';
import { plate as iron } from './chain';
import { curtain } from './curtain';
import { quill, step } from './feather';
import { arc, crest } from './halo';
import { basin, rim } from './heart';
import { crag, crust, islet } from './hell';
import { perch } from './perch';
import { ruin, ruinFaces } from './ruins/ruin';
import { pier } from './ruins/pier';
import { bone, lintel, rib } from './rib';
import { skull } from './skull';
import { LEDGE } from './data';
import { tread } from './stair';
import { blade, guard } from './sword';
import type { Face } from './types';

const size = (p: Piece) => p.max.map((v, i) => v - p.min[i]);
/** A floor: a box a metre or two thick, walked on. */
const flat = (p: Piece) => size(p)[1] <= 2;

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
    case 'limb':
    case 'stair':
    case 'vertebra':
    case 'sinew':
      return [{ a: 1, s: 1 }];
    case 'halo':
      return flat(p) ? FLOOR : flanks(2);
    case 'sword':
      // The blade over the guard: its two flats (its edges stand past the box, sword.ts). Under the guard nobody goes.
      return flat(p) ? FLOOR : p.max[1] > 0 ? flanks(0) : [];
    case 'heart':
      return flat(p) ? FLOOR : ALL.filter(f => f.a != 1 || f.s > 0);
    case 'crust':
      // Its top, and the ledge along the river; the walls of the map stand along its other sides.
      return [
        { a: 1, s: 1 },
        { a: 2, s: p.min[2] + p.max[2] > 2 * MID ? -1 : 1, band: LEDGE },
      ];
    case 'crag':
      // A nave's cover stands free: all but its foot. A step is
      if (!p.down) {
        return WALL;
      }
      // a block of rock down to the crust: its tread and its two flanks, which a runner on the crust walks along.
      return [{ a: 1, s: 1 }, ...flanks(p.along == 'x' ? 2 : 0)];
    case 'ruin':
      return ruinFaces(p);
    case 'terrace':
      // A generated terrace's balcony or pier: its top, and its flanks, jumped at, hung from and run along.
      return WALL;
    default:
      return tall(p) ? WALL : FLOOR;
  }
};

/** The mesh over the box of `p`, and what hangs off it that nobody touches; its see-through feathers to `veil`. */
export const sculpt = (o: number[], p: Piece, veil = o) => {
  switch (p.kind) {
    case 'feather':
      return flat(p) ? step(o, p) : quill(o, p);
    case 'rib':
      return rib(o, p);
    case 'bone':
      return flat(p) ? bone(o, p) : size(p)[1] > 8 ? skull(o, p) : lintel(o, p);
    case 'limb':
      // Drawn whole, not a box at a time: wing.ts.
      return;
    case 'stair':
    case 'vertebra':
    case 'sinew':
      return tread(o, p);
    case 'halo':
      return flat(p) ? arc(o, p) : crest(o, p);
    case 'sword':
      return flat(p) ? guard(o, p) : blade(o, p, p.max[1] > 0);
    case 'heart':
      return flat(p) ? basin(o, p) : rim(o, p);
    case 'perch':
      return perch(o, p, WING.flag, veil);
    case 'crust':
      return crust(o, p);
    case 'crag':
      return crag(o, p);
    case 'islet':
      return islet(o, p);
    case 'ruin':
      return ruin(o, p);
    case 'terrace':
      return pier(o, p);
    case 'link':
      if (tall(p)) {
        return curtain(o, p);
      }
      iron(o, p);
  }
};
