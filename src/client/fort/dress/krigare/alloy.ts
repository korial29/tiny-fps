// The Krigare's machine side (the user, 2026-12-28: "keep the tribal side, but technological"): the Hunter's own
// dark forged alloy in overlapping chamfered plates, his blades, his cables, and thin engraved lines that glow in his
// laser's red. Nothing here lights the ground: a line is unlit colour.
import type { Vec3 } from '../../../mesh';
import { cross, sub, unit } from '../../../mesh';
import { ring, swept, tube } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { facet, lamp } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { FORGED, GLOW, LINE, MARKS } from './data';

export type To = (p: Vec3) => Vec3;
export type Pt = readonly [x: number, y: number];

/** The alloy: smooth, no seams; 1.9 the pale worn edge of a plate. */
export const forged = (s: Stuff, light = 1, to?: To): Ink => ({
  ...s.of('iron', light, FORGED),
  to,
});

/** A frame at `p`: y up, z out toward the level `n`, x along. */
export const facing =
  ([px, py, pz]: Vec3, [nx, nz]: readonly [number, number]): To =>
  ([x, y, z]) => [px + nz * x + nx * z, py + y, pz - nx * x + nz * z];

/** A convex outline drawn in by `d`, whichever way it goes round. */
const drawnIn = (q: readonly Pt[], d: number): Pt[] => {
  const n = q.length;
  const area = q.reduce((a, [x, y], i) => {
    const [u, v] = q[(i + 1) % n];
    return a + x * v - u * y;
  }, 0);
  const way = Math.sign(area);
  const side = (a: Pt, b: Pt): Pt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-way * (b[1] - a[1])) / l, (way * (b[0] - a[0])) / l];
  };
  return q.map((p, i) => {
    const [m, k] = [side(q[(i + n - 1) % n], p), side(p, q[(i + 1) % n])];
    const g = d / Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]);
    return [p[0] + g * (m[0] + k[0]), p[1] + g * (m[1] + k[1])];
  });
};

/** A plate on a face: a convex outline from `z` out by `deep`, its edge cut back by `cut` and worn pale. */
export const plate = (
  s: Stuff,
  to: To,
  q: readonly Pt[],
  { z = 0, deep = 0.08, cut = 0.04, light = 0.95 } = {},
) => {
  const top = drawnIn(q, cut);
  const [cx, cy] = [0, 1].map(j => q.reduce((a, p) => a + p[j], 0) / q.length);
  const inside: Vec3 = [cx, cy, z - 1];
  const at = ([x, y]: Pt, o: number): Vec3 => [x, y, z + o];
  facet(
    forged(s, light, to),
    top.map(p => at(p, deep)),
    inside,
  );
  const edge = forged(s, Math.min(1.95, light + 0.6), to);
  q.forEach((p, i) => {
    const j = (i + 1) % q.length;
    facet(
      edge,
      [at(p, 0), at(q[j], 0), at(top[j], deep), at(top[i], deep)],
      [cx, cy, z + deep / 2],
    );
  });
};

/** A tall outline, `w` its half width at the foot, `w1` at the head, its corners cut: a plate of his armour. */
export const shield = (w: number, y0: number, y1: number, w1 = w, c = 0.12): Pt[] => [
  [-w, y0 + c],
  [-w + c, y0],
  [w - c, y0],
  [w, y0 + c],
  [w1, y1 - c],
  [w1 - c, y1],
  [-w1 + c, y1],
  [-w1, y1 - c],
];

/** An engraved line along `q`, `w` wide, at `z` out of its frame. */
export const line = (
  s: Stuff,
  to: To | undefined,
  q: readonly Pt[],
  z: number,
  w: number = LINE,
  k = 1,
) => {
  const { out } = s.of('iron');
  const rgb = GLOW.map(c => c * k);
  for (let i = 0; i + 1 < q.length; i++) {
    const [[x0, y0], [x1, y1]] = [q[i], q[i + 1]];
    const l = Math.hypot(x1 - x0, y1 - y0);
    const [u, v] = [((x1 - x0) / l) * (w / 2), ((y1 - y0) / l) * (w / 2)];
    lamp(
      out,
      [
        [x0 - u - v, y0 - v + u, z],
        [x0 - u + v, y0 - v - u, z],
        [x1 + u + v, y1 + v - u, z],
        [x1 + u - v, y1 + v + u, z],
      ],
      [x0, y0, z - 1],
      rgb,
      to,
    );
  }
};

/** One of the four marks (data.ts MARKS), `size` across, about (x, y). */
export const mark = (
  s: Stuff,
  to: To,
  [x, y]: Pt,
  size: number,
  which: number,
  z: number,
  k = 1,
) => {
  for (const [a, b, turn, l] of MARKS[Math.abs(Math.floor(which)) % MARKS.length]) {
    const [u, v] = [Math.cos(turn) * size * (l / 2 - 0.05), Math.sin(turn) * size * (l / 2 - 0.05)];
    const [p, q] = [x + (a - 0.5) * size, y + (b - 0.5) * size];
    line(
      s,
      to,
      [
        [p - u, q - v],
        [p + u, q + v],
      ],
      z,
      size * 0.1,
      k,
    );
  }
};

/** A forged blade along a path: `w` its half widths across the path, square to `n`; `t` its half thickness; sharp at its end. */
export const blade = (
  k: Ink,
  path: readonly Vec3[],
  w: number | readonly number[],
  t: number,
  n: Vec3,
) => {
  const last = path.length - 1;
  const m = unit(n);
  const at = path.map((p, i) => {
    const d = unit(sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]));
    const across = unit(cross(d, m));
    const share = typeof w === 'number' ? w * (1 - i / last) : w[i];
    const thin = t * (1 - i / last);
    const off = (v: Vec3, g: number): Vec3 => [p[0] + v[0] * g, p[1] + v[1] * g, p[2] + v[2] * g];
    return [off(across, share), off(m, thin), off(across, -share), off(m, -thin)];
  });
  const pale = { ...k, w: k.w + 0.35 };
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < 4; j++) {
      const e = (j + 1) % 4;
      const q = [at[i][j], at[i][e], at[i + 1][e], at[i + 1][j]];
      // Its cutting edge is ground pale.
      facet(j === 0 || j === 3 ? pale : k, i + 1 === last ? q.slice(0, 3) : q, path[i]);
    }
  }
};

/** A forged collar round an upright log. */
export const collar = (
  s: Stuff,
  x: number,
  z: number,
  r: number,
  y0: number,
  y1: number,
  n = 8,
) => {
  const c = Math.min(0.05, (y1 - y0) / 3);
  swept(forged(s, 1.05), ring(x, z, r, n), [
    [-0.02, y0],
    [0.05, y0 + c],
    [0.05, y1 - c],
    [-0.02, y1],
  ]);
};

/** A post's forged foot, splayed, in two overlapping shells. */
export const boot = (s: Stuff, x: number, z: number, r: number, h = 1, n = 8) => {
  const plan: Rim[] = ring(x, z, r, n);
  swept(forged(s, 0.95), plan, [
    [0.12, 0],
    [0.1, h * 0.22],
    [0.07, h * 0.5],
    [0.02, h * 0.5],
  ]);
  swept(forged(s, 1.15), plan, [
    [0.085, h * 0.42],
    [0.05, h * 0.92],
    [-0.02, h],
  ]);
};

/** A cable from `a` to `b`, sagging by `sag`. */
export const cable = (s: Stuff, a: Vec3, b: Vec3, sag = 0.25, r = 0.035, n = 5) =>
  tube(
    s.of('soot', 0.9, FORGED),
    Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const t = i / n;
      const y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
      return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
    }),
    r,
    4,
  );
