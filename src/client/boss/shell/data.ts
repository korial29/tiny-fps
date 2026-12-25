// The look of the Dictator's shell of stones and of his balls of energy (docs/BOSS.md "SHELL"; the
// user, 2026-12-25: "a stone construction that assembles round him and protects him, a shell with
// stones turning round him"; "balls of energy, not rockets"; "you see light gathering"). Drawn only:
// where a stone or a ball is, and when, comes from shared/boss/. Metres, ticks unless said, linear
// RGB, over 1 to glow.
import { SHADE } from '../../hunter/data/paint';

/** The brightness a painted vertex (Draw.c, the shader's mode 6) is given for a share `k` of its piece's colour, on each channel. */
export const shadeOf = (k: number): number => k / (3 * SHADE);

/**
 * A row's stones (shared/boss/stones.ts ROWS has how many, how high and how far): their width along
 * the row, height and thickness, and their lean, radians, the top inward. A seam of 10 to 13 cm is
 * left between two: the light and his figure show through it.
 */
export const SIZES: readonly { w: number; h: number; d: number; lean: number }[] = [
  { w: 1.1, h: 0.76, d: 0.44, lean: -0.26 },
  { w: 1.08, h: 0.76, d: 0.48, lean: 0 },
  { w: 1.3, h: 0.8, d: 0.44, lean: 0.46 },
  { w: 1.46, h: 0.92, d: 0.36, lean: 1.12 },
];

/**
 * A stone's cut (stone.ts): its corners chipped by `chip` (least, most), its edges' middles worn in by
 * up to `worn`, its front edge cut back `bevel`; a frame carved round its face from `frame` of its
 * size to `inner`, `groove` deep, its boss hewn uneven by `rough`; the texture `k` a metre, as the
 * great stair's (palace/data.ts MASONRY). `lit` of its thickness, from behind, takes the light.
 */
export const CUT = {
  chip: [0.05, 0.19],
  worn: 0.05,
  bevel: 0.05,
  frame: 0.74,
  inner: 0.64,
  groove: 0.055,
  rough: 0.035,
  k: 0.5,
  lit: 0.45,
  /** How dark the stone is against the stair's, which the ground's shader darkens on its own. */
  dark: 0.52,
} as const;

/** The runes carved in the bosses, as strokes [x0, y0, x1, y1] in a box of `size` metres, `wide` across; row by row the share of its stones that have one. */
export const RUNES = {
  size: 0.3,
  wide: 0.032,
  has: [0.3, 1, 0.35, 0],
  // His sun, a bolt, two chevrons, a split diamond, a barbed fork: no letter among them.
  strokes: [
    [
      [0, 0.45, 0, 1],
      [0, -0.45, 0, -1],
      [0.45, 0, 1, 0],
      [-0.45, 0, -1, 0],
      [0.32, 0.32, 0.72, 0.72],
      [-0.32, 0.32, -0.72, 0.72],
      [0.32, -0.32, 0.72, -0.72],
      [-0.32, -0.32, -0.72, -0.72],
    ],
    [
      [0.45, 1, -0.4, 0.1],
      [-0.4, 0.1, 0.4, -0.1],
      [0.4, -0.1, -0.45, -1],
    ],
    [
      [-0.8, -0.1, 0, 0.7],
      [0, 0.7, 0.8, -0.1],
      [-0.8, -0.8, 0, 0],
      [0, 0, 0.8, -0.8],
    ],
    [
      [-0.8, 0, -0.1, 0.9],
      [-0.1, -0.9, -0.8, 0],
      [0.1, 0.9, 0.8, 0],
      [0.8, 0, 0.1, -0.9],
      [0, 0.35, 0, -0.35],
    ],
    [
      [-0.8, 0.9, -0.5, 0],
      [-0.5, 0, 0, -0.5],
      [0, -0.5, 0.5, 0],
      [0.5, 0, 0.8, 0.9],
      [0, 0.8, 0, 0.1],
      [0, -0.5, 0, -1],
    ],
  ],
} as const;

/** The loose rocks that orbit outside the stones (decor): groups, each `n` of `size` between two radii and two heights over his feet, turning `rate` rad/s. */
export const ROCKS = [
  { n: 11, r: [1.95, 2.35], y: [-0.1, 0.7], size: [0.05, 0.14], rate: -0.55 },
  { n: 10, r: [2.1, 2.5], y: [0.9, 1.9], size: [0.04, 0.12], rate: 0.42 },
  { n: 9, r: [1.6, 2.1], y: [2.1, 2.9], size: [0.05, 0.15], rate: -0.36 },
] as const;

/**
 * The assembly, in ticks from the start of his RISE: the stones leave the floor in three beats
 * `beat` apart from `first`, each up to `spread` late, `tear` to come out; the first locks at `locks[0]`,
 * the last with the shock wave (RISE - RISE_SHOCK); each closes in over the last `snap` from `out`
 * metres off its place, `over` metres too far, and its light flares for `flare`. They lie at `spots` metres round him.
 */
export const RAISE = {
  first: 4,
  beat: 8,
  spread: 5,
  tear: 16,
  lock: 58,
  snap: 15,
  out: 1.15,
  over: 0.05,
  flare: 14,
  /** The share of its light a stone has on the way: it lights as it locks. */
  dim: 0.3,
  spots: [2.7, 4.7],
  sunk: 0.75,
} as const;

/** The holes left in the floor: their radii, and the slabs broken up round each. */
export const SCARS = { r: [0.3, 0.55], points: 9, slabs: 4, deep: [0.07, 0.055, 0.055] } as const;

/** The splinters: how many shapes; per stone broken, and at the empty bar; their flight (m/s, m/s²), and their life in seconds, shrinking over the last `gone`. */
export const SHARDS = {
  shapes: 6,
  n: 9,
  last: 6,
  size: [0.12, 0.33],
  out: [2, 5],
  blast: [6, 12],
  up: [0.5, 4],
  fall: 13,
  spin: 9,
  life: 1.7,
  gone: 0.6,
  /** Seconds the stone glows, cracked through, before it is in pieces. */
  hot: 0.09,
  /** And its splinters' broken faces cool: soon, or each reads as a ball. */
  cool: 0.3,
  /** To the stone's own tone. */
  cold: [0.2, 0.15, 0.11],
} as const;

/** The star of light where a stone breaks: seconds, metres, points; its sparks. */
export const STAR = {
  life: 0.28,
  r: 1.35,
  points: 9,
  mid: [2.8, 3, 3],
  tip: [0.15, 1.3, 1.7],
  /** Its light in the classic mode, as the balls'. */
  soft: 0.45,
  sparks: 9,
  fly: 0.5,
  far: 2.6,
  wide: 0.035,
} as const;

/** The light between the stones, by what he does: attacking, gathering (from, to), the warning, the shove. */
export const LIGHT = {
  idle: [0.05, 0.5, 0.66],
  from: [0.08, 0.7, 0.85],
  full: [1.5, 2.6, 2.8],
  warn: [2.3, 0.24, 0.02],
  shove: [1.8, 2.4, 2.6],
  flare: [2, 2.8, 3],
} as const;

/** How far the stones open in GATHER, close in ORBS and jump in a shove, metres. */
export const OPEN = { gather: 0.17, shove: 0.24, draw: 0.07 } as const;

/**
 * The light behind him, seen through the seams: its height over his feet, its radius attacking and
 * full, how far behind, its sides. As it gathers, `rays` of it come out past the stones, to `reach`
 * metres at the most, `wide` radians at their foot, turning `spin` rad/s: slow, as his sun.
 */
export const HEART = {
  ...{ y: 1.1, r: [0.42, 1.12], back: 0.45, sides: 14 },
  ...{ rays: 14, reach: [2.7, 3.7], wide: 0.1, spin: 0.22 },
} as const;

/**
 * A ball: its bright core out to `core` of its radius, its colour to the true radius (ORB_R), then a dark
 * rim to `rim` of it, so that it stands out on the pale floor; `n` sides near, `few` past `far`
 * metres. Its edge wobbles by `wave`. Its trail goes back to where it was `trail` ticks ago; the pool
 * under it is `pool` of its radius. Cyan, across from the red of the sky and the carpet, not the
 * storm's violet nor the braziers' orange. The low wave is yellow-green: another move, a jump.
 */
export const BALL = {
  core: 0.42,
  rim: 1.2,
  n: 10,
  few: 6,
  far: 17,
  /** The sides of one within `at` metres, whose corners would show. */
  round: 20,
  at: 6,
  wave: 0.05,
  trail: 6,
  /** Its light in the classic mode, whose bloom adds to it: whole, a near ball was a white blot. */
  soft: 0.5,
  pool: 1,
  lift: 0.035,
  /** Ticks a ball stopped by a wall, or taken back, takes to burst. */
  pop: 9,
} as const;
export const [CYAN, LIME] = [
  {
    core: [2.8, 3, 3],
    mid: [0.35, 2.1, 2.5],
    edge: [0.02, 0.85, 1.35],
    rim: [0, 0.035, 0.16],
    pool: [0.04, 0.85, 1.1],
    under: [0.005, 0.1, 0.2],
    tail: [0.01, 0.3, 0.6],
  },
  {
    core: [3, 3, 1.6],
    mid: [1.5, 2.3, 0.2],
    edge: [0.6, 1.25, 0.02],
    rim: [0.05, 0.11, 0],
    pool: [0.6, 1, 0.03],
    under: [0.07, 0.14, 0],
    tail: [0.2, 0.42, 0.01],
  },
] as const;
/** The low wave's crest from ball to ball: its height over the floor, and how far off him it still holds together. */
export const CREST = { h: 0.36, to: 12 } as const;

/** GATHER: `n` motes and `streams` ribbons run in from `far` metres, each in `run` ticks, turning `turn` radians on the way; the ribbons in `parts`. */
export const FLOW = {
  n: 120,
  run: 92,
  far: 13,
  near: 1.05,
  turn: 1.5,
  y: [0.2, 4.6],
  end: 1.45,
  wide: 0.036,
  long: 0.03,
  /** One nearer the eye than that, metres, is thinner in step: none crosses the view as a blade. */
  clear: 7,
  /** And a mote nearer than that is not drawn. */
  off: 3.5,
  streams: 8,
  parts: 16,
  ribbon: 0.05,
  head: [0.9, 2.5, 2.8],
  tail: [0.05, 0.7, 0.95],
} as const;

/** The dial on the floor round the shell: `n` dashes between two radii, one more lit as GATHER goes; and the shove's circle. */
export const DIAL = {
  n: 24,
  r: [2.4, 2.66],
  fill: 0.66,
  dim: [0.015, 0.08, 0.1],
  on: [0.25, 1.7, 1.9],
  ring: 0.14,
} as const;
