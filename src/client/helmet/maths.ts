import { TAU } from '../../shared/physics';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { CORNER, GUARD, GUARD_E, SHELL, VISOR, WRAP } from './constants';

export type Spot = [Vec3, Vec3];

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** A signed power: the superellipse's |t|^p keeping t's sign. */
export const pow = (t: number, p: number) => Math.sign(t) * Math.abs(t) ** p;

/** A triangle over `p`, wound as its first normal faces, in `col` on `layer`; none if it has no area. */
export const face = (out: Out, col: number[], layer: number, p: Spot[]) => {
  const c = cross(sub(p[1][0], p[0][0]), sub(p[2][0], p[0][0]));
  if (Math.hypot(...c) < 1e-9) {
    return;
  }
  const n = p[0][1];
  const flip = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0;
  (flip ? [p[0], p[2], p[1]] : p).forEach(([q, m]) =>
    out.push(...q, ...m, col[0], col[1], layer, col[2]),
  );
};

/**
 * Triangles between the rows of points `rows`, each a closed ring of n (the first and the last may
 * be one point), in `col` on `layer`; wound as the normals face. Triangles of no area are left out.
 */
export const sheet = <T extends Out = number[]>(
  rows: Spot[][],
  col: number[],
  layer: number,
  out: T = [] as number[] as T,
): T => {
  const tri = (...p: Spot[]) => face(out, col, layer, p);
  rows.slice(1).forEach((row, r) => {
    const prev = rows[r];
    const n = Math.max(row.length, prev.length);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b] = [prev[i % prev.length], prev[j % prev.length]];
      const [c, d] = [row[i % row.length], row[j % row.length]];
      tri(a, c, d);
      tri(a, d, b);
    }
  });
  return out;
};

/** A flat quad over the corners `q` (in turn round it), facing `m`, in `col` on `layer`. */
export const quad = (out: Out, q: Vec3[], m: Vec3, col: number[], layer = -1) => {
  const s = q.map(p => [p, m] as Spot);
  face(out, col, layer, [s[0], s[1], s[2]]);
  face(out, col, layer, [s[0], s[2], s[3]]);
};

/**
 * A closed loft: `f(t, s)` the point at the turn t (0 to 1 round) of its ring s (0 to 1 along),
 * `n` points round and the rows at `along`; the ends closed by a point at `ends` (its first and
 * last). Normals by differences, away from the loft's middle line `mid(s)`.
 */
export const loft = (
  f: (t: number, s: number) => Vec3,
  mid: (s: number) => Vec3,
  n: number,
  along: number[],
  ends: [Vec3, Vec3],
  col: number[],
  out: number[] = [],
) => {
  const h = 1e-4;
  const at = (t: number, s: number): Spot => {
    const p = f(t, s);
    let m = unit(
      cross(sub(f(t + h, s), f(t - h, s)), sub(f(t, Math.min(s + h, 1)), f(t, Math.max(s - h, 0)))),
    );
    const o = sub(p, mid(s));
    if (m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0) {
      m = [-m[0], -m[1], -m[2]];
    }
    return [p, m];
  };
  // The end caps are flat: their normal is along the loft, out.
  const cap = (s: number): Spot => {
    const d = unit(sub(mid(s ? 1 : 0), mid(s ? 1 - 0.01 : 0.01)));
    return [ends[s], d];
  };
  const rows = along.map(s => Array.from({ length: n }, (_, i) => at(i / n, s)));
  return sheet([[cap(0)], ...rows, [cap(1)]], col, -1, out);
};

/** The shell's surface grown by `off` at (u, y) (see VISOR), and its normal. */
export const onShell = (u: number, y: number, off: number): Spot => {
  const [A, B, D] = SHELL.r.map(v => v + off);
  const [p, q] = SHELL.e;
  const h = Math.max(1 - Math.abs((y - SHELL.c[1]) / B) ** q, 0) ** (1 / q);
  const a = u / WRAP;
  const pt: Vec3 = [
    SHELL.c[0] + A * h * pow(Math.sin(a), 2 / p),
    y,
    SHELL.c[2] - D * h * pow(Math.cos(a), 2 / p),
  ];
  return [pt, normal(pt, off)];
};

/** Where `pt` on the shell is in (u, y) (see VISOR). */
export const uOf = (pt: Vec3): number => {
  const [A, , D] = SHELL.r;
  const p = SHELL.e[0];
  return (
    WRAP * Math.atan2(pow((pt[0] - SHELL.c[0]) / A, p / 2), pow((SHELL.c[2] - pt[2]) / D, p / 2))
  );
};

/** The visor's band at u: its middle height and half height, its lower edge rising to the sides and in the notch. */
export const band = (u: number): [number, number] => {
  const [n0, n1] = VISOR.notch;
  const a = Math.abs(u);
  // The notch: where the guard comes up into it, between the eyes.
  const up = a < n0 ? 1 : a < n1 ? (1 + Math.cos((Math.PI * (a - n0)) / (n1 - n0))) / 2 : 0;
  // Its lower edge runs straight up to its ends, a V; its upper edge comes down to the middle, a frown.
  const t = Math.min(a / VISOR.r[0], 1);
  const top = VISOR.c[1] + VISOR.r[1] - VISOR.frown * (1 - t);
  const low = VISOR.c[1] - VISOR.r[1] + VISOR.rise * t ** 1.15 + VISOR.up * up;
  return [(top + low) / 2, (top - low) / 2];
};

/** The shell's normal at `pt` (grown by `off`): the gradient of its implicit form. */
export const normal = (pt: Vec3, off = 0): Vec3 => {
  const [A, B, D] = SHELL.r.map(v => v + off);
  const [p, q] = SHELL.e;
  const [x, y, z] = sub(pt, SHELL.c);
  const g = Math.abs(x / A) ** p + Math.abs(z / D) ** p;
  if (g < 1e-12) {
    return [0, Math.sign(y) || 1, 0];
  }
  const k = g ** (q / p - 1);
  return unit([(k * pow(x / A, p - 1)) / A, pow(y / B, q - 1) / B, (k * pow(z / D, p - 1)) / D]);
};

/** The point of the shell at latitude `a` (radians from its equator) and turn `t` (0 the front, 0.25 the right). */
export const shellAt = (a: number, t: number): Vec3 => {
  const [A, B, D] = SHELL.r;
  const [p, q] = SHELL.e;
  const h = Math.abs(Math.cos(a)) ** (2 / q);
  const th = t * TAU;
  return [
    SHELL.c[0] + A * h * pow(Math.sin(th), 2 / p),
    SHELL.c[1] + B * pow(Math.sin(a), 2 / q),
    SHELL.c[2] - D * h * pow(Math.cos(th), 2 / p),
  ];
};

/** The visor's edge, dense, in (u, y), with the length along it up to each point: its points spread evenly by length (edge()). */
const CONTOUR = (() => {
  const n = 4096;
  const pts = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (i / n) * TAU;
    const u = VISOR.c[0] + VISOR.r[0] * pow(Math.cos(a), 2 / CORNER);
    const [m, h] = band(u);
    return [u, m + h * pow(Math.sin(a), 2 / CORNER)];
  });
  const len = [0];
  pts.slice(1).forEach((p, i) => len.push(len[i] + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])));
  return { pts, len };
})();

/** The visor's edge at `t` (0 to 1 round it by length, from the right end), grown out by `w` metres, in (u, y), and its outward direction there. */
export const edge = (t: number, w: number): [number, number, number, number] => {
  const { pts, len } = CONTOUR;
  const at = (f: number): [number, number] => {
    const L = (((f % 1) + 1) % 1) * len[len.length - 1];
    let [lo, hi] = [0, len.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      [lo, hi] = len[m] <= L ? [m, hi] : [lo, m];
    }
    const k = (L - len[lo]) / (len[hi] - len[lo] || 1);
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * k, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * k];
  };
  const [p, a, b] = [at(t), at(t - 1e-3), at(t + 1e-3)];
  const d = unit([b[1] - a[1], -(b[0] - a[0]), 0]);
  return [p[0] + d[0] * w, p[1] + d[1] * w, d[0], d[1]];
};

/** Whether (u, y) is inside the visor's opening shrunk by `k`. */
export const inside = (u: number, y: number, k = 1) => {
  const [m, h] = band(u);
  return (
    Math.abs((u - VISOR.c[0]) / VISOR.r[0]) ** CORNER + Math.abs((y - m) / h) ** CORNER <
    k ** CORNER
  );
};

/** The guard's ring at s (0 its top, 1 the chin), eased between its rows: [y, half width, front, back]. */
export const guardAt = (s: number) => {
  const f = s * (GUARD.length - 1);
  const i = Math.min(Math.floor(f), GUARD.length - 2);
  const k = f - i;
  return GUARD[i].map((v, j) => v + (GUARD[i + 1][j] - v) * k);
};

/** The guard's half width at depth z of its ring [y, front width, back width, front, back]. */
export const wide = ([, wf, wb, front, back]: number[], z: number) =>
  wf + ((wb - wf) * (z - front)) / (back - front);

/** The guard's surface at turn t (0 the front, 0.25 the right) of its ring s. */
export const guard = (t: number, s: number): Vec3 => {
  const g = guardAt(s);
  const [y, , , front, back] = g;
  const [zc, d] = [(front + back) / 2, (back - front) / 2];
  const th = t * TAU;
  const z = zc - d * pow(Math.cos(th), 2 / GUARD_E);
  return [wide(g, z) * pow(Math.sin(th), 2 / GUARD_E), y, z];
};

/** The guard's ring s at height y: its rows are not evenly spaced in y. */
export const guardOf = (y: number) => {
  const i = Math.max(
    GUARD.findIndex((r, k) => k && r[0] <= y),
    1,
  );
  const [a, b] = [GUARD[i - 1][0], GUARD[i][0]];
  return (i - 1 + (a - y) / (a - b)) / (GUARD.length - 1);
};
