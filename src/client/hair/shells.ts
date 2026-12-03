import { HAIRLINE_F } from '../skin/head';
import { curve, ease } from './maths';

/** Her hairline by the angle from the front, 0 to pi (skin.ts tints her scalp from it): a pulled style ends 2 mm short of it, on the hair. */
const LINE = HAIRLINE_F.map(([a, y]) => [a, y + 0.002]);

/** A style's shell: where it ends at the signed angle `a` (+ toward her right), and how far off the skull it stands `t` of the way down (0 the crown). */
interface Shell {
  low: (a: number) => number;
  off: (a: number, t: number) => number;
}
/** Hair drawn back: full over the top, down to almost nothing at the hairline, where it leaves the skin. */
const bell = (v: number, s: number) => Math.exp(-((v / s) ** 2));
/** `fringe` gives how far under the hairline a lock comes down over the forehead at the angle a. */
const pulled = (off: number, fringe: (a: number) => number = () => 0): Shell => ({
  low: a => curve(LINE, Math.abs(a)) - fringe(a),
  off: (a, t) => 0.0045 + off * (1 - t ** 2.5) + 0.2 * fringe(a) * t,
});
/** How many locks run down a shell, half round the head. */
export const LOCKS = 7;
export const SHELLS: Shell[] = [
  // The ponytail: a lock swept across the forehead to her right.
  pulled(0.011, a => 0.024 * bell(a - 0.5, 0.42)),
  // The bob: a fringe over the forehead, the sides and the back down to the jaw, fuller toward its ends.
  {
    low: a =>
      curve(
        [
          [0, 1.741],
          [0.5, 1.738],
          [0.82, 1.66],
          [1.05, 1.612],
          [Math.PI, 1.606],
        ],
        Math.abs(a),
      ),
    off: (a, t) => 0.011 + 0.012 * t * ease(0.5, 1, Math.abs(a)),
  },
  pulled(0.01),
  // The braid: parted in the middle, a lock down each temple.
  pulled(0.011, a => 0.02 * bell(Math.abs(a) - 0.72, 0.3)),
  // A shaved left side (the scalp's short hair alone) under a top swept to her right, where it falls to the cheekbone.
  {
    low: a =>
      a < 0
        ? curve(
            [
              [0, 1.75],
              [0.5, 1.752],
              [0.9, 1.764],
              [2.5, 1.762],
              [Math.PI, 1.7],
            ],
            -a,
          )
        : curve(
            [
              [0, 1.75],
              [0.45, 1.735],
              [0.85, 1.672],
              [1.7, 1.668],
              [2.3, 1.69],
              [Math.PI, 1.7],
            ],
            a,
          ),
    off: (a, t) => 0.012 + 0.008 * ease(-0.6, 0.6, a) * (0.4 + 0.6 * t),
  },
];
