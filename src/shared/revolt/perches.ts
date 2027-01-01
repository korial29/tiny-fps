// The insurgent city's narrow tops: lamps, signs, drums, the site's rail, what is left of the statue. A man can get
// on each, and the bots' mesh finds no wall to climb to it; survival's xenos leap there from beside it
// (WorldDef.perches), so that no place is out of their reach (the user, 2027-01-01). arena.test.ts flies each and
// looks for a top left out.
import { leap } from '../routes/legs';
import type { WorldDef } from '../world';
import type { Vec3 } from './data';

/** Where he comes from, where he jumps, the top he lands on, the step he jumps again at. */
const TOPS: readonly { from: Vec3; at: [number, number]; to: Vec3; double?: number }[] = [
  { from: [35.64, 3.6, 5.64], at: [36.7, 6.7], to: [37.7, 6.4, 7.7] },
  { from: [35.42, 3.6, 2.2], at: [36.92, 2.2], to: [37.92, 4.6, 2.2], double: 8 },
  { from: [-36, 0, -19.1], at: [-36, -17.6], to: [-36, 4.6, -16.6] },
  { from: [-38.5, 0, 3.2], at: [-37, 3.2], to: [-36, 4.6, 3.2] },
  { from: [-37.6, 3.15, 18.9], at: [-37.6, 18.9], to: [-36.6, 4.6, 18.9] },
  { from: [-26.5, 0, -11.4], at: [-26.5, -9.9], to: [-26.5, 4.6, -8.9] },
  { from: [-29.5, -0.1, 12.4], at: [-28, 12.4], to: [-27, 4.6, 12.4] },
  { from: [-37.6, 0, -6.5], at: [-37.6, -6.5], to: [-36.6, 4.6, -6.5] },
  { from: [-31.1, 0, 25.6], at: [-29.6, 25.6], to: [-28.6, 4.6, 25.6] },
  { from: [-18.2, 0, 25.5], at: [-18.2, 25.5], to: [-17.2, 4.6, 25.5] },
  { from: [6.7, 0, 25.65], at: [8.2, 25.65], to: [9.2, 4.6, 25.65] },
  { from: [18.9, 0, 25.6], at: [20.4, 25.6], to: [21.4, 4.6, 25.6] },
  { from: [30.9, 0, 25.6], at: [32.4, 25.6], to: [33.4, 4.6, 25.6] },
  { from: [-8.8, 0, 8.1], at: [-7.3, 8.1], to: [-6.3, 4.6, 8.1] },
  { from: [1.4, 0, 1.3], at: [2.9, 1.3], to: [3.9, 4.6, 1.3] },
  { from: [-39, 0, -1.1], at: [-37.5, -1.1], to: [-36.5, 3.4, -1.1] },
  { from: [-28.3, 1.23, -14.4], at: [-28.3, -14.4], to: [-26.3, 3.4, -14.4] },
  { from: [-27.3, 0, 2.6], at: [-27.3, 2.6], to: [-26.3, 3.4, 2.6] },
  { from: [-39.1, 0, 23.4], at: [-37.6, 23.4], to: [-36.6, 3.4, 23.4] },
  { from: [-11.5, 0, 26.4], at: [-10, 26.4], to: [-9, 3.4, 26.4] },
  { from: [8.9, 0, 26.5], at: [10.4, 26.5], to: [11.4, 3.4, 26.5] },
  { from: [-39.1, 0, 21], at: [-37.6, 21], to: [-36.6, 3.4, 21] },
  { from: [-38.5, 0, 0.6], at: [-37, 0.6], to: [-36, 3.4, 0.6] },
  { from: [0.4, 0, 21.7], at: [1.9, 21.7], to: [2.9, 3.4, 21.7] },
  { from: [-29.5, -0.1, -5.6], at: [-28, -5.6], to: [-27, 2.1, -5.6] },
  { from: [-29.5, -0.1, 6.5], at: [-28, 6.5], to: [-27, 2.1, 6.5] },
  { from: [-20, -0.1, 24.5], at: [-20, 24.5], to: [-20, 2.1, 25.5] },
  { from: [3.5, 0, 25.5], at: [5, 25.5], to: [6, 2.1, 25.5] },
  { from: [0.63, 3, 3.95], at: [0.63, 3.95], to: [0.63, 4.2, 4.95], double: 8 },
  { from: [-13.23, 0, 31.67], at: [-13.23, 33.17], to: [-13.23, 2.1, 34.17] },
  { from: [38.15, 0, 1.44], at: [39.21, 2.5], to: [40.21, 2.2, 3.5], double: 20 },
  { from: [41.88, 0, 4.54], at: [41.3, 3.15], to: [40.92, 2.1, 2.23], double: 20 },
  { from: [-28.55, 5, 16.15], at: [-28.55, 16.15], to: [-28.55, 6.03, 17.15], double: 14 },
  { from: [5.4, 0, 41.4], at: [6.9, 41.4], to: [7.9, 2.1, 41.4] },
  { from: [-7.9, 0, 38.37], at: [-7.9, 39.87], to: [-7.9, 2.1, 40.87] },
  { from: [4.7, 0, 33.82], at: [6.2, 33.82], to: [7.2, 2.3, 33.82] },
];

export const PERCHES: NonNullable<WorldDef['perches']> = TOPS.map(({ from, at, to, double }) => ({
  from,
  top: to,
  legs: [leap(at, [to[0], to[2]], to[1], { sprint: false, ...(double ? { double } : {}) })],
}));
