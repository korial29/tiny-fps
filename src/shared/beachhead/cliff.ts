// The landing's cliffs (the user, 2026-12-22: "put the bunkers much higher, on cliffs, with a
// platforming game on the cliff's rocks to climb up to the summit"): the rock's faces, from the
// beach's back up to the bunkers' lip. The relief has no slope limit (a body walks up any ground),
// so the rock is boxes (climb.ts) and the relief jumps up inside them (ground.ts); the scenery
// (client/beachhead/cliff.ts) draws the faces from the same numbers. No Math.sin nor Math.cos: host
// and clients build the same boxes. No DOM, no Node API.
import { hash } from '../maths/hash';
import { FRAME } from './frame';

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
 * bunker, out of its gun's fan. They close the way to the ledge before its slit
 * where an invisible bound did (the user, 2026-12-22: nothing solid that is not drawn). A crag that
 * falls away from the casemate, no pillar: 3 to 4.6 m over the clifftop, over any class's jump, and
 * its rock gives no hold (climb.ts, `slick`), so nobody perches on it.
 */
export const HORN_X = 101;
/** How far back a horn's rock runs at its outer end and by the casemate, from HORN_X. */
const HORN = [-1, 0.4];
/**
 * A horn's corners broken off in steps (the user, 2027-01-01: no square blocks), from each of its ends in: how
 * far along z each step runs to, and how far its face stands back there, more at the casemate's side;
 * there its top comes down too, never under what keeps every class off it (`least`).
 */
const BROKEN = {
  steps: [
    [0.75, 0.95, 1.1],
    [2.25, 0.4, 0.45],
  ],
  outer: 0.3,
  least: 32.2,
};
/** Whether the block's lip is a horn. */
const horned = (b: Block) => Math.max(...(b.walls[WALLS - 1] as number[]).slice(2)) > LIP_Y + 3;
/** How far back the horn at z runs, x; 0 where there is none. */
export const hornBack = (z: number): number => {
  const [b, t] = blockAt(z);
  if (!horned(b)) {
    return 0;
  }
  const [, , y0, y1] = b.walls[WALLS - 1] as number[];
  const u = y1 > y0 ? t : 1 - t;
  return HORN_X + HORN[0] + (HORN[1] - HORN[0]) * u;
};
/** How far a horn's face stands back at z by its broken corners, and how much lower its top is. */
const brokenAt = (z: number): [back: number, down: number] => {
  const [b, , i] = blockAt(z);
  if (!horned(b) || !i) {
    return [0, 0];
  }
  const [, , y0, y1] = b.walls[WALLS - 1] as number[];
  // From the end by the casemate, the higher one, and from the other.
  const [low, high] = [z - BLOCKS[i - 1].to, b.to - z];
  const [near, far] = y1 > y0 ? [high, low] : [low, high];
  const at = (d: number) => BROKEN.steps.find(([to]) => d < to) ?? [0, 0, 0];
  const [, back, down] = at(near);
  return [Math.max(back, BROKEN.outer * at(far)[1]), down];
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
    walls: [[87, 85, 11.8, 12.4], 0, [92.4, 91.6, 21.2, 22.3], [98.6, 96.8, 32.1, 33.6]],
  },
  {
    to: 41.5,
    rough: 0.8,
    walls: [[85.4, 86.4, 12.2, 16], [92.2, 91.8, 17.8, 21.6], 0, [98.7, 98.7, LIP_Y, LIP_Y]],
  },
  {
    to: 46,
    rough: 0.9,
    walls: [[86.6, 88.4, 12, 12.8], 0, [91.8, 93.4, 23, 22.4], [96.8, 98.8, 33.4, 32]],
  },
  { to: 48, rough: 0, walls: CLEFT },
  { to: 50.5, rough: 0.5, walls: [0, 0, [92.6, 93.6, 24, 22.6], [98.6, 101, 29.8, 29.2]] },
  bay(1, 72),
  { to: 74, rough: 0, walls: CLEFT },
  {
    to: 78.5,
    rough: 1,
    walls: [[88, 85.6, 12, 11.8], 0, [93.6, 91.8, 22.4, 23.4], [98.9, 96.8, 32, 33.5]],
  },
  {
    to: 89.5,
    rough: 0.8,
    walls: [[86.4, 85.2, 16.2, 12.4], [92, 92.2, 21.7, 17.8], 0, [98.7, 98.7, LIP_Y, LIP_Y]],
  },
  {
    to: 94,
    rough: 0.9,
    walls: [[85.2, 87.4, 12.4, 11.8], 0, [91.8, 92.8, 22.2, 21.5], [96.8, 98.6, 33.7, 32.1]],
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
  [1, 0, 63, 72, 2.2],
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

/** The narrowest and the widest a facet of the rock is along z, m. */
const FACET = [2.2, 5.6];
/**
 * The corners of wall `k`'s facets in block `i`, along z: broad faces of uneven width (the user's
 * cliffs are sea rock, not organ pipes, 2026-12-22), the rock flat from one to the next.
 */
const CORNERS: number[][][] = BLOCKS.map((b, i) => {
  const [a, c] = [i ? BLOCKS[i - 1].to : -PAST, i < BLOCKS.length - 1 ? b.to : FRAME.wide + PAST];
  return b.walls.map((_, k) => {
    const out = [a];
    for (let n = 0; c - out[n] > FACET[0] * 1.7; n++) {
      const left = c - out[n];
      const w = FACET[0] + (FACET[1] - FACET[0]) * hash(i, 7 * k + n, 181);
      out.push(out[n] + Math.round(4 * Math.min(w, left - FACET[0] * 0.8)) / 4);
    }
    return [...out, c];
  });
});
/** A value of the facets' own, 0 to 1 at each corner (`s` its seed) and straight between them, at z on wall `k`. */
export const facetAt = (z: number, k: number, s: number): number => {
  const [, , i] = blockAt(z);
  const l = CORNERS[i][k];
  let n = 1;
  while (n < l.length - 1 && z > l[n]) {
    n++;
  }
  const t = Math.min(Math.max((z - l[n - 1]) / (l[n] - l[n - 1]), 0), 1);
  const at = (m: number) => hash(16 * i + m, k, s);
  return at(n - 1) + (at(n) - at(n - 1)) * t;
};
/** Every z where a facet or a swell of a wall starts, in order: the drawing's stations. */
export const BENDS: number[] = [
  ...new Set([
    ...CORNERS.flat(2),
    ...SWELL.flatMap(([, , a, b]) => [a, a + (b - a) / 3, b - (b - a) / 3, b]),
    // Either side of each step of a horn's broken corners.
    ...BLOCKS.flatMap((b, i) =>
      i && horned(b)
        ? BROKEN.steps.flatMap(([d]) =>
            [BLOCKS[i - 1].to + d, b.to - d].flatMap(z => [z - 0.06, z + 0.06]),
          )
        : [],
    ),
  ]),
].sort((a, b) => a - b);

/** Whether wall `k` has a ledge at z (the lip always): else the rock goes straight up to the next one. */
export const stands = (z: number, k: number): boolean => blockAt(z)[0].walls[k] !== 0;

/** The x of wall `k`'s face at z (0 the lowest). */
export const face = (z: number, k: number): number => {
  const [b, t] = blockAt(z);
  const w = b.walls[k];
  if (!w) {
    return face(z, k + 1);
  }
  let x = w[0] + (w[1] - w[0]) * t;
  // The headlands' lip is straight before the guns.
  if (k < WALLS - 1 || !b.walls[1]) {
    x += b.rough * facetAt(z, k, 183);
  }
  for (const [c, j, z0, z1, out] of SWELL) {
    if (c === b.climb && j === k && z > z0 && z < z1) {
      // Flat, up over a third of the range from either end.
      x -= out * Math.min((3 * (z - z0)) / (z1 - z0), (3 * (z1 - z)) / (z1 - z0), 1);
    }
  }
  if (k === WALLS - 1) {
    x += brokenAt(z)[0];
  }
  return k === WALLS - 1 ? x : Math.min(x, face(z, k + 1) - LEAST);
};
/** The top of wall `k` at z: the height of the ledge over it. */
export const topOf = (z: number, k: number): number => {
  const [b, t] = blockAt(z);
  const w = b.walls[k];
  if (w) {
    const flat = k === WALLS - 1 || b.climb !== undefined;
    const top = w[2] + (w[3] - w[2]) * t + (flat ? 0 : UNEVEN * (facetAt(z, k, 189) - 0.5));
    const down = k === WALLS - 1 ? brokenAt(z)[1] : 0;
    return down ? Math.max(top - down, BROKEN.least) : top;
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
