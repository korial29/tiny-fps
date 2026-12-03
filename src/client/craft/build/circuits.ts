import type { Vec3 } from '../../mesh';
import { P, panel } from '../../rover/mesh';
import { TRACK, WING } from '../constants';
import { deck } from './helpers';
import type { Build } from './types';

/** Builds one circuit track along `path` (pairs of `a` ahead and `x` out) on the surface `on`, with a pad at its end. */
const track = (o: number[], on: (a: number, x: number) => Vec3, path: number[][], w = 0.022) => {
  path.slice(1).forEach(([a1, x1], k) => {
    const [a0, x0] = path[k];
    const l = Math.hypot(a1 - a0, x1 - x0);
    const [na, nx] = [(-(x1 - x0) / l) * w, ((a1 - a0) / l) * w];
    panel(
      o,
      [on(a0 + na, x0 + nx), on(a1 + na, x1 + nx), on(a1 - na, x1 - nx), on(a0 - na, x0 - nx)],
      TRACK,
      [0, 1, 0],
    );
  });
  const [a, x] = path[path.length - 1];
  const d = 2.6 * w;
  panel(
    o,
    [on(a - d, x - d), on(a + d, x - d), on(a + d, x + d), on(a - d, x + d)],
    TRACK,
    [0, 1, 0],
  );
};

/** The circuits laid on the nose's top, as paths of `a` ahead and `x` out. */
const NOSE = [
  [
    [3, 0.38],
    [3.6, 0.38],
    [3.8, 0.28],
    [4.6, 0.28],
  ],
  [
    [4, 0.34],
    [4.3, 0.34],
  ],
  [
    [3.05, 0.31],
    [3.45, 0.31],
    [3.55, 0.24],
  ],
  [
    [5.35, 0.2],
    [6.2, 0.2],
    [6.35, 0.14],
  ],
  [
    [5.5, 0.26],
    [5.9, 0.26],
  ],
];

/** The circuits laid on the wing, as paths of `a` ahead and `x` out. */
const WINGS = [
  [
    [-3.2, 2.9],
    [-4.6, 2.9],
    [-4.9, 3.2],
    [-4.9, 3.9],
  ],
  [
    [-3.6, 3.3],
    [-4.2, 3.3],
    [-4.2, 3.9],
  ],
  [
    [-3.4, 3.9],
    [-3.4, 3.5],
  ],
  [
    [-5.2, 3.1],
    [-5.2, 3.7],
    [-5.35, 3.85],
  ],
  [
    [-4.6, 5.1],
    [-5.4, 5.1],
    [-5.6, 5.3],
    [-5.6, 5.7],
  ],
  [
    [-4.8, 5.4],
    [-5.2, 5.4],
  ],
];

/** Builds, near by, the circuits on side `s` of the nose's top and of the wing. */
export const circuits = ({ o }: Build, s: number) => {
  // Circuits: thin tracks with a pad at their end, laid on the nose's top and on the wing, in
  // a grey a little darker than the hull: seen near by, not from afar.
  const wingY = (x: number) =>
    x < WING[1][0]
      ? WING[0][3] + ((x - WING[0][0]) / (WING[1][0] - WING[0][0])) * (WING[1][3] - WING[0][3])
      : WING[1][3] + ((x - WING[1][0]) / (WING[2][0] - WING[1][0])) * (WING[2][3] - WING[1][3]);
  const onNose = (a: number, x: number): Vec3 => P(s * x, deck(a) + 0.012, a);
  const onWing = (a: number, x: number): Vec3 => P(s * x, wingY(x) + 0.012, a);
  for (const path of NOSE) {
    track(o, onNose, path);
  }
  for (const path of WINGS) {
    track(o, onWing, path);
  }
};
