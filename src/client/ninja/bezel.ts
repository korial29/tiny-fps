// The face guard's steel edging, close up only (mask.ts; the user, 2026-12-06: a crisper bevelled
// rim and two small rivets): a rolled bead along the shell's outline, lighter at its roll as the
// breastplate's rim (armor/rim.ts, whose profile it takes, smaller) and the shoulder pads' lames,
// and a domed rivet at each temple point. Built on the guard's surface handed in, so it follows
// whatever shape mask.ts gives the shell.
import { RIVET, ROWS } from '../armor/lip';
import type { Vec3 } from '../mesh';
import { RIM } from './pads';

/** The bead: how far in from the shell's edge it reaches and how high it stands (m): the breastplate's lip, smaller. */
export const BEAD = { w: 0.0042, h: 0.0011 };
/** The temple rivets: where on the shell (its x across, -1 to 1, and v down it) and their size to the breastplate's. */
export const STUD = { x: 0.9, v: 0.06, k: 0.75 };
/** Shades of the edging, as shares of the shell's colour: the bead's crest, its inner band, the rivets' rim and crown. */
export const EDGING = [RIM * 0.92, 0.7, RIM * 1.05, RIM * 1.2];

const sub = (p: Vec3, q: Vec3): Vec3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const add = (p: Vec3, q: Vec3, k = 1): Vec3 => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const unit = (m: Vec3): Vec3 => {
  const l = Math.hypot(...m) || 1;
  return [m[0] / l, m[1] / l, m[2] / l];
};
const cross = (u: Vec3, v: Vec3): Vec3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];
const dot = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

/**
 * Lays the edging on the guard: `shell(off)(u, v)` its outer face `off` further out (u across 0 to
 * 1, v down 0 to 1), `mid` a point inside the head, `quad` mask.ts's (corners, normals, shade code);
 * `cols` and `rows` the shell's pieces across and down; each shade handed to `quad` is `lit` plus
 * the share of the shell's colour.
 */
export const bezel = (
  shell: (off: number) => (u: number, v: number) => Vec3,
  mid: Vec3,
  quad: (p: Vec3[], n: Vec3[], shade: number) => void,
  cols: number,
  rows: number,
  lit: number,
) => {
  const f = shell(0);
  const e = 1e-4;
  /** The face's normal at (u, v), out of the head. */
  const normal = (u: number, v: number): Vec3 => {
    const n = unit(cross(sub(f(u + e, v), f(u - e, v)), sub(f(u, v + e), f(u, v - e))));
    return dot(n, sub(f(u, v), mid)) < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  /**
   * Each edge: its point at `s` along it and `w` (param units) in from it, and its param length
   * per metre in from it there. The sides run the full height, the top and bottom across.
   */
  const edges: [(s: number, w: number) => [number, number], boolean][] = [
    [(s, w) => [s, w], false],
    [(s, w) => [s, 1 - w], false],
    [(s, w) => [w, s], true],
    [(s, w) => [1 - w, s], true],
  ];
  for (const [at, side] of edges) {
    const n = side ? rows * 2 : cols;
    for (let i = 0; i < n; i++) {
      const strip = [i / n, (i + 1) / n].map(s => {
        const [u, v] = at(s, 0);
        const [u1, v1] = at(s, e);
        // How far in the param one metre in is, there.
        const step = e / Math.hypot(...sub(f(u1, v1), f(u, v)));
        const inw = unit(sub(f(u1, v1), f(u, v)));
        return ROWS.map(([share, h, tan]): [Vec3, Vec3] => {
          const [a, b] = at(s, share * BEAD.w * step);
          const nf = normal(a, b);
          return [shell(h * BEAD.h)(a, b), unit(add(nf, inw, -tan))];
        });
      });
      for (let k = 0; k + 1 < ROWS.length; k++) {
        const [p, q] = strip;
        quad(
          [p[k][0], q[k][0], q[k + 1][0], p[k + 1][0]],
          [p[k][1], q[k][1], q[k + 1][1], p[k + 1][1]],
          lit + EDGING[k],
        );
      }
    }
  }
  // A domed rivet at each temple point, as the breastplate's.
  const [r, h] = [RIVET.r * STUD.k, RIVET.h * STUD.k];
  for (const x of [-STUD.x, STUD.x]) {
    const [u, v] = [(1 + x) / 2, STUD.v];
    const [c, n] = [f(u, v), normal(u, v)];
    const ax = unit(sub(f(u + e, v), f(u - e, v)));
    const ay = cross(n, ax);
    const ring = (rr: number, hh: number, tilt: number) =>
      Array.from({ length: RIVET.sides + 1 }, (_, j): [Vec3, Vec3] => {
        const a = (j / RIVET.sides) * Math.PI * 2;
        const d = add(ax.map(q => q * Math.cos(a)) as Vec3, ay, Math.sin(a));
        return [add(add(c, d, rr), n, hh - 0.0003), unit(add(n, d, tilt))];
      });
    const rings = [ring(r, 0, 1.3), ring(r * 0.6, h * 0.78, 0.7), ring(0, h, 0)];
    for (let k = 0; k + 1 < rings.length; k++) {
      for (let j = 0; j < RIVET.sides; j++) {
        const [a, b, cc, d] = [rings[k][j], rings[k][j + 1], rings[k + 1][j + 1], rings[k + 1][j]];
        quad([a[0], b[0], cc[0], d[0]], [a[1], b[1], cc[1], d[1]], lit + EDGING[2 + k]);
      }
    }
  }
};
