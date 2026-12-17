// A generated Seraphfall's centre line (index.ts): the floors the three lanes cross it on, written
// once. The back (the high lane's), the sternum (the middle's) and the sword's guard over the river
// of lava (the low lane's), the blade through it; or, on a nave seed, the sanctuary's floor fallen
// across the line with its piers and blocks, and a gallery of gold along it. No DOM, no Node API.
import { piece } from '../../seraph/boxes';
import { MID, type Piece } from '../../seraph/constants';
import { LEVEL } from '../../seraph/frame';
import type { Draw } from '../random';
import { CENTRE, NAVE, type LaneKind } from './data';
import type { Centre, Stone } from './types';

/** A floor a metre thick across the line, `half` either side of x and `long` either side of it along z. */
const floor = (kind: Piece['kind'], x: number, half: number, y: number, long: number): Piece =>
  piece(kind, x - half, y - 1, MID - long, x + half, y, MID + long, 'z');

/** A floor's end on red's side as a lane's last stone. */
const endOf = (p: Piece, x: number): Stone => ({
  x,
  y: p.max[1],
  z: [MID, p.max[2]],
  half: (p.max[0] - p.min[0]) / 2,
  kind: p.kind,
});

/** The guard and the blade through it, on the low lane's line. */
const sword = (x: number): Piece[] => {
  const { y, half, long } = CENTRE.guard;
  const blade = (y0: number, y1: number) => piece('sword', x - 1, y0, MID - 1, x + 1, y1, MID + 1);
  return [floor('sword', x, half, y, long), blade(LEVEL.hell + 1, y - 1), blade(y, LEVEL.mid - 1)];
};

/** Whether two boxes' footprints come within `gap` of each other. */
const near = (a: Piece, b: Piece, gap: number) =>
  a.min[0] < b.max[0] + gap &&
  b.min[0] < a.max[0] + gap &&
  a.min[2] < b.max[2] + gap &&
  b.min[2] < a.max[2] + gap;

/**
 * The nave's cover, red's: curtains of chain hung down to its floor (client/seraph/curtain.ts) and
 * blocks of basalt (client/seraph/hell.ts crag()), clear of the line (their mirror is blue's), of one another, of the
 * middle lane's way and of the gallery's shadow by `clear`.
 */
const cover = (d: Draw, nave: Piece, keep: Piece[]): Piece[] => {
  const c = NAVE.cover;
  const out: Piece[] = [];
  const y = nave.max[1];
  const want = d.int(c.count);
  for (let t = 0; t < c.tries && out.length < want; t++) {
    const hung = d.chance(0.5);
    // A curtain stands along z, its flanks across x (client/seraph/curtain.ts); a block either way.
    const across = !hung && d.chance(0.5);
    const [l, h, thick] = hung
      ? [d.step(c.curtain.long, 0.1), d.step(c.curtain.high, 0.1), 1]
      : [d.step(c.block.long, 0.1), d.step(c.block.high, 0.1), d.step(c.block.wide, 0.1)];
    const [w, dz] = across ? [l, thick] : [thick, l];
    const x = d.step([nave.min[0] + 1 + w / 2, nave.max[0] - 1 - w / 2], 0.1);
    const z = d.step([MID + 1.5 + dz / 2, nave.max[2] - 1 - dz / 2], 0.1);
    const p = piece(
      hung ? 'link' : 'crag',
      x - w / 2,
      y,
      z - dz / 2,
      x + w / 2,
      y + h,
      z + dz / 2,
      across ? 'x' : 'z',
    );
    if (![...keep, ...out].some(q => near(p, q, c.clear))) {
      out.push(p);
    }
  }
  return out;
};

/**
 * The centre line's floors for the lanes on x `xs` (by lane): the back, the sternum and the guard;
 * on a nave seed the nave, its gallery and the guard. With the nave, `mine` are red's pieces of
 * cover, mirrored by the caller as the lanes are.
 */
export const centreOf = (
  d: Draw,
  xs: Record<LaneKind, number>,
  nave: boolean,
): Centre & { mine: Piece[] } => {
  const guard = sword(xs.low);
  if (!nave) {
    const back = floor(
      'bone',
      xs.high,
      d.step(CENTRE.back.half, 0.25),
      CENTRE.back.y,
      d.step(CENTRE.back.long, 0.25),
    );
    const sternum = floor(
      'bone',
      xs.mid,
      d.step(CENTRE.sternum.half, 0.25),
      CENTRE.sternum.y,
      d.step(CENTRE.sternum.long, 0.25),
    );
    return {
      ends: {
        high: endOf(back, xs.high),
        mid: endOf(sternum, xs.mid),
        low: endOf(guard[0], xs.low),
      },
      pieces: [back, sternum, ...guard],
      mine: [],
      nave,
    };
  }
  // Past the outer lanes by a margin each side.
  const lanes = Object.values(xs);
  const [x0, x1] = [
    Math.min(...lanes) - d.step(NAVE.x, 0.25),
    Math.max(...lanes) + d.step(NAVE.x, 0.25),
  ];
  const long = d.step(NAVE.long, 0.25);
  const floorOf = piece(
    'islet',
    x0,
    CENTRE.sternum.y - 1,
    MID - long,
    x1,
    CENTRE.sternum.y,
    MID + long,
    'z',
  );
  const g = NAVE.gallery;
  const gallery = floor('feather', xs.high, g.half, g.y, long + 3);
  // Kept clear: the middle lane's way from its landing to the line, and under the gallery.
  const landing = piece('islet', xs.mid - 2, 0, MID, xs.mid + 2, 0, floorOf.max[2]);
  return {
    ends: {
      high: endOf(gallery, xs.high),
      mid: { ...endOf(floorOf, xs.mid), half: 3 },
      low: endOf(guard[0], xs.low),
    },
    pieces: [floorOf, gallery, ...guard],
    mine: cover(d, floorOf, [landing, gallery]),
    nave,
  };
};
