// The Dictator's lightning (docs/BOSS.md "STORM"; the user, 2026-12-24: he levitates and sends
// intermittent lightning): the patterns of a cast as bolts to tell, each at a tick of the cast, drawn
// from the match's seed. Pure: room/boss/storm.ts puts them on the floor (Strike) and lets them fall.
import { hash } from '../maths/hash';
import {
  BOLTS,
  BOLTS_GAP,
  DISC_AT,
  DISC_N,
  LEAD,
  MID,
  OUTER_AT,
  OUTER_N,
  RAKE_GAP,
  RAKE_ROWS,
  RAKE_SLOTS,
  RAKE_STEP,
  RAKE_W,
  RING_AT,
  RING_N,
  WARN,
} from './acts';

/** A bolt to come: told `at` ticks into the cast, on the floor under (x, z), or at red `id` then, `lead` ticks ahead of his run. */
export interface Bolt {
  at: number;
  x: number;
  z: number;
  id?: number;
  lead?: number;
}

/** What he keeps of his casts: how many, the pattern before, the bolts not yet told, the ticks into this one. */
export interface Spell {
  casts: number;
  last: number;
  bolts: Bolt[];
  t: number;
}

export const spell = (): Spell => ({ casts: 0, last: -1, bolts: [], t: 0 });

/** The patterns. */
export const PATTERN = { HUNT: 0, RING: 1, RAKE: 2 } as const;
const PATTERNS = Object.keys(PATTERN).length;

/** The pattern of the draw `n` of the match `seed`, never `last` again. */
export const patternOf = (seed: number, n: number, last: number): number => {
  if (last < 0) {
    return Math.floor(hash(seed, n, 31) * PATTERNS);
  }
  return (last + 1 + Math.floor(hash(seed, n, 31) * (PATTERNS - 1))) % PATTERNS;
};

type Point = readonly [x: number, z: number];

/** `n` bolts round (x, z) at `r`, told at the tick `at`, the first turned by `a0`. */
const circle = ([x, z]: Point, r: number, n: number, at: number, a0 = 0): Bolt[] =>
  Array.from({ length: n }, (_, k) => {
    const a = a0 + (2 * Math.PI * k) / n;
    return { at, x: x + r * Math.cos(a), z: z + r * Math.sin(a) };
  });

/** BOLTS at the mark, BOLTS_GAP apart, by turns at his feet and ahead of his run; so two at each other red. */
const hunting = (mark: number, others: readonly number[]): Bolt[] => [
  ...Array.from({ length: BOLTS }, (_, k) => ({
    at: k * BOLTS_GAP,
    x: 0,
    z: 0,
    id: mark,
    lead: k % 2 ? LEAD : 0,
  })),
  ...others.flatMap((id, k) =>
    [0, LEAD].map((lead, n) => ({
      at: (2 * k + 1 + 3 * n) * BOLTS_GAP,
      x: 0,
      z: 0,
      id,
      lead,
    })),
  ),
];

/** The ring round `mid`, then as it falls the disc inside it and the ring outside, in the order of the draw `r`. */
const ringing = (mid: Point, r: number): Bolt[] => {
  const [disc, outer] = r < 0.5 ? [WARN, 2 * WARN] : [2 * WARN, WARN];
  return [
    ...circle(mid, RING_AT, RING_N, 0),
    { at: disc, x: mid[0], z: mid[1] },
    ...circle(mid, DISC_AT, DISC_N, disc),
    ...circle(mid, OUTER_AT, OUTER_N, outer),
  ];
};

/** Rows across the hall one after the other over `mid`, from the north or the south, two slots of each open. */
const raking = ([x, z]: Point, r: number, r2: number): Bolt[] => {
  const way = r < 0.5 ? 1 : -1;
  const open = Math.floor(r2 * (RAKE_SLOTS - 1));
  return Array.from({ length: RAKE_ROWS }, (_, row) =>
    Array.from({ length: RAKE_SLOTS }, (__, k) => ({
      at: row * RAKE_GAP,
      x: x + (k - (RAKE_SLOTS - 1) / 2) * RAKE_W,
      z: z + way * (row - (RAKE_ROWS - 1) / 2) * RAKE_STEP,
      slot: k,
    })),
  )
    .flat()
    .filter(b => b.slot !== open && b.slot !== open + 1)
    .map(({ at, x: bx, z: bz }) => ({ at, x: bx, z: bz }));
};

/** The bolts of `pattern` on the draw `n`, `mid` where it is centred. */
export const boltsOf = (
  pattern: number,
  seed: number,
  n: number,
  mid: Point,
  mark: number,
  others: readonly number[],
): Bolt[] =>
  pattern === PATTERN.HUNT
    ? hunting(mark, others)
    : pattern === PATTERN.RING
      ? ringing(mid, hash(seed, n, 32))
      : raking(mid, hash(seed, n, 33), hash(seed, n, 34));

/** The ticks a cast of `bolts` lasts: the last has fallen. */
export const lengthOf = (bolts: readonly Bolt[]): number =>
  Math.max(0, ...bolts.map(b => b.at)) + WARN;

/** Where a pattern is centred: the mark's spot, within MID of the arena's middle. */
export const centreOf = (arena: Point, foe: Point | undefined): Point => {
  if (!foe) {
    return arena;
  }
  const [dx, dz] = [foe[0] - arena[0], foe[1] - arena[1]];
  const k = Math.min(1, MID / (Math.hypot(dx, dz) || 1));
  return [arena[0] + dx * k, arena[1] + dz * k];
};

/**
 * The next cast: `n` patterns one after the other, at the red `mark` (none up: the
 * others' list is empty too, and the hunting bolts give way to the ring). `s` keeps the draw.
 */
export const cast = (
  s: Spell,
  seed: number,
  n: number,
  mid: Point,
  mark: number,
  others: readonly number[],
): number => {
  [s.bolts, s.t] = [[], 0];
  let end = 0;
  for (let k = 0; k < n; k++) {
    const drawn = patternOf(seed, s.casts, s.last);
    const pattern = mark < 0 && drawn === PATTERN.HUNT ? PATTERN.RING : drawn;
    const bolts = boltsOf(pattern, seed, s.casts, mid, mark, others);
    const from = end;
    s.bolts.push(...bolts.map(b => ({ ...b, at: b.at + from })));
    end += lengthOf(bolts);
    [s.last, s.casts] = [pattern, s.casts + 1];
  }
  return end;
};
