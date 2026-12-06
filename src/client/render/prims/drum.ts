import type { Vec3 } from '../../mesh';
import type { Put } from './types';

/**
 * An upright drum of `sides` flat sides round (x, z), radius r, from y0 to y1, with a flat lid:
 * for each side its two triangles (one normal, facing out) then the lid's triangle fanned from the
 * axis. `put` writes each vertex: `u` is the metres run along the side (the arc's chord times its
 * index), `v` the height (y0 or y1) on the side, and for the lid vertices (`lid` true) the point's z.
 * `reverse` winds the sides from the other end (the first corner, then the high one) and the lid the
 * other way round.
 */
export const drum = (
  put: Put,
  [x, z]: [number, number],
  r: number,
  y0: number,
  y1: number,
  sides: number,
  reverse = false,
) => {
  const at = (k: number): [number, number] => [
    x + r * Math.cos((2 * Math.PI * k) / sides),
    z + r * Math.sin((2 * Math.PI * k) / sides),
  ];
  const edge = 2 * r * Math.sin(Math.PI / sides);
  for (let k = 0; k < sides; k++) {
    const [p, q] = [at(k), at(k + 1)];
    const m = (2 * Math.PI * (k + 0.5)) / sides;
    const n: Vec3 = [Math.cos(m), 0, Math.sin(m)];
    const c: [Vec3, number, number][] = reverse
      ? [
          [[p[0], y0, p[1]], k * edge, y0],
          [[p[0], y1, p[1]], k * edge, y1],
          [[q[0], y1, q[1]], (k + 1) * edge, y1],
          [[q[0], y0, q[1]], (k + 1) * edge, y0],
        ]
      : [
          [[p[0], y0, p[1]], k * edge, y0],
          [[q[0], y0, q[1]], (k + 1) * edge, y0],
          [[q[0], y1, q[1]], (k + 1) * edge, y1],
          [[p[0], y1, p[1]], k * edge, y1],
        ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      put(c[i][0], n, c[i][1], c[i][2], false);
    }
    for (const [v, w] of reverse
      ? [
          [x, z],
          [q[0], q[1]],
          [p[0], p[1]],
        ]
      : [
          [x, z],
          [p[0], p[1]],
          [q[0], q[1]],
        ]) {
      put([v, y1, w], [0, 1, 0], v, w, true);
    }
  }
};
