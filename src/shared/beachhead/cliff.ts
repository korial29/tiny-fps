// The landing's cliffs (the user, 2026-12-22: "put the bunkers much higher, on cliffs, with a
// platforming game on the cliff's rocks to climb up to the summit"): the rock's faces, from the
// beach's back up to the bunkers' lip. The relief has no slope limit (a body walks up any ground),
// so the rock is boxes (climb.ts) and the relief jumps up inside them (ground.ts); the scenery
// (client/beachhead/cliff.ts) draws the faces from the same numbers. No Math.sin nor Math.cos: host
// and clients build the same boxes. No DOM, no Node API.
import { noise } from '../maths/noise';
import { FRAME } from './frame';

const sm = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/** The cliffs' lip: the clifftop's height at its edge. */
export const LIP_Y = 29;
/** The most walls one over the other, the lip's the last. */
export const WALLS = 4;

/**
 * A wall in a block of the cliffs: its face's x and its top's height at the block's first z and at
 * its last one (a ledge that tilts). None (0): the rock goes straight up there to the next one.
 */
type Wall = [x0: number, x1: number, y0: number, y1: number] | 0;
/**
 * A block of the cliffs along z, from the last one's end `to` z: its walls (WALLS of them, the lip's
 * last), and how far their faces wander into the rock (`rough`, m). `climb`: a bay with its climb.
 */
interface Block {
  to: number;
  walls: [Wall, Wall, Wall, Wall];
  rough: number;
  climb?: number;
}

/**
 * The three bays' walls, from the sand to the lip: their faces' x, 7.5 m back in all from the
 * headlands' lip, the ledges 4.7 m deep for the climbs' columns; and each climb's own ledges'
 * heights, south, middle, north. A wall is higher than the best a marine reaches (a double jump and
 * a grab, 4.5 m) and at most 6.9 m, so that a climb's three moves get up it (climb.ts).
 */
export const BAY = {
  x: [90, 94.7, 99.3, 104],
  tops: [
    [10.3, 16.4, 22.5, LIP_Y],
    [11.1, 17.2, 23.1, LIP_Y],
    [10.7, 16.7, 22.8, LIP_Y],
  ],
};
const bay = (climb: number, to: number): Block => ({
  to,
  climb,
  rough: 0,
  walls: BAY.x.map((x, k) => [x, x, BAY.tops[climb][k], BAY.tops[climb][k]]) as Block['walls'],
});

/** A chimney's walls: straight up at a line of the relief's, whose jump up starts there. */
const CLEFT: Block['walls'] = [0, 0, 0, [99.9, 99.9, LIP_Y, LIP_Y]];
/**
 * How far back the rock of a lip higher than the clifftop runs, x: the horns of rock either side of each
 * bunker, 5 m over the clifftop's ledge (a marine gets 3.6 m up), out of its gun's fan. They close the way to the ledge before its slit
 * where an invisible bound did (the user, 2026-12-22: nothing solid that is not drawn).
 */
export const HORN_X = 101;
/** A horn is no slab: its top humps `high` m up its middle, broken by `rough`, and its back is `deep` m further there than at its ends. */
const HORN = { high: 1.6, rough: 1.2, deep: 1 };
/** Whether the block's lip is a horn. */
const horned = (b: Block) => (b.walls[WALLS - 1] as number[])[2] > LIP_Y + 3;
/** How far back the horn at z runs, x. */
export const hornBack = (z: number): number => {
  const t = blockAt(z)[1];
  return HORN_X - 0.6 + HORN.deep * (4 * t * (1 - t)) * noise(z / 1.1, 4.5, 191);
};
/**
 * The cliffs from south to north (the user, 2026-12-22: a natural sea cliff, not a terraced quarry).
 * Between the bays, a shoulder of rock standing 7 to 12 m proud of them: a chimney (a cleft from the
 * sand to the lip, between two of the relief's lines (even z)), a buttress with a low foot and a high shoulder, the bunker's headland between two horns, its two
 * ledges tilted 4 m over 10, another buttress, another chimney. A bay's ledges end against sheer
 * rock, so each climb's are at their own height, and no ledge leads from one to the next. Every
 * step from a ledge to the next one over it, or to one beside it, is within a stride or over 4.7 m.
 * The blocks meet on the strips of the boxes (climb.ts, 0.5 m). Before a gun (x 101, y 31.4) the rock stays under its line to the seawall, 0.9 m down a metre.
 */
export const BLOCKS: Block[] = [
  {
    to: 7,
    rough: 1,
    walls: [[87, 88.5, 14, 12], 0, [95, 92.5, 24.4, 22.4], [100, 98, 30.6, 29.6]],
  },
  bay(0, 24),
  { to: 26, rough: 0, walls: CLEFT },
  {
    to: 30.5,
    rough: 0.9,
    walls: [[87, 85, 11.8, 12.4], 0, [92.4, 91.6, 21.2, 22.3], [97.8, 96.8, 33.4, 33.4]],
  },
  {
    to: 41.5,
    rough: 0.8,
    walls: [[85.4, 86.4, 12.2, 16], [92.2, 91.8, 17.8, 21.6], 0, [98.7, 98.7, LIP_Y, LIP_Y]],
  },
  {
    to: 46,
    rough: 0.9,
    walls: [[86.6, 88.4, 12, 12.8], 0, [91.8, 93.4, 23, 22.4], [96.8, 98, 33.4, 33.4]],
  },
  { to: 48, rough: 0, walls: CLEFT },
  { to: 50.5, rough: 0.5, walls: [0, 0, [92.6, 93.6, 24, 22.6], [98.6, 101, 29.8, 29.2]] },
  bay(1, 72),
  { to: 74, rough: 0, walls: CLEFT },
  {
    to: 78.5,
    rough: 1,
    walls: [[88, 85.6, 12, 11.8], 0, [93.6, 91.8, 22.4, 23.4], [98.2, 96.8, 33.4, 33.4]],
  },
  {
    to: 89.5,
    rough: 0.8,
    walls: [[86.4, 85.2, 16.2, 12.4], [92, 92.2, 21.7, 17.8], 0, [98.7, 98.7, LIP_Y, LIP_Y]],
  },
  {
    to: 94,
    rough: 0.9,
    walls: [[85.2, 87.4, 12.4, 11.8], 0, [91.8, 92.8, 22.2, 21.5], [96.8, 98, 33.4, 33.4]],
  },
  { to: 96, rough: 0, walls: CLEFT },
  bay(2, 113),
  {
    to: Infinity,
    rough: 1,
    walls: [[88.2, 86.6, 12, 14.4], 0, [92.6, 95, 22.6, 24.6], [98.2, 100, 29.6, 30.7]],
  },
];
/** The z where one block meets the next. */
export const JOINTS: number[] = BLOCKS.slice(0, -1).map(b => b.to);
/** How far past the beach's ends the outer blocks' far end is. */
const PAST = 6;
/**
 * Where a bay's walls swell out toward the sea between its columns, `out` m at the middle of each
 * range: by climb and wall, z0 and z1.
 */
const SWELL: [climb: number, k: number, z0: number, z1: number, out: number][] = [
  [0, 0, 17.4, 24, 2],
  [0, 1, 7, 11.4, 1.3],
  [0, 2, 16, 18.8, 0.7],
  [0, 3, 21, 24, 1.2],
  [1, 0, 61.4, 72, 2.2],
  [1, 1, 50.5, 54, 1.4],
  [1, 2, 59, 63, 1],
  [1, 2, 66.8, 72, 1.5],
  [1, 3, 57, 60.6, 0.9],
  [1, 3, 67, 72, 1.6],
  [2, 0, 96, 102.6, 2],
  [2, 1, 108.6, 113, 1.3],
  [2, 2, 101.2, 104, 0.7],
  [2, 3, 96, 99, 1.2],
];
/** About the sand's height at the cliffs' foot. */
const FOOT_Y = 5;
/** Metres a block's ledges wander up and down along z, and the least a ledge is deep. */
const [UNEVEN, LEAST] = [0.5, 0.8];

/** The block at z, and how far along it z is, 0 to 1. */
const blockAt = (z: number): [Block, number, number] => {
  let i = 0;
  while (z >= BLOCKS[i].to) {
    i++;
  }
  const z0 = i ? BLOCKS[i - 1].to : -PAST;
  const z1 = i < BLOCKS.length - 1 ? BLOCKS[i].to : FRAME.wide + PAST;
  return [BLOCKS[i], Math.min(Math.max((z - z0) / (z1 - z0), 0), 1), i];
};

/** Whether wall `k` has a ledge at z (the lip always): else the rock goes straight up to the next one. */
export const stands = (z: number, k: number): boolean => blockAt(z)[0].walls[k] !== 0;

/** The x of wall `k`'s face at z (0 the lowest). */
export const face = (z: number, k: number): number => {
  const [b, t, i] = blockAt(z);
  const w = b.walls[k];
  if (!w) {
    return face(z, k + 1);
  }
  let x = w[0] + (w[1] - w[0]) * t;
  // The headlands' lip is straight before the guns.
  if (k < WALLS - 1 || !b.walls[1]) {
    x += b.rough * noise(z / 2.3, 9.5 + 4 * k + i, 181);
  }
  for (const [c, j, z0, z1, out] of SWELL) {
    if (c === b.climb && j === k && z > z0 && z < z1) {
      // Rounded: up over a third of the range from either end.
      x -= out * sm((3 * (z - z0)) / (z1 - z0)) * sm((3 * (z1 - z)) / (z1 - z0));
    }
  }
  return k === WALLS - 1 ? x : Math.min(x, face(z, k + 1) - LEAST);
};
/** The top of wall `k` at z: the height of the ledge over it. */
export const topOf = (z: number, k: number): number => {
  const [b, t, i] = blockAt(z);
  const w = b.walls[k];
  if (w) {
    const flat = k === WALLS - 1 || b.climb !== undefined;
    if (k === WALLS - 1 && horned(b)) {
      const hump = 4 * t * (1 - t);
      return w[2] + hump * (HORN.high + HORN.rough * (noise(z / 0.9, 2.5, 193) - 0.5));
    }
    return (
      w[2] + (w[3] - w[2]) * t + (flat ? 0 : UNEVEN * (noise(z / 3, 3.5 + 5 * k + i, 189) - 0.5))
    );
  }
  // No ledge: its share of the way from the last one to the next, for the drawing's rows.
  let [lo, hi] = [k - 1, k + 1];
  while (lo >= 0 && !b.walls[lo]) {
    lo--;
  }
  while (!b.walls[hi]) {
    hi++;
  }
  const under = lo < 0 ? FOOT_Y : topOf(z, lo);
  return under + ((topOf(z, hi) - under) * (k - lo)) / (hi - lo);
};
/** The x of the cliffs' foot and of their lip at z. */
export const footX = (z: number): number => face(z, 0);
export const lipX = (z: number): number => face(z, WALLS - 1);
/**
 * The furthest back the lip is within a lattice's cell (2 m) of z: from there the relief is up on the
 * clifftop, never a slope of ground bared in a chimney narrower than its squares.
 */
export const backX = (z: number): number => {
  let x = -Infinity;
  for (let d = -1.9; d < 2; d += 0.38) {
    x = Math.max(x, lipX(z + d));
  }
  return x;
};
/** Whether (x, z) is on the rock, `m` m round it: nothing grows there and no shell falls. */
export const onRock = (x: number, z: number, m = 0): boolean =>
  x > footX(z) - m && x < lipX(z) + 3 + m;
