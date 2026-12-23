// Sections of a drawn mesh, for the tests that hold a body to its proportions.
import { STRIDE } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const less = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Where the plane through `at` square to `along` cuts the mesh `v` within `reach` of `at`. */
export const cutAt = (v: ArrayLike<number>, at: Vec3, along: Vec3, reach: number): Vec3[] => {
  const size = Math.hypot(...along);
  const n = along.map(x => x / size) as Vec3;
  const out: Vec3[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const tri = [0, 1, 2].map((k): Vec3 => {
      const o = i + k * STRIDE;
      return [v[o], v[o + 1], v[o + 2]];
    });
    const far = tri.map(p => dot(less(p, at), n));
    for (let k = 0; k < 3; k++) {
      const [a, b] = [far[k], far[(k + 1) % 3]];
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b);
        const p = tri[k].map((x, c) => x + (tri[(k + 1) % 3][c] - x) * t) as Vec3;
        if (Math.hypot(...less(p, at)) < reach) {
          out.push(p);
        }
      }
    }
  }
  return out;
};

/** The tape's length round the points `cut` of a section square to `along`, its width (x) and its depth. */
export const girthOf = (cut: Vec3[], along: Vec3) => {
  const size = Math.hypot(...along);
  const n = along.map(x => x / size) as Vec3;
  // Across the section: its own sideways, and ahead.
  const z = less([0, 0, 1], n.map(x => x * n[2]) as Vec3);
  const ahead = z.map(x => x / Math.hypot(...z)) as Vec3;
  const side: Vec3 = [
    n[1] * ahead[2] - n[2] * ahead[1],
    n[2] * ahead[0] - n[0] * ahead[2],
    n[0] * ahead[1] - n[1] * ahead[0],
  ];
  const flat = cut
    .map(p => [dot(p, side), dot(p, ahead)])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: number[][]) => {
    const hull: number[][] = [];
    for (const p of list) {
      while (hull.length > 1) {
        const [a, b] = [hull[hull.length - 2], hull[hull.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) {
          break;
        }
        hull.pop();
      }
      hull.push(p);
    }
    return hull.slice(0, -1);
  };
  const hull = [...half(flat), ...half([...flat].reverse())];
  const span = (k: number) => Math.max(...flat.map(p => p[k])) - Math.min(...flat.map(p => p[k]));
  return {
    girth: hull.reduce((sum, p, i) => {
      const q = hull[(i + 1) % hull.length];
      return sum + Math.hypot(p[0] - q[0], p[1] - q[1]);
    }, 0),
    wide: span(0),
    deep: span(1),
  };
};
