// The flak shotgun through a reload in first person, as the super shotgun of the reference video
// moves (the user, 2026-12-04): where its grip goes in the view from where it is held at rest, and
// how the gun turns about it. No DOM.
import type { Vec3 } from '../mesh';
import { keyed } from './keyed';

/**
 * Its keys: the share of the reload; metres to the right, up and ahead; degrees its nose turns to
 * the right and up, and its top leans to the right.
 */
const KEYS = [
  // The recoil: thrown up and held there, the thumb on the top lever.
  [0, 0, 0, 0, 0, 0, 0],
  [0.09, 0.004, 0.012, -0.004, 1, 5, 1],
  [0.2, 0.006, 0.018, -0.006, 2, 8, 2],
  // Dropped and broken open, the barrels down to the left, the chambers turned up to the eye.
  [0.265, 0.1, -0.045, 0.04, -24, -6, -8],
  [0.3, 0.12, -0.04, -0.015, -27, -3, -3],
  [0.335, 0.118, -0.01, -0.032, -25, 1, 1],
  [0.4, 0.118, -0.016, -0.032, -25, 0, 0],
  [0.55, 0.118, -0.017, -0.032, -25, 0, 0],
  // The shells pushed home push it down and ahead; it dips to swing up.
  [0.625, 0.12, -0.04, -0.01, -24, -5, 1],
  [0.665, 0.14, -0.07, 0.0, -27, -6, 3],
  // Flicked up to the right, its brass in sight, and snapped shut.
  [0.718, 0.18, 0.05, 0.02, -15, 28, 8],
  [0.768, 0.1, -0.022, 0, -20, -3, 6],
  [0.795, 0.09, -0.026, 0.002, -18, -3, 5],
  [0.84, 0.045, -0.014, 0.006, -10, -2, 2],
  [0.9, 0.006, 0.004, -0.002, -2, 1.5, -1],
  [0.95, -0.002, -0.001, 0, 1, -0.4, 0],
  [1, 0, 0, 0, 0, 0, 0],
];

/** Where the gun is at `s` of a reload: KEYS' six channels, smoothly through them. */
export const flakMove = (s: number): number[] => keyed(KEYS, s);

/** The gun's axes `ax` [right, up, forward] in the view (x right, y up, z ahead), turned as flakMove() says. */
export const flakTurned = ([r, u, f]: Vec3[], [, , , yaw, pitch, roll]: number[]): Vec3[] => {
  const [ca, sa, cb, sb, cc, sc] = [yaw, pitch, roll].flatMap(d => {
    const a = (d * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a)];
  });
  // The lean in the gun's own frame, then its nose up, then to the side.
  const lean: Vec3[] = [
    [0, 1, 2].map(i => r[i] * cc - u[i] * sc) as Vec3,
    [0, 1, 2].map(i => u[i] * cc + r[i] * sc) as Vec3,
    f,
  ];
  return lean.map(([x, y, z]): Vec3 => {
    const [y1, z1] = [y * cb + z * sb, z * cb - y * sb];
    return [x * ca + z1 * sa, y1, z1 * ca - x * sa];
  });
};
