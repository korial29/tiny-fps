// Fine scratches over the plasma pistol's chrome (the user, 2026-12-15), as the helmet's
// (helmet/scratches.ts): short thin strokes a hair over its faces, at random but the same every
// time, pale where they catch the light and dark in the metal.
import type { Vec3 } from '../../mesh';
import { SHINE, STRIDE, cross, dot, sub } from '../../mesh';
import { rng } from '../../../shared/maths/rng';
import { face } from './prism';
import { SCRATCH } from './data';

/** `a` moved `k` times `d`. */
const along = (a: Vec3, d: Vec3, k: number): Vec3 => [
  a[0] + d[0] * k,
  a[1] + d[1] * k,
  a[2] + d[2] * k,
];

/** Whether the vertex at `i` of `out` is the chrome's: polished, and grey (red as blue). */
const chrome = (out: number[], i: number) =>
  out[i + 8] === SHINE && Math.abs(out[i + 6] - out[i + 9]) < 0.04 && out[i + 6] > 0.05;

/**
 * Appends SCRATCH.n strokes over the chrome triangles of `out` from `from` on, each picked by its
 * area, kept whole on its triangle, lifted SCRATCH.lift along its normal.
 */
export const scratches = (out: number[], from: number) => {
  const tris: [Vec3, Vec3, Vec3, Vec3, number][] = [];
  let total = 0;
  for (let i = from; i + 3 * STRIDE <= out.length; i += 3 * STRIDE) {
    if (![0, 1, 2].every(k => chrome(out, i + k * STRIDE))) {
      continue;
    }
    const [a, b, c] = [0, 1, 2].map(k => out.slice(i + k * STRIDE, i + k * STRIDE + 3) as Vec3);
    const n = cross(sub(b, a), sub(c, a));
    const area = Math.hypot(...n) / 2;
    if (area < SCRATCH.least) {
      continue;
    }
    // Wound so its normal points out as the vertices' do; none on the faces turned down, unseen.
    const out0 = out.slice(i + 3, i + 6) as Vec3;
    const k = dot(n, out0) < 0 ? -1 : 1;
    if ((n[1] * k) / (area * 2) < SCRATCH.down) {
      continue;
    }
    total += area;
    tris.push(
      k > 0
        ? [a, b, c, n.map(v => v / (area * 2)) as Vec3, total]
        : [a, c, b, n.map(v => -v / (area * 2)) as Vec3, total],
    );
  }
  const rand = rng(SCRATCH.seed);
  for (let made = 0, tries = 0; made < SCRATCH.n && tries < SCRATCH.n * 20; tries++) {
    const pick = rand() * total;
    const [a, b, c, n] = tris.find(t => t[4] >= pick)!;
    // A point inside it, and a way across its face.
    let [u, v] = [rand(), rand()];
    if (u + v > 1) {
      [u, v] = [1 - u, 1 - v];
    }
    const p = along(along(a, sub(b, a), u), sub(c, a), v);
    const e = sub(b, a);
    const f = cross(n, e);
    const [le, lf] = [Math.hypot(...e), Math.hypot(...f)];
    const t = rand() * Math.PI;
    const d = [0, 1, 2].map(k => (e[k] / le) * Math.cos(t) + (f[k] / lf) * Math.sin(t)) as Vec3;
    const half = (SCRATCH.l[0] + rand() * (SCRATCH.l[1] - SCRATCH.l[0])) / 2;
    const w = (SCRATCH.w[0] + rand() * (SCRATCH.w[1] - SCRATCH.w[0])) / 2;
    const s = cross(n, d);
    const ends = [along(p, d, -half), along(p, d, half)];
    // Kept whole on its triangle: both its ends inside.
    const inside = (q: Vec3) =>
      [
        [a, b],
        [b, c],
        [c, a],
      ].every(([x, y]) => {
        return dot(cross(sub(y, x), sub(q, x)), n) >= 0;
      });
    if (!ends.every(inside)) {
      continue;
    }
    made++;
    const [r, g, bl] = rand() < SCRATCH.pale ? SCRATCH.light : SCRATCH.dark;
    // A thin lens: pointed at its ends, `w` wide at its middle.
    const lift = (q: Vec3, k: number) => along(along(q, s, k * w), n, SCRATCH.lift);
    face(out, [lift(ends[0], 0), lift(p, -1), lift(ends[1], 0), lift(p, 1)], n, () => [
      r,
      g,
      -1,
      bl,
    ]);
  }
};
