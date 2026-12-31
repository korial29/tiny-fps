// The marine's sabre and shield of light heard, as numbers. The user, 2026-12-31, on a first set thin and high: "too high-pitched,
// avoid the 'pocs'; a heavier, dark, low, serious sound". So each move is a mass of energy that moves: a low dense noise, a cluster of
// low partials that make no note (MASS), and a dark grain over them, for small speakers. What made the pocs is out: no lone partial
// that drops and dies, no tick under some 4 ms, no tail cut short. The guards' halberd (halberd/data.ts) is low too, but a rough arc:
// here nothing buzzes nor crackles, all of it flows. No steady note bends with the blade: a film's.
import { CUT } from '../../../shared/types';
import type { Current, Curve } from '../halberd/current';
import type { Blow } from '../katana/forge';

/** The peak every sound is brought to, under full scale: how loud each plays is levels.ts's. */
export const PEAK = 0.9;
/** How hard they run into the shaper (halberd/current.ts): next to clean, the halberd's grit was too much (the user, 2026-12-31). */
const CLEAN = 0.5;
/** What brings the body up under its front (halberd/current.ts `glue`), with no harmonic. */
const GLUE = 0.3;

const held = (v: number): Curve => [[0, v]];
/** From `at` up to `v` in `on` s, then fading to nothing over `fall` s. */
const swell = (v: number, on: number, fall: number, at = 0): Curve => [
  [0, 0],
  [at, 0],
  [at + on * 0.5, v * 0.4],
  [at + on, v],
  [at + on + fall * 0.2, v * 0.55],
  [at + on + fall * 0.45, v * 0.24],
  [at + on + fall * 0.7, v * 0.08],
  [at + on + fall, 0],
];

/** What is heard of the mass [ratio, how loud, how long, beats a second]: no two in tune, the low ones the longest. */
const MASS = [
  [1, 0.13, 1, 3],
  [1.43, 0.12, 0.96, 5],
  [2.09, 0.11, 0.9, 7],
  [2.87, 0.09, 0.8, 4],
  [4.17, 0.07, 0.68, 9],
  [5.93, 0.045, 0.55, 11],
] as const;
/** The mass from `hz` up, `vol` as loud: it comes in over `rise` s, `late`, dies away over `fall`, and leans by `slide` octaves a second. */
const mass = (
  hz: number,
  vol: number,
  rise: number,
  fall: number,
  late = 0,
  slide = 0,
): Blow['steel'] =>
  MASS.map(([k, v, long, beat]) => [hz * k, slide, late, rise, fall * long, v * vol, beat]);
/** The dark grain of the light: dense, in `band`. */
const grain = (band: Curve, vol: Curve, q = 1.1): Pick<Current, 'sparks'> => ({
  sparks: [{ rate: held(5200), band, q, vol }],
});

/**
 * Drawn, on the draw's own clock (gladius/motion/data/passes.ts DRAWN): the power gathers under the hand, rises as the blade
 * comes out from 0.3 to 0.43 s, and settles, low.
 */
export const OUT: Current = {
  ...grain(
    [
      [0.2, 420],
      [0.43, 1700],
      [0.8, 700],
    ],
    swell(0.4, 0.2, 0.35, 0.23),
  ),
  blow: {
    air: [
      [80, 270, 130, 0.9, 0.14, 0.28, 0.42, 5, 0.2],
      [260, 760, 340, 1.2, 0.22, 0.2, 0.36, 2, 0.3],
    ],
    steel: mass(82, 1.2, 0.24, 0.42, 0.17, 0.35),
  },
  drive: CLEAN,
  glue: GLUE,
};
/** Put away (STOWED): from 0.05 s on the power lets go of the blade and sinks into the hilt, over once it is home. */
export const AWAY: Current = {
  ...grain(
    [
      [0, 1500],
      [0.3, 380],
    ],
    swell(0.32, 0.05, 0.26, 0.01),
  ),
  blow: {
    air: [
      [240, 260, 75, 0.9, 0, 0.06, 0.42, 5, 0.2],
      [640, 600, 190, 1.2, 0, 0.06, 0.3, 1.8, 0.3],
    ],
    steel: mass(92, 1.1, 0.06, 0.42, 0, -0.9),
  },
  drive: CLEAN,
  glue: GLUE,
};

/** A cut: a heavy band of energy that goes from `from` to `at` as the blade strikes, `peak` s in, and to `to` by `end`. */
const cut = (
  [from, at, to]: readonly [number, number, number],
  peak: number,
  end: number,
  hz: number,
  slide: number,
): Current => ({
  ...grain(
    [
      [0, from * 3.6],
      [peak, at * 4.6],
      [end, to * 3.6],
    ],
    swell(0.55, peak, (end - peak) * 0.95),
  ),
  blow: {
    stray: 0.05,
    air: [
      [from, at, to, 1, 0, peak, end - peak, 5, 0.25],
      [from * 2.3, at * 2.6, to * 2.3, 1.3, 0, peak, (end - peak) * 0.9, 2.2, 0.45],
    ],
    steel: mass(hz, 1.3, peak, end - peak, 0, slide),
  },
  drive: CLEAN,
  glue: GLUE,
});
/** Across and down: the widest and the lowest, all its weight behind it. */
export const SLASH = cut([150, 340, 95], 0.045, 0.34, 84, -0.7);
/** Back up the other way: shorter, it does not fall as the slash does. */
export const RETURN = cut([170, 330, 290], 0.045, 0.29, 104, 0.35);
/** The point: the shortest and the tightest, driven in. */
export const THRUST = cut([300, 460, 180], 0.024, 0.28, 122, -0.5);

/** In flesh: a dull heavy tear, and what it burns, dark, dying slowly. */
export const FLESH: Current = {
  ...grain(
    [
      [0, 2100],
      [0.1, 1300],
      [0.38, 800],
    ],
    swell(0.5, 0.013, 0.36),
  ),
  blow: {
    stray: 0.05,
    air: [
      [210, 190, 95, 0.8, 0, 0.012, 0.3, 5, 0.3],
      [760, 640, 260, 0.9, 0, 0.013, 0.24, 2.6, 0.6],
    ],
    steel: mass(78, 1.1, 0.014, 0.32),
  },
  drive: CLEAN,
  glue: GLUE,
};
/** On a wall: the blade ploughs it, a deep grinding that slows down and goes out. */
export const WALL: Current = {
  ...grain(
    [
      [0, 1250],
      [0.12, 1000],
      [0.5, 550],
    ],
    swell(0.6, 0.01, 0.46),
    1.4,
  ),
  blow: {
    stray: 0.06,
    air: [
      [260, 230, 120, 0.8, 0, 0.012, 0.42, 4.6, 0.75],
      [740, 640, 300, 1.1, 0, 0.013, 0.36, 2.2, 0.85],
    ],
    steel: mass(97, 0.9, 0.014, 0.34),
  },
  drive: CLEAN,
  glue: GLUE,
};

/**
 * The shield thrown open round the left arm, on the arm's own spring (gladius/motion/data/life.ts RISE and GROWS: it grows from
 * 0.05 to 0.145 s): a low swell of power, soft at both ends, for it comes with each guard.
 */
export const OPEN: Current = {
  ...grain(
    [
      [0, 380],
      [0.15, 1100],
      [0.45, 600],
    ],
    swell(0.24, 0.13, 0.28, 0.01),
  ),
  blow: {
    air: [
      [95, 250, 150, 0.9, 0, 0.15, 0.34, 5, 0.15],
      [280, 620, 380, 1.3, 0.01, 0.14, 0.28, 1.6, 0.2],
    ],
    steel: mass(88, 1.2, 0.15, 0.36, 0, 0.5),
  },
  drive: CLEAN,
  glue: GLUE,
};
/** Folded back (FALL: from 0.02 to 0.137 s): the same swell let down, shorter. */
export const FOLD: Current = {
  ...grain(
    [
      [0, 1000],
      [0.3, 330],
    ],
    swell(0.2, 0.04, 0.24),
  ),
  blow: {
    air: [
      [230, 230, 80, 0.9, 0, 0.045, 0.32, 5, 0.15],
      [560, 520, 200, 1.3, 0, 0.045, 0.24, 1.5, 0.2],
    ],
    steel: mass(90, 1.1, 0.045, 0.32, 0, -0.7),
  },
  drive: CLEAN,
  glue: GLUE,
};

/** A cut stopped on the shield: its weight taken by a wall of energy, dense, that gives and swallows it; its two takes `k` apart. */
const blocked = (k: number): Current => ({
  ...grain(
    [
      [0, 1900 * k],
      [0.12, 1100],
      [0.34, 600],
    ],
    swell(0.5, 0.013, 0.3),
  ),
  blow: {
    stray: 0.04,
    air: [
      [240 * k, 210 * k, 105, 0.7, 0, 0.01, 0.32, 5, 0.35],
      [720 * k, 600 * k, 280, 0.9, 0, 0.013, 0.24, 2.8, 0.5],
    ],
    steel: mass(101 * k, 1.5, 0.01, 0.34),
  },
  drive: CLEAN,
  glue: GLUE,
});
export const BLOCK_A = blocked(1);
export const BLOCK_B = blocked(1.09);

/**
 * A cut parried, punched aside: the two powers clash, low and dense, and what is left of it rings on, short and dark: close
 * partials that beat on each other, under 1.3 kHz, none of them alone nor in tune, so that no bell is heard.
 */
export const PARRY: Current = {
  ...grain(
    [
      [0, 2300],
      [0.15, 1500],
      [0.55, 700],
    ],
    swell(0.55, 0.013, 0.5),
  ),
  blow: {
    air: [
      [230, 260, 110, 0.7, 0, 0.01, 0.42, 5, 0.3],
      [820, 760, 330, 0.9, 0, 0.013, 0.3, 3, 0.45],
      [520, 540, 470, 5, 0.02, 0.05, 0.6, 2.6, 0.2],
    ],
    steel: [
      ...mass(94, 1.3, 0.01, 0.5),
      [287, -0.05, 0, 0.012, 0.78, 0.1, 6],
      [341, -0.05, 0, 0.012, 0.8, 0.1, 9],
      [463, -0.05, 0, 0.01, 0.76, 0.1, 13],
      [618, -0.05, 0, 0.01, 0.66, 0.085, 17],
      [797, -0.05, 0, 0.013, 0.54, 0.065, 21],
      [1171, -0.05, 0, 0.013, 0.4, 0.04, 27],
    ],
  },
  drive: CLEAN,
  glue: GLUE,
};

/** A shot stopped on the shield: sunk into it, a soft dark gulp; many may come one after the other, and melt together. */
export const STOP: Current = {
  ...grain(
    [
      [0, 1500],
      [0.32, 600],
    ],
    swell(0.4, 0.014, 0.3),
  ),
  blow: {
    stray: 0.08,
    air: [
      [300, 260, 130, 0.7, 0, 0.018, 0.34, 4.6, 0.3],
      [760, 600, 270, 0.9, 0, 0.014, 0.28, 2.2, 0.4],
    ],
    steel: mass(112, 1, 0.018, 0.34),
  },
  drive: CLEAN,
  glue: GLUE,
};
/** A shot struck back: the same, then the power surges out after it, up and away. */
export const BACK: Current = {
  ...grain(
    [
      [0, 1200],
      [0.07, 2300],
      [0.36, 1000],
    ],
    swell(0.5, 0.05, 0.3),
  ),
  blow: {
    stray: 0.05,
    air: [
      [260, 240, 130, 0.7, 0, 0.022, 0.26, 4.2, 0.3],
      [260, 620, 420, 1.2, 0, 0.06, 0.3, 3.4, 0.3],
    ],
    steel: mass(118, 1.3, 0.03, 0.34, 0, 0.6),
  },
  drive: CLEAN,
  glue: GLUE,
};

/** The hum, for him who holds it alone: `secs` long and as much as `seam` more, its end joined to its start (render.ts). */
export const IDLE = { secs: 2.6, seam: 0.4, peak: 0.4 };
const even = (v: number): Curve => [
  [0, v],
  [IDLE.secs + IDLE.seam, v],
];
/** Hardly a hum: a low breath of power, noise alone, with no note to it. */
export const HUM: Current = {
  sparks: [
    { rate: held(9000), band: held(125), q: 1.6, vol: even(0.7) },
    { rate: held(9000), band: held(330), q: 1.4, vol: even(0.3) },
  ],
  drive: CLEAN,
};

/** How each cut of the shared code sounds, by CUT: which of the three, its level (dB) and its rate. */
export const SWINGS = {
  [CUT.THRUST]: ['thrust', 0, 1],
  [CUT.LEFT]: ['back', 0, 1],
  [CUT.RIGHT]: ['slash', 0, 1],
  // From overhead, and the specials: the same lines with more behind them.
  [CUT.SLASH]: ['slash', 1, 0.92],
  [CUT.LUNGE]: ['thrust', 1.5, 0.86],
  [CUT.ARC_L]: ['back', 1.5, 0.84],
  [CUT.ARC_R]: ['slash', 1.5, 0.86],
  [CUT.LEAP]: ['slash', 1.5, 0.84],
} as const satisfies Record<number, readonly ['slash' | 'back' | 'thrust', number, number]>;
/** A heavy cut's, over those: louder (dB) and slower. */
export const HEAVY = { db: 1.5, rate: 0.84 };
/** A deep wound, by a heavy cut or a last one: the same. */
export const DEEP = { db: 1.5, rate: 0.86 };
/** How far a play strays in pitch, a share either side: no two alike. */
export const STRAY = 0.03;
/** dB of another's shield opening and folding: many may stand on guard at once. */
export const OTHERS = -3;

/**
 * The id the first of them had as they were tuned (2026-12-31), which their noise is seeded by: the crossbow's and the
 * storm's took those ids in the merge, and the sounds stay what they were.
 */
export const SEED_FROM = 394;
