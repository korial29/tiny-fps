// The Jarl's anatomy as numbers (body.ts sculpts it): his muscles on his right side, mirrored, as he
// is sculpted (rest.ts BIND). Metres. The user's rules for a Krigare's body: round calm muscles, no
// marked cap on the shoulder nor hollow before the triceps, a high armpit, a short broad neck.
import type { Vec3 } from '../../mesh';

/**
 * A muscle: a spindle from `a` to `b`, `r` thick at its ends and `swell` more in its middle, melted
 * into what comes before it over `k`; `flat`, a way across it and how much thinner it is along that way.
 */
export interface Muscle {
  a: Vec3;
  b: Vec3;
  r: [number, number];
  swell?: number;
  flat?: [Vec3, number];
  k: number;
}
/** A mass: an ellipsoid of half sizes `size` at `at`. */
export interface Mass {
  at: Vec3;
  size: Vec3;
  k: number;
}
export type Flesh = Muscle | Mass;

/** The trunk, the neck and the legs. */
export const BODY: Flesh[] = [
  // The rib cage, the back's breadth, the waist, the hips.
  { at: [0, 1.87, 0.05], size: [0.35, 0.31, 0.225], k: 0 },
  { at: [0, 1.56, 0.015], size: [0.255, 0.26, 0.18], k: 0.09 },
  { at: [0, 1.34, 0.02], size: [0.25, 0.15, 0.18], k: 0.08 },
  { a: [0.26, 2.02, 0.13], b: [0.2, 1.58, 0.085], r: [0.13, 0.07], swell: 0.03, k: 0.06 },
  { at: [0.14, 2.07, 0.15], size: [0.2, 0.18, 0.125], k: 0.08 },
  // The shoulder girdle, the trapezius up a short broad neck.
  { a: [0.14, 2.06, 0.03], b: [0.4, 2.06, 0.03], r: [0.135, 0.135], k: 0.06 },
  { a: [0.04, 2.27, 0.04], b: [0.3, 2.15, 0.06], r: [0.095, 0.085], k: 0.08 },
  { a: [0, 2.06, 0.05], b: [0, 2.34, -0.08], r: [0.15, 0.108], k: 0.05 },
  { a: [0.03, 2.1, -0.115], b: [0.085, 2.3, -0.05], r: [0.026, 0.03], k: 0.03 },
  // The chest: broad and low, parted at the breastbone.
  {
    a: [0.1, 1.92, -0.15],
    b: [0.31, 1.98, -0.085],
    r: [0.118, 0.095],
    flat: [[0.3, 0, -0.95], 0.72],
    k: 0.035,
  },
  // The belly's three pairs, the flanks' slips.
  { at: [0.062, 1.71, -0.152], size: [0.058, 0.046, 0.045], k: 0.026 },
  { at: [0.06, 1.615, -0.147], size: [0.056, 0.045, 0.043], k: 0.026 },
  { at: [0.056, 1.52, -0.14], size: [0.053, 0.046, 0.04], k: 0.026 },
  { at: [0, 1.42, -0.105], size: [0.1, 0.085, 0.06], k: 0.05 },
  { a: [0.235, 1.72, -0.06], b: [0.21, 1.42, -0.04], r: [0.055, 0.055], swell: 0.012, k: 0.04 },
  { a: [0.265, 1.86, -0.1], b: [0.275, 1.72, -0.05], r: [0.034, 0.03], k: 0.03 },
  // The buttock, the thigh: the quadriceps' two masses, the hamstrings, the inside.
  { at: [0.105, 1.26, 0.1], size: [0.125, 0.135, 0.115], k: 0.05 },
  { a: [0.16, 1.24, 0.01], b: [0.168, 0.7, -0.005], r: [0.158, 0.092], swell: 0.02, k: 0.05 },
  { a: [0.215, 1.12, -0.045], b: [0.2, 0.78, -0.045], r: [0.075, 0.05], swell: 0.024, k: 0.04 },
  { a: [0.12, 1.02, -0.06], b: [0.12, 0.76, -0.06], r: [0.06, 0.052], swell: 0.012, k: 0.04 },
  { a: [0.165, 1.1, 0.085], b: [0.165, 0.76, 0.06], r: [0.07, 0.045], swell: 0.02, k: 0.045 },
  // The knee, the calf, the shin, the ankle.
  { at: [0.166, 0.67, -0.035], size: [0.07, 0.085, 0.065], k: 0.04 },
  { a: [0.166, 0.66, 0.005], b: [0.166, 0.12, 0.015], r: [0.09, 0.064], k: 0.04 },
  { a: [0.178, 0.58, 0.05], b: [0.17, 0.32, 0.045], r: [0.05, 0.035], swell: 0.036, k: 0.04 },
];

/** The foot in its boot, flat on the floor: the heel, the instep, the toes. */
export const FOOT: Flesh[] = [
  { a: [0.166, 0.07, 0.07], b: [0.17, 0.06, -0.16], r: [0.07, 0.066], k: 0.05 },
  { at: [0.172, 0.055, -0.2], size: [0.075, 0.06, 0.09], k: 0.04 },
];

/** The arm hanging, from the shoulder's joint: onArm() carries it out. */
export const ARM: Flesh[] = [
  // The shoulder's round, calm, down into the arm with no cap; the biceps, the triceps.
  { a: [0.015, 0.0, 0], b: [0.034, -0.2, 0], r: [0.148, 0.108], swell: 0.008, k: 0 },
  { a: [0.03, -0.12, 0], b: [0.046, -0.46, 0], r: [0.106, 0.08], k: 0.06 },
  { a: [0.028, -0.15, -0.038], b: [0.042, -0.39, -0.03], r: [0.068, 0.052], swell: 0.028, k: 0.04 },
  { a: [0.034, -0.12, 0.042], b: [0.046, -0.4, 0.03], r: [0.074, 0.052], swell: 0.024, k: 0.05 },
  // The elbow, the forearm: fullest in its upper third, a flat wrist.
  { at: [0.046, -0.46, 0.012], size: [0.078, 0.08, 0.08], k: 0.04 },
  { a: [0.05, -0.47, 0], b: [0.046, -0.89, 0], r: [0.086, 0.06], k: 0.04 },
  { a: [0.078, -0.45, -0.018], b: [0.06, -0.7, -0.008], r: [0.054, 0.042], swell: 0.03, k: 0.045 },
  { a: [0.022, -0.5, -0.008], b: [0.034, -0.72, -0.004], r: [0.056, 0.04], swell: 0.024, k: 0.045 },
];
/** How far the arm melts into the trunk: little, so that the armpit is high and open. */
export const JOINED = 0.045;

/** The grid's cell at each level of detail (0 far, 1 near, 3 close), and the box he is sculpted in. */
export const CELL: Record<number, number> = { 0: 0.062, 1: 0.036, 3: 0.025 };
export const BOX: [Vec3, Vec3] = [
  [0, -0.02, -0.38],
  [1.06, 2.36, 0.36],
];

/** Where the skin bends from a bone to the next: from and to, along the bone or up (metres). */
export const BENDS = {
  spine: [1.4, 1.58],
  chest: [1.62, 1.86],
  neck: [2.06, 2.22],
  head: [2.2, 2.34],
  shoulder: [-0.07, 0.12],
  /** How far apart the trunk's and the arm's own surfaces are where the arm is all its own. */
  own: 0.075,
  elbow: [-0.075, 0.075],
  wrist: [-0.05, 0.03],
  hip: [1.33, 1.15],
  knee: [0.745, 0.6],
  ankle: [0.14, 0.07],
  toes: [-0.12, -0.19],
};
