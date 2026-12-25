// The numbers of the Dreadnought's motion (docs/DREADNOUGHT.md, "Its acts"): 4 m and tens of tons. Degrees,
// metres, seconds; times are the rules' (shared/boss/dread/data.ts) unless said.
import type { Bits, Key, Stance } from './stance';

/** The servo of each channel: how stiff (1 / s), and its damping: under 1 it passes its mark and comes back. */
export const SERVOS: Record<Key, readonly [stiff: number, damping: number]> = {
  ...{ px: [9, 0.75], py: [15, 0.42], pz: [10, 0.7], pp: [17, 0.45], pr: [12, 0.45] },
  // The hull rings on the pelvis, the head after it.
  ...{ hp: [10, 0.4], hy: [13, 0.62], hr: [11, 0.4], nx: [17, 0.5], ny: [15, 0.6] },
  // The gun is the heaviest thing on it, and the last to come.
  ...{ rx: [11, 0.45], ry: [10, 0.6], rz: [10, 0.5], ex: [15, 0.42], ey: [12, 0.6] },
  ...{ lx: [15, 0.5], ly: [12, 0.6], lz: [12, 0.5], fx: [18, 0.48], fy: [14, 0.6] },
  ...{ wx: [17, 0.45], wt: [10, 0.7] },
  ...{ fa: [36, 0.5], fb: [17, 0.5], fc: [11, 0.5], ta: [16, 0.5], tb: [24, 0.5], tc: [12, 0.5] },
  ...{
    kr: [18, 0.42],
    kl: [11, 0.42],
    dr: [11, 0.4],
    dl: [21, 0.4],
    vr: [19, 0.36],
    vl: [11, 0.36],
  },
  ...{ on: [22, 0.9], gx: [20, 0.9], gz: [20, 0.9] },
};
/** CORE: its servos have lost their dampers, and are driven harder: this much stiffer, this much of the damping. */
export const LOOSE = [1.12, 0.8] as const;

const NONE: Stance = {
  ...{ px: 0, py: 0, pz: 0, pp: 0, pr: 0, hp: 0, hy: 0, hr: 0, nx: 0, ny: 0 },
  ...{ rx: 0, ry: 0, rz: 0, ex: 0, ey: 0, lx: 0, ly: 0, lz: 0, fx: 0, fy: 0, wx: 0, wt: 0 },
  ...{ fa: 0, fb: 0, fc: 0, ta: 0, tb: 0, tc: 0, kr: 0, kl: 0, dr: 0, dl: 0, vr: 0, vl: 0 },
  ...{ on: 0, gx: 0, gz: 0 },
};
const stand = (b: Bits): Stance => ({ ...NONE, ...b });

/** FORTRESS, between two attacks: its knees a little bent, the gun's nose down, the fist half open. */
export const STANDS = stand({
  ...{ py: -0.13, pp: -1.5, hp: -1, nx: -1 },
  ...{ rx: -4, rz: 5, ex: -20, lx: 5, lz: -9, fx: 14, wx: -4, wt: 12 },
  ...{ fa: 8, fb: 3, fc: 11, ta: 14, tb: 9, tc: 17 },
  ...{ kr: 1, kl: -1, dr: 4, dl: 4, vr: 5, vl: 5 },
});
/** CORE: lower, down on its left side, the gun hanging, the fist up and open. */
export const LIMPS = stand({
  ...{ py: -0.22, pp: -5, pr: 2.4, hp: -5, hr: 1.6, nx: 5, ny: 3 },
  ...{ rx: -2, rz: 9, ex: -27, lx: 16, lz: -15, fx: 30, wx: -8, wt: -14 },
  ...{ fa: -10, fb: -16, fc: -4, ta: 20, tb: 12, tc: 26 },
  ...{ kr: 3, kl: -5, dr: 6, dl: 13, vr: 8, vl: 15 },
});

/**
 * Its walk: how far a step takes it at each speed (m/s: metres), the share of the time between two steps
 * that a foot is in the air, and how high it goes. A foot leaves the floor `reach` metres behind at most.
 */
export const GAIT = {
  strides: [
    [0, 0.7],
    [2.5, 1.2],
    [4, 1.1],
    [12, 1.95],
  ],
  air: [
    [0, 0.8],
    [2.5, 0.74],
    [4, 0.9],
    [12, 1.5],
  ],
  up: [
    [0, 0.13],
    [2.5, 0.24],
    [4, 0.3],
    [12, 0.36],
  ],
  // Round itself: the seconds of a step, and between two; how far a foot may be off its place or turned off its hull.
  ...{ step: 0.38, every: 0.44, slack: 0.16, turned: 0.24 },
  // A foot turns no further off the other than that, radians (the hips give 15 degrees each).
  apart: 0.5,
  ...{ reach: 0.86, drag: 0.5 },
  // The pelvis over the foot that carries it, its lowering at a walk and at a charge, and how it rolls.
  ...{ over: 0.13, low: 0.12, roll: 2.6 },
  // How hard a foot comes down: the pelvis thrown down (m/s), the hull's nod and roll, the gun, the fist, the racks and the head (degrees/s).
  jolt: {
    py: -0.75,
    pp: -14,
    hp: -34,
    hr: 26,
    ex: -120,
    rx: -30,
    fx: -90,
    lx: 34,
    nx: -50,
    kr: 60,
    kl: -48,
    dr: 90,
    dl: 120,
    vr: 80,
    vl: 100,
    wx: 60,
  } as Bits,
};
/** CORE's limp: how much longer its good leg's step is, and how much less far the bad one's goes. */
export const LIMP = { long: 1.16, short: 0.74, low: 0.45 };

/** Its feet from under the ankle ahead to the tips of the toes and back to the heel, and the ankle's height, metres. */
export const FOOT = { toe: 0.86, heel: 0.52, ankle: 0.34 };
/** From its wrist down the fist to what it leans on, shut, metres. */
export const KNUCKLE = 0.8;

/** Idling: the engine's tremor (degrees; metres for the pelvis), in FORTRESS, for each attack since it vented, in CORE. */
export const IDLE = { shake: 0.09, heat: 0.05, core: 0.13, heave: 0.0022 };
/** The head's looks: how often it turns, how far. */
export const SCAN = { every: 1.7, far: 24 };
/** Out of an act and back on its legs, seconds. */
export const RECOVERS = 0.65;
/** The joints that catch: held till their servo has that much to make up, then let go. */
export const CATCH: readonly (readonly [Key, number])[] = [
  ['wt', 7],
  ['fx', 2.2],
  ['hr', 0.8],
  ['kl', 2],
];

/** The gun's barrels, turns a second: idling, firing; how fast they come to it, 1 / s. */
export const SPIN = { idle: 0.05, fires: 9, up: 3.2, down: 1.1 };
/** A shot of the burst, seconds apart, and what each throws back (degrees or metres a second). */
export const SHOT = { every: 0.09, kick: { ex: 26, rx: -16, hy: -10, hp: 5, wx: 8 } as Bits };

/** The missiles off: the first, seconds into the act, and one each (so the first is up and down as its mark ends, 1.2 s). */
export const SALVO = { from: 0.3, gap: 8 / 60, n: 6, kick: { py: -0.22, hp: -26, k: 95 } };

/** A plate torn off: when each goes, seconds after the blow (0 the right breast, 1 the left, 2 the prow), how it is thrown (to its right, up, ahead, m/s), and how it lies. */
export const TORN = {
  after: [0.02, 0.2, 0.44],
  cast: [
    [2.6, 3.4, 3.1],
    [-3.1, 2.6, 2.3],
    [0.5, 1.8, 3.9],
  ],
  spin: 5,
  ...{ lies: 14, thick: 0.09 },
} as const;
