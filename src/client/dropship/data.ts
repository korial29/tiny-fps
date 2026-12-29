// The dropship's look in numbers: the heavy armoured transport the user approved on a blockout (2026-12-29, ticket
// #1221; ~/dev/tiny-fps-refs/evac-ships/blockout.py terran()). What the game relies on (the pods' axes, the ramp, the
// hull's length) is in shared/tactics/dropship/data.ts. Metres; x right, y up, the nose toward -z.
import type { Temper } from './legs';

/** Its coats: the armour in two greys over a darker hull, the frames and arms, what is black, bare steel, primer. */
export const PLATE = [0.5, 0.515, 0.525];
export const PALE = [0.63, 0.64, 0.635];
export const FRAME = [0.385, 0.4, 0.415];
export const HIDE = [0.27, 0.282, 0.293];
export const IRON = [0.1, 0.102, 0.108];
export const DARK = [0.035, 0.036, 0.041];
export const BRIGHT = [0.56, 0.555, 0.54];
export const PRIMER = [0.2, 0.165, 0.135];
/** Steel the exhaust has burnt. */
export const BURNT = [0.24, 0.165, 0.115];
/** The signs' yellow. */
export const SIGN = [0.72, 0.47, 0.05];
export const AMBER = [1.7, 0.72, 0.1];
export const LAMP = [1.6, 1.5, 1.25];
export const TAIL = [1.7, 0.16, 0.08];

/** Its belly, seen from under as it lands: plates from z to z, and the keel's box between the tucked legs. */
export const BELLY = {
  y: 1,
  plates: {
    x: 1.14,
    t: 0.05,
    z: [
      [4.1, 2.55],
      [2.43, 0.62],
      [0.5, -0.75],
      [-0.87, -2.4],
    ],
  },
  keel: { x: 0.3, t: 0.13, z: [3.7, -2.2] },
} as const;

/** Its wear: how bright its edges are rubbed, how dark a foot is, how far two plates' tones are apart; its chips and its dirt. */
export const WORN: {
  edge: number;
  foot: number;
  tone: number;
  chips: number;
  chip: [number, number];
  runs: number;
  run: [number, number];
  dirt: number;
} = {
  edge: 1.28,
  foot: 0.8,
  tone: 0.09,
  chips: 5,
  chip: [0.022, 0.085],
  runs: 3,
  run: [0.012, 0.045],
  dirt: 0.68,
};

/** What a plate is of: its coat's name. */
export type Coat = 'plate' | 'pale' | 'paint' | 'glass';
/**
 * The hull's armour: on which stretch of the hull (between two of its stations) and which of its faces (0 the belly's
 * edge, up to 4 the roof), from where to where along it and up it, how thick, its coat; `cut` in how many it is
 * parted when seen close.
 */
export interface PlateAt {
  k: number;
  i: number;
  u: readonly [number, number];
  w: readonly [number, number];
  t: number;
  coat: Coat;
  cut?: number;
}
const row = (us: readonly (readonly [number, number])[], p: Omit<PlateAt, 'u'>): PlateAt[] =>
  us.map(u => ({ ...p, u }));
export const PLATES: readonly PlateAt[] = [
  // The long body: its shoulders, its roof's edges, its flanks before and behind the sponsons.
  ...row(
    [
      [0.015, 0.235],
      [0.265, 0.495],
      [0.525, 0.755],
      [0.785, 0.985],
    ],
    { k: 0, i: 2, w: [0.08, 0.94], t: 0.09, coat: 'plate' },
  ),
  ...row(
    [
      [0.015, 0.235],
      [0.265, 0.495],
      [0.525, 0.755],
      [0.785, 0.985],
    ],
    { k: 0, i: 3, w: [0.1, 0.95], t: 0.06, coat: 'pale' },
  ),
  ...row([[0.02, 0.27]], { k: 0, i: 1, w: [0.06, 0.95], t: 0.1, coat: 'plate', cut: 2 }),
  // Round the canopy: the brow, its cheeks.
  { k: 1, i: 4, u: [0.05, 0.98], w: [-0.05, 1.05], t: 0.14, coat: 'pale' },
  { k: 1, i: 3, u: [0.05, 0.95], w: [0.08, 0.92], t: 0.07, coat: 'plate' },
  { k: 1, i: 2, u: [0.05, 0.95], w: [0.05, 0.95], t: 0.09, coat: 'plate' },
  { k: 1, i: 1, u: [0.05, 0.95], w: [0.05, 0.95], t: 0.08, coat: 'plate' },
  // The nose.
  { k: 3, i: 4, u: [0.06, 0.95], w: [0.04, 0.96], t: 0.08, coat: 'pale' },
  { k: 3, i: 3, u: [0.06, 0.95], w: [0.08, 0.92], t: 0.06, coat: 'plate' },
  { k: 3, i: 2, u: [0.05, 0.95], w: [0.1, 0.95], t: 0.08, coat: 'plate' },
  { k: 3, i: 1, u: [0.03, 0.95], w: [0.05, 0.95], t: 0.1, coat: 'paint' },
  { k: 2, i: 1, u: [0.1, 0.97], w: [0.05, 0.95], t: 0.1, coat: 'plate', cut: 2 },
  // Its glass: two panes ahead, one a side over the shoulder, one lower.
  { k: 2, i: 4, u: [0.1, 0.92], w: [0.05, 0.47], t: 0.05, coat: 'glass' },
  { k: 2, i: 4, u: [0.1, 0.92], w: [0.53, 0.95], t: 0.05, coat: 'glass' },
  { k: 2, i: 3, u: [0.12, 0.9], w: [0.12, 0.9], t: 0.05, coat: 'glass' },
  { k: 2, i: 2, u: [0.12, 0.8], w: [0.3, 0.9], t: 0.05, coat: 'glass' },
];
export const RIVETS = 0.4;

/** The chin: its housing's middle and half-sizes, its eye's ball, its guns (x, y, from z to z, radius). */
export const CHIN = {
  at: [0, 1.0, -5.3],
  half: [0.375, 0.175, 0.5],
  eye: [0, 0.94, -5.78],
  r: 0.2,
  gun: { x: 0.27, y: 0.98, z: [-5.55, -6.54], r: 0.055 },
} as const;

/** The power plant on its back, outlines (z, y): its hump, the team's strip on it, an intake a side, an exhaust a side. */
export const BACK = {
  hump: [
    [3.9, 3.35],
    [3.4, 3.8],
    [-1.3, 3.8],
    [-1.9, 3.35],
  ],
  w: 0.62,
  strip: [
    [1.85, 3.78],
    [1.65, 3.92],
    [-0.35, 3.92],
    [-0.7, 3.78],
  ],
  stripW: 0.36,
  intake: [
    [1.2, 3.3],
    [1.2, 3.6],
    [-0.6, 3.78],
    [-1.5, 3.72],
    [-1.5, 3.3],
  ],
  intakeX: [0.66, 1.12],
  exhaust: { x: 0.87, y: 3.54, z: [1.9, 3.3], r: [0.2, 0.235] },
  /** The star, where the evacuation ship has it. */
  star: { z: 2.62, r: 0.5 },
} as const;

/** The tail's fins, a side: [x at its root and its tip], half as thick, outline (z, y) root to tip; the tip's paint from there up. */
export const FIN = {
  x: [1.14, 1.42],
  half: [0.085, 0.045],
  root: [2.95, 4.5],
  y: [3.12, 3.55, 4.34],
  mid: [3.2, 4.62],
  tip: [4.38, 5.12],
  paint: 0.68,
} as const;

/** The sponsons on its flanks, between the legs: outline (z, y), from x to x; their doors' middles (z), half as wide and high; the team's strip, half as long. */
export const SPONSON = {
  at: [
    [1.2, 1.2],
    [1.02, 2.35],
    [-1.02, 2.35],
    [-1.2, 1.2],
  ],
  x: [1.6, 1.96],
  doors: [0.51, -0.51],
  door: [0.42, 0.42],
  y: 1.7,
  strip: 0.94,
} as const;

/**
 * An arm: its root on the hull (z of the front one's and the rear one's, half as long at its foot and its head, y of
 * both) and its tip on the yoke (half as wide, y down and up from the yoke's). The yoke holds the duct at a hair's
 * breadth from all it sweeps as it tilts: its middle radius, how wide and high, from its pivot to past the arm (degrees).
 */
export const ARM = {
  z: [-1.75, 2.0],
  root: { x: [1.45, 1.38], half: [0.65, 0.55], y: [2.2, 3.1] },
  tip: { r: 1.42, half: 0.38, y: [-0.24, 0.24] },
  yoke: { r: 1.435, w: 0.2, h: 0.32, from: 182, to: 38 },
  pivot: { r: 0.25, x: [1.53, 1.215] },
} as const;

/** The duct, about the pod's axis: [radius, height] from its foot out and over; the team's rim; its armour. */
export const DUCT = {
  wall: [
    [0.86, -0.46],
    [1.14, -0.4],
    [1.14, 0.12],
  ],
  rim: [
    [1.12, 0.12],
    [1.19, 0.14],
    [1.19, 0.3],
    [1.08, 0.42],
    [0.86, 0.42],
  ],
  plates: { n: 8, half: 0.25, h: [-0.35, 0.05], r: [1.1, 1.21] },
  hub: { r: 0.24, h: [-0.42, 0.02] },
  vanes: { n: 3, w: 0.045, h: [-0.4, -0.22] },
} as const;
/** The engine slung under it, about the pod's middle on the ship's axes: half as wide, y, z; its nozzle. */
export const ENGINE = {
  x: 0.3,
  y: [-0.9, -0.42],
  z: [-0.78, 0.76],
  nozzle: { y: -0.68, z: [0.72, 0.97], r: [0.17, 0.21] },
} as const;

/** The stern's portal: the posts (x, z they stand out to), its corners cut from this height and half-width. */
export const PORTAL = {
  post: [1.27, 1.5],
  proud: 4.76,
  y: [0.92, 2.62],
  cut: [0.95, 2.55],
  /** What the ramp shuts on stands no farther than its hinge. */
  seat: 4.592,
  /** The hood over it, (z, y): clear of the ramp's swing. */
  hood: [
    [3.75, 3.34],
    [4.5, 3.34],
    [4.58, 3.54],
    [4.94, 3.54],
    [4.94, 3.68],
    [4.4, 3.76],
    [3.95, 3.62],
  ],
  hoodW: 0.92,
  ram: { x: 1.61, z: 4.68, y: [1.0, 2.02, 2.72], r: [0.085, 0.048] },
  beacon: [1.62, 2.94, 4.62],
} as const;

/** Its position lights in the team's colour, on the right: the fin's trailing edge, the end of each yoke; from afar the fin's alone. */
export const LIGHTS = [
  [1.38, 4.05, 5.0],
  [4.21, 3.0, -2.99],
  [4.21, 3.0, 3.15],
] as const;

/** What dirties it: the belly under these heights, down to `k`; the soot behind each exhaust, half as wide, over `y`. */
export const GRIME = {
  belly: { y: [0.9, 1.9], k: 0.8 },
  soot: { w: 0.3, k: 0.55, y: 3.05 },
} as const;

/**
 * Its four landing legs, big ones from its flanks that unfold as it comes in (the user, 2026-12-29: no skids; the
 * blockout's legs('terran')): the joints of a right one stood, (x, y), hip, knee and ankle; z of the hips, before and
 * behind. The angles its thigh and its shin turn to when tucked: the thigh down the flank, the shin in under the belly.
 */
export const JOINTS = {
  hip: [1.95, 1.78],
  knee: [2.62, 1.62],
  ankle: [2.75, 0.3],
  z: 1.95,
} as const;
export const TUCK = { thigh: -Math.PI / 2, shin: (-152 * Math.PI) / 180 } as const;
/** A foot this near the ground reaches for its own place on it; a leg with weight on it, or just off it, pushes so much further down than it hangs. Metres. */
export const GROUND = { near: 0.35, push: 0.2 } as const;
/**
 * The Terrans' legs, steady and by the book: the rear pair first, since it comes in nose up, each side a little after
 * the other; they fold one by one from the rear (the user, 2026-12-29: big legs that unfold as it lands, nothing stiff).
 */
export const TEMPER: Temper = {
  out: {
    from: [0.3, 0.07, 0.37, 0.14],
    long: [0.51, 0.54, 0.52, 0.56],
    lag: [0.09, 0.11],
    hitch: 0.15,
  },
  fold: {
    from: [0.38, 0.13, 0.28, 0],
    long: [0.44, 0.42, 0.45, 0.42],
    lag: [0.07, 0.1],
    hitch: 0.1,
  },
  over: [7, 7.5],
  trail: 0.16,
  hang: [0.03, 0.05, 0.02, 0.065],
};
/** A leg's shapes: its two thigh bars (z apart, thick), its pins, its shin [high at the knee and the foot, wide], its rod, its pad [half x, half z] and its sole's depth under the ankle. */
export const LEG = {
  bar: { z: 0.36, w: 0.1, h: [0.21, 0.17] },
  pin: { r: 0.25, half: 0.46, core: 0.13 },
  shin: { h: [0.21, 0.23], w: [0.24, 0.27], to: -0.9 },
  rod: { r: 0.15, to: -1.2 },
  pad: { sole: [0.48, 0.62], top: [0.3, 0.42], h: 0.24 },
  /** What holds it on the hull, open where the thigh's bars turn. */
  housing: { x: [1.56, 1.72, 2.13], y: [1.25, 1.43, 2.25], half: 0.575, core: 0.23, cheek: 0.49 },
} as const;
