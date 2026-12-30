// The living fauna's numbers (the user, 2026-12-30: life in the scenery, Details' Medium and High): how the
// animals look, move and take fright, and where each map has them. Decoration only: no host, no hit, no sound.
import type { Vec3 } from '../mesh';

/** A rectangle of the plan, x0, z0, x1, z1. */
export type Zone = readonly [number, number, number, number];

/** Where a map's animals live. */
export interface Habitat {
  /** The gulls' groups in the air: the middle each circles (x, z), its height over the sea and its radius, metres. */
  flocks: readonly {
    at: readonly [number, number];
    high: number;
    wide: number;
    /** How much longer than wide it is, along z, and how much of the gulls' own differences in height it has. */
    long: number;
    spread: number;
    /** Its share of the gulls in the air. */
    share: number;
  }[];
  /** Where a gull may stand, each with how many places to find in it. */
  perches: readonly { zone: Zone; n: number }[];
  /** Where the crabs live, each with its share of them. */
  crabs: readonly { zone: Zone; share: number }[];
  /** Where the butterflies fly, each with its share. */
  flutter: readonly { zone: Zone; share: number }[];
}

const Z = 250;
/** Both halves of a map mirrored about z = Z / 2. */
const both = <T extends { zone: Zone }>(list: readonly T[]): T[] =>
  list.flatMap(e => {
    const [x0, z0, x1, z1] = e.zone;
    return [e, { ...e, zone: [x0, Z - z1, x1, Z - z0] as const }];
  });

/** Landfall as made by hand, the pilot map (the user, 2026-12-30). */
export const LANDFALL: Habitat = {
  flocks: [
    // Along each half's shore line, low, by who stands on the beach (the user's feedback, 2026-12-30: specks).
    { at: [27, 195], high: 9, wide: 14, long: 1.4, spread: 0.45, share: 5 },
    { at: [27, 55], high: 9, wide: 14, long: 1.4, spread: 0.45, share: 5 },
    // High over the wreck, and out at sea.
    { at: [34, 122], high: 27, wide: 28, long: 1, spread: 1, share: 2 },
    { at: [-14, 130], high: 21, wide: 30, long: 1.3, spread: 1, share: 2 },
  ],
  perches: [
    // The wet sand, in loose parties, then the wreck's back over the tail and the middle, and the islets.
    ...both([
      { zone: [32, 176, 38, 184], n: 4 },
      { zone: [33, 205, 40, 214], n: 3 },
      { zone: [-18, 138, -12, 142], n: 1 },
    ] as const),
    { zone: [10, 124, 34, 126], n: 3 },
    { zone: [48, 124, 72, 126], n: 3 },
  ],
  crabs: both([
    { zone: [30.6, 142, 35, 160], share: 2 },
    { zone: [30.6, 168, 35, 200], share: 3 },
    { zone: [32, 230, 44, 243], share: 3 },
    { zone: [52, 236, 63, 247], share: 2 },
  ] as const),
  flutter: both([
    { zone: [90, 185.4, 121, 189.6], share: 4 },
    { zone: [117.4, 161, 121.6, 186], share: 3 },
    { zone: [123, 160.4, 149, 164.6], share: 2 },
  ] as const),
};

/** Metres of the eye past which each kind is not drawn: under two pixels by then. */
export const SEEN = { gull: 260, crab: 45, butterfly: 40 } as const;
/** Metres of the eye within which they cast a shadow in the sun's near window, and a crab its own shade (glsl.ts). */
export const CASTS = 24;
/** Metres past which pixel art draws no ink round each kind: a line a pixel wide on a gull five across left a black bird. */
export const INKED = { gull: 3, crab: 1.6, butterfly: 1 } as const;

/** The gulls' flight, SI units: a herring gull's figures, 1.35 m from tip to tip. */
export const GULL = {
  speed: 9.2,
  /** The steepest bank (radians) and how fast it is taken (1/s). */
  bank: 0.62,
  roll: 1.5,
  /** Sinking in a glide and climbing while it beats its wings, m/s; metres under its height at which it beats again. */
  sink: 0.42,
  climb: 1.15,
  slack: 1.1,
  /** Wing beats a second, and a beat's reach at the shoulder (radians). */
  beat: 2.7,
  reach: 0.62,
  /** Seconds in the air at least after it took off, and at most, before it looks for a place to stand. */
  aloft: [22, 60],
  /** Seconds it stands undisturbed. */
  stands: [45, 160],
  /** Metres at which the own player makes it leave, and those a perch must be from him to be picked. */
  shy: 9,
  away: 24,
  /** Metres within which one that leaves takes the others along. */
  startles: 7,
  /** Its feet under its middle when it stands. */
  foot: 0.175,
} as const;

export const CRAB = {
  /** m/s in a dash of its own, and running away. */
  walk: 0.75,
  run: 2.1,
  /** Metres at which the own player makes it run, and at which it stops. */
  shy: 3.6,
  safe: 6.5,
  /** Metres it goes from its home of its own will. */
  home: 2.6,
  /** Seconds still between two dashes, and a dash's length in metres. */
  rest: [1.2, 9],
  dash: [0.12, 1],
  /** Metres a foot stays put in a step: the shader's gait and the phase a metre go by it. */
  stride: 0.075,
  /** Metres its shell's rim rides over the sand. */
  ride: 0.05,
  /** How dark its shade is under the shell and at a foot, 0 to 1. */
  shade: [0.62, 0.55],
  /** Metres of clear room it keeps round it. */
  room: 0.2,
} as const;

export const BUTTERFLY = {
  speed: 1.25,
  /** Metres over the ground, and from its home. */
  high: [0.7, 2.1],
  home: 3.2,
  beat: 9,
  /** Metres at which the own player makes it dart away. */
  shy: 1.5,
  room: 0.18,
} as const;

/** The wings' colours: a morpho's blue, a brimstone's yellow, an orange tip's, a white's. */
export const WINGS: readonly Vec3[] = [
  [0.22, 0.55, 1],
  [0.95, 0.8, 0.16],
  [1, 0.5, 0.1],
  [0.85, 0.85, 0.78],
];
