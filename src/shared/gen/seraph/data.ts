// A generated Seraphfall's tuned numbers (index.ts): the gaps a lane is laid with, measured with
// the real physics from rest and at a run (routes.test.ts flies every one), the stones between
// them, the floors on the centre line and the palettes. Red's half, metres, y up. No DOM, no Node API.
import type { Range } from '../random';

type Vec3 = [number, number, number];

/**
 * The gaps between two stones of a lane, by kind: how long (along z), how far up the far stone
 * may be, and the leg's air moves (routes/legs.ts Leap). A plain sprint jump with the hands out
 * crosses 8.5 m flat, so a gated gap starts past it; each top end keeps a metre or more of what
 * the move was measured to cross (2026-12-17).
 * - `step`: a sprint jump, every lane's ordinary gap (its rise is the lane's, LANES);
 * - `double`: a jump and a second jump 30 steps into it (crosses 13 m flat, 12.5 m a metre up);
 * - `dash`: a jump and a dash 20 steps into it (crosses 11.5 m flat, 10.5 m a metre up);
 * - `run`: the Pinion's, a feather on edge along the gap 0.5 m off the line run: a wall-run, a
 *   dash off its end and a second jump (crosses 20 m; a dash and a second jump without the
 *   wall, 14 m);
 * - `sword`: the Sword's, onto the guard 2 m up: a jump and a dash (a sprint jump reaches 6.5 m).
 */
export const GAPS = {
  step: { long: [3, 5], rise: [0, 0], air: {} },
  double: { long: [9.5, 11], rise: [-1, 1], air: { double: 30 } },
  dash: { long: [9, 10], rise: [-1, 0.5], air: { dash: 20 } },
  run: { long: [15.5, 18], rise: [-1, 1], air: { run: true, dash: 1, double: 12 } },
  sword: { long: [7.5, 8.5], rise: [2, 2], air: { dash: 26 } },
} as const satisfies Record<string, { long: Range; rise: Range; air: object }>;
export type GapKind = keyof typeof GAPS;

/** The feather on edge of a `run` gap: how far its face stands off the line run, how thick, how far under the take-off and over it. */
export const RUN_WALL = { off: 0.5, thick: 1.5, under: 2, over: 5 };

/**
 * A stone between two gaps, along z: at least `least` long, `runUp` before a gated gap (a run-up
 * from rest of 3.5 m crosses each of them), at most `most`. Where a leg lands into it and takes
 * off from it, metres from its edges; how far back from the take-off a gated gap's run starts.
 */
export const STONE = { least: 5, runUp: 7, most: 12, land: 1.5, edge: 0.3, back: 4.5 };

/**
 * The three lanes, red's: their x slots across the perch (a lane each, in an order drawn), how
 * far a stone wanders across from its lane, how wide a stone is (half), how far its plain gaps
 * rise, how many plain gaps it has, and its gated gaps: one of `gated` drawn, the last one when
 * `last`. The high lane climbs to the back over feathers, the middle one comes down to the
 * sternum over two feathers and bones, the low one runs down a stair to the chains.
 */
export const SLOTS: Range[] = [
  [27, 30],
  [39.5, 42.5],
  [52, 56],
];
export const WANDER: Range = [-1, 1];
export const LANES = {
  high: {
    half: [2.75, 3.25],
    rise: [-0.5, 1.5],
    plain: [3, 6],
    gated: ['run', 'double'],
    last: true,
  },
  mid: { half: [2.75, 3.5], rise: [-2, 1], plain: [3, 6], gated: ['double', 'dash'], last: false },
  low: { half: [3, 4], rise: [-0.5, 0.5], plain: [1, 3], gated: ['sword'], last: true },
} as const satisfies Record<
  string,
  { half: Range; rise: Range; plain: Range; gated: readonly GapKind[]; last: boolean }
>;
export type LaneKind = keyof typeof LANES;

/** Tries at a lane's gaps and stones before the seed's layout is drawn again, and at the whole layout before the seed fails. */
export const TRIES = 40;
export const LAYOUTS = 8;

/** The middle lane's first stones are feathers (the hand-made Ribs' feather steps), then bones. */
export const MID_FEATHERS = 2;

/**
 * The low lane's stair (shared/seraph/chains.ts STAIR's steps): from the perch's edge down to the
 * chains, a landing on the way; the upper flight's steps (of 53), the landing's length, the anchor's
 * length (its floor at the foot, where Hell's crag stair comes up) and half-width.
 */
export const STAIR = {
  upper: [20, 33] as Range,
  land: [3, 4.5] as Range,
  anchor: [8, 11] as Range,
  half: 5,
};

/**
 * The floors across the centre line, written once: the back (the high lane's, y 22), the sternum
 * (the middle's, y 12), the guard (the low lane's, y -4, over the river of lava). Half-widths
 * across x, half-lengths along z.
 */
export const CENTRE = {
  back: { y: 22, half: [5, 7] as Range, long: [8, 11] as Range },
  sternum: { y: 12, half: [4.5, 6] as Range, long: [4, 7] as Range },
  // The guard narrower than the hand-made one's 8 m: it reads as a sword's cross-guard, a bar.
  guard: { y: -4, half: 2.5, long: 16 },
};

/**
 * The nave (1 seed in 3, the variant): the middle lane comes to a broad floor of rock fallen
 * across the line, with curtains of chain and blocks for cover, and the high lane to a gallery
 * along it, a feather laid 6 m over its floor. How far the floor reaches past the outer lanes, its
 * half-length along z, the gallery's height and half-width; the cover, red's: how many pieces, a
 * curtain's length and height, a block's sizes, how far each keeps from the others and the ways.
 */
export const NAVE = {
  chance: 1 / 3,
  x: [3.5, 5] as Range,
  long: [11, 14] as Range,
  gallery: { y: 18, half: 2.5 },
  cover: {
    count: [5, 8] as Range,
    curtain: { long: [3.5, 5.5] as Range, high: [4.4, 4.9] as Range },
    block: { long: [1.6, 3.2] as Range, high: [0.9, 1.5] as Range, wide: [1.2, 1.8] as Range },
    clear: 2.2,
    tries: 30,
  },
};

/**
 * The palettes a seed is lit in, the hand-made gold first (shared/seraph/level.ts), each with the
 * tints of its bone and stone, its rock and its lava (client/seraph/remains.ts): the sun's
 * direction and colour, the sky's zenith and horizon, the haze. The Gate's gold, the bruise and
 * the Maw are the sky shader's own (client/seraph-sky/glsl.ts).
 */
export const PALETTES: {
  name: string;
  sun: { dir: Vec3; color: Vec3 };
  sky: [Vec3, Vec3];
  fog: [number, number, number, number];
  tint: { bone: Vec3; rock: Vec3; lava: Vec3 };
}[] = [
  {
    name: 'gold',
    sun: { dir: [0.24, 0.94, 0.24], color: [1.25, 1.08, 0.74] },
    sky: [
      [0.82, 0.6, 0.32],
      [0.6, 0.29, 0.12],
    ],
    fog: [0.3, 0.07, 0.05, 0.002],
    tint: { bone: [1, 1, 1], rock: [1, 1, 1], lava: [1, 1, 1] },
  },
  {
    name: 'ash',
    sun: { dir: [-0.3, 0.9, 0.3], color: [1.05, 1.05, 1.05] },
    sky: [
      [0.75, 0.72, 0.7],
      [0.45, 0.42, 0.42],
    ],
    fog: [0.24, 0.22, 0.24, 0.003],
    tint: { bone: [0.78, 0.8, 0.84], rock: [1.6, 1.55, 1.6], lava: [0.9, 0.72, 0.6] },
  },
  {
    name: 'blood',
    sun: { dir: [0.4, 0.8, -0.3], color: [1.35, 0.75, 0.55] },
    sky: [
      [0.95, 0.25, 0.12],
      [0.55, 0.06, 0.04],
    ],
    fog: [0.4, 0.03, 0.02, 0.003],
    tint: { bone: [1.05, 0.76, 0.7], rock: [1.3, 0.62, 0.55], lava: [1.15, 0.55, 0.45] },
  },
  {
    name: 'rose',
    sun: { dir: [-0.2, 0.95, -0.2], color: [1.25, 1, 0.95] },
    sky: [
      [1, 0.6, 0.62],
      [0.75, 0.4, 0.5],
    ],
    fog: [0.32, 0.14, 0.2, 0.002],
    tint: { bone: [1.04, 0.88, 0.95], rock: [1.2, 0.9, 1.25], lava: [1.05, 0.75, 0.95] },
  },
  {
    name: 'frost',
    sun: { dir: [0.5, 0.7, 0.4], color: [0.95, 1.1, 1.25] },
    sky: [
      [0.45, 0.8, 0.9],
      [0.2, 0.45, 0.55],
    ],
    fog: [0.06, 0.16, 0.2, 0.0025],
    tint: { bone: [0.8, 0.93, 1.12], rock: [0.8, 1, 1.4], lava: [0.7, 1.1, 1.7] },
  },
];

/**
 * What is left of the angel in the void beside the lanes, drawn only (client/seraph/remains.ts):
 * `count` bodies a seed, red's, mirrored. Each kind's `at` x on the map's low edge (the high
 * edge's is FRAME.wide - x, where `sides` allows it), its y, and the box it fills around `at` on
 * the low edge (x flipped on the high one), kept `clear` metres off every floor and lane over the
 * void; `z` the span of `at` along red's half. The spine's tail runs to the low edge (spine.ts).
 */
export const BODIES = {
  count: 2,
  z: [116, 164] as Range,
  clear: 3,
  tries: 24,
  kinds: {
    ribs: {
      x: [9, 13] as Range,
      y: -14,
      box: [
        [-9, -2, -8],
        [9, 12, 8],
      ],
      sides: [-1, 1],
    },
    wing: {
      x: [15, 19] as Range,
      y: -12,
      box: [
        [-21, -3, -7],
        [2, 17, 7],
      ],
      sides: [-1, 1],
    },
    spine: {
      x: [16, 16] as Range,
      y: -9,
      box: [
        [-16, -9, -8],
        [2, 3, 8],
      ],
      sides: [-1],
    },
    heart: {
      x: [8, 13] as Range,
      y: -11,
      box: [
        [-6, -6, -7],
        [6, 5, 7],
      ],
      sides: [-1, 1],
    },
  },
} as const;

/**
 * The terraces (terraces.ts; the user, 2026-12-18: more platforms at different heights, the
 * parkour kept): beside a lane's own stone, out from its flank, a shelf of cooled lava a body
 * jumps onto from the stone (`low` over it, under nav HOP 1.6: a jump lifts the feet 1.2 m and the
 * hands catch what is higher), and along it a pillar of the same rock pulled up onto from the shelf
 * (`rise` over the shelf, under GRAB_MAX 2.4 and nav PULL 2.8), the pillar's face along the stone a
 * wall to run. Three heights a stone: its own, the shelf's, the pillar's (3.2 to 3.8 m over it).
 * `chance` a stone, `floor` at least a half (every stone that fits then), `most` at most; how far a terrace stands
 * out across x (`out`, past nav HOP_DEPTH 2.5), its parts' lengths along z, the metres kept off the
 * stone's ends, off every other piece of the half (`clear`, footprints) and off the map's edges.
 * A stone next to a wall-run's gap gets none: its feather stands there.
 */
export const TERRACE = {
  chance: 0.6,
  floor: 3,
  most: 6,
  low: [1.25, 1.5] as Range,
  rise: [2, 2.3] as Range,
  out: [3, 4] as Range,
  /** The pillar's narrower: the shelf shows in front of it, a step of the climb. */
  inset: [0, 0.75] as Range,
  shelf: [3.5, 4.5] as Range,
  pillar: [3, 4] as Range,
  /** The chance a terrace long enough is laid along its stone (else out from it), and where a leap across onto a shelf comes down, metres past the stone's flank. */
  along: 0.6,
  onto: 1.2,
  end: 0.5,
  clear: 1.5,
  /** Metres past another lane's widest stones its way over the void is kept, before `clear`. */
  way: 0.5,
  edge: 3,
  /** Where the climb's leaps go off: metres short of the shelf's flank (on the stone), of the pillar's (on the shelf). */
  off: 1,
  /** Draws a stone gets at its terrace. */
  tries: 3,
};
