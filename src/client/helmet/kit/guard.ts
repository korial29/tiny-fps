import type { Vec3 } from '../../mesh';
import { GUARD, GUARD_E, PALE, VENT } from '../constants';
import { guard, guardAt, guardOf, loft, quad, sub, unit, wide } from '../maths';
import { cross } from '../../mesh';
import { GUARD_CAP, VENTS, VENT_H, VENT_OUT } from '../data';

/** Builds the guard over the mouth, `n` points round, into `out`. */
export const guardPart = (n: number, out: number[]) => {
  const steps = GUARD.map((_, i) => i / (GUARD.length - 1));
  const top = guardAt(0);
  const low = guardAt(1);
  loft(
    guard,
    s => {
      const [y, , , f, b] = guardAt(s);
      return [0, y, (f + b) / 2];
    },
    n,
    steps,
    [
      [0, top[0] + GUARD_CAP, (top[3] + top[4]) / 2],
      [0, low[0] - GUARD_CAP, (low[3] + low[4]) / 2],
    ],
    PALE,
    out,
  );
};

/** Builds the dark vent slots across the guard's front into `out`. */
export const ventsPart = (out: number[]) => {
  // Four slots across the guard's front, as wide as it is there, a hair out of it; each in
  // pieces, so it follows the front's curve.
  const on = (k: number, y: number): Vec3 => {
    const g = guardAt(guardOf(y));
    const [, , , front, back] = g;
    const [zc, d] = [(front + back) / 2, (back - front) / 2];
    const x = k * wide(g, front);
    return [x, y, zc - d * Math.max(1 - Math.abs(k) ** GUARD_E, 0) ** (1 / GUARD_E) - VENT_OUT];
  };
  const PIECES = 6;
  // And a short one over them, at the box's top.
  for (const [y, span] of VENTS) {
    const [y0, y1] = [y - VENT_H, y + VENT_H];
    for (let i = 0; i < PIECES; i++) {
      const [k0, k1] = [-span + (2 * span * i) / PIECES, -span + (2 * span * (i + 1)) / PIECES];
      const q = [on(k0, y0), on(k1, y0), on(k1, y1), on(k0, y1)];
      const m = unit(cross(sub(q[1], q[0]), sub(q[3], q[0])));
      quad(out, q, m[2] > 0 ? (m.map(v => -v) as Vec3) : m, VENT);
    }
  }
};
