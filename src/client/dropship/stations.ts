// A hull by its sections: at each z, rear to nose, the right half of its outline from the belly's edge to the roof's.
import type { Vec3 } from '../mesh';
import type { Quad } from './solid';

export type Flat = [x: number, y: number];

export const stations = (rows: readonly (readonly number[])[]) => {
  /** The right half of station k, from the belly's edge to the roof's. */
  const half = (k: number): Flat[] => {
    const [, ...at] = rows[k];
    return Array.from({ length: at.length / 2 }, (_, i) => [at[2 * i], at[2 * i + 1]]);
  };
  /** A station's outline, round from the belly's right edge. */
  const outline = (k: number): Flat[] => {
    const h = half(k);
    return [...h, ...h.map(([x, y]): Flat => [-x, y]).reverse()];
  };
  /** The face `i` between the stations k and k + 1: along it, then up it; the last is the roof, right to left. */
  const faceOf = (k: number, i: number): Quad => {
    const [a, b] = [k, k + 1].map(s => half(s).map(([x, y]): Vec3 => [x, y, rows[s][0]]));
    const over = (p: Vec3): Vec3 => [-p[0], p[1], p[2]];
    return i === a.length - 1
      ? [a[i], b[i], over(b[i]), over(a[i])]
      : [a[i], b[i], b[i + 1], a[i + 1]];
  };
  return { half, outline, faceOf };
};
