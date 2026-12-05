// The flak shotgun's scroll engraving: thin dark lines cut into the bosses behind the barrels, at the close level only.
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { BARREL_X, BARREL_Z, BOSS } from './constants';
import { engrave } from './paint';
import { B, at, cross, quad } from './shape';

/** How wide a line is cut, and how far it stands off the steel so that it never flickers into it. */
const [WIDE, LIFT] = [0.0005, 0.00018];
/** A piece of line longer than this is a quad; a shorter one, a single triangle (see lines()). */
const LONG = 0.003;

/** A surface the lines are cut in: its point at (Blender y, `v` up it from its middle) and its normal there. */
interface Surface {
  on: (y: number, v: number) => Vec3;
  normal: (y: number, v: number) => Vec3;
}

/** The boss on the side `s`: its dome round the point that faces back, up and out, `y` and `v` metres over it. */
const boss = (s: number): Surface => {
  const { r, y: y0, l } = BOSS;
  // Toward the middle of the engraving, and the way its `y` (forward and up) and `v` (inward) go.
  const d = unit([s * 0.52, 0.6, 0.62]);
  const t = unit(cross([0, 1, 0], d));
  const u = cross(d, t);
  const dir = (y: number, v: number) => unit(at(d, [t, y / r], [u, v / r]));
  return {
    on: (y, v) => {
      const [a, b, c] = dir(y, v);
      const k = r + LIFT;
      const p = B(s * BARREL_X, -y0, BARREL_Z);
      return [p[0] + a * k, p[1] + b * k, p[2] + c * (l + LIFT)];
    },
    normal: (y, v) => {
      const [a, b, c] = dir(y, v);
      return unit([a / r, b / r, c / l]);
    },
  };
};

/** One triangle facing `n`, painted. */
const tri = (out: Out, t: Vec3[], n: Vec3) => {
  const f = cross(
    [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]],
    [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]],
  );
  for (const p of f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0 ? [t[0], t[2], t[1]] : t) {
    out.push(...p, ...n, ...engrave(p, n));
  }
};

/**
 * Lines cut in `S`: each a polyline of [y, v]. A long piece is a thin quad;
 * the short pieces of a curve are a single triangle each, wide at one end and pointed at the other,
 * the wide end alternating: half the vertices, and at a width of a pixel or two the eye sees a
 * line, a little beaded, as a burin's cut is.
 */
const lines = (out: Out, S: Surface, polys: number[][][]) => {
  for (const pl of polys) {
    for (let i = 1; i < pl.length; i++) {
      const [[y0, v0], [y1, v1]] = [pl[i - 1], pl[i]];
      const l = Math.hypot(y1 - y0, v1 - v0) || 1;
      const [dy, dv] = [((v0 - v1) / l) * (WIDE / 2), ((y1 - y0) / l) * (WIDE / 2)];
      const n = S.normal((y0 + y1) / 2, (v0 + v1) / 2);
      if (l > LONG) {
        quad(
          out,
          [
            S.on(y0 - dy, v0 - dv),
            S.on(y1 - dy, v1 - dv),
            S.on(y1 + dy, v1 + dv),
            S.on(y0 + dy, v0 + dv),
          ],
          n,
          engrave,
        );
      } else {
        const [w, p] =
          i % 2
            ? [
                [y0, v0],
                [y1, v1],
              ]
            : [
                [y1, v1],
                [y0, v0],
              ];
        tri(out, [S.on(w[0] - dy, w[1] - dv), S.on(w[0] + dy, w[1] + dv), S.on(p[0], p[1])], n);
      }
    }
  }
};

/** Leaves cut in `S`: each four points [y, v] round it, base, side, tip, side, filled dark. */
const leaves = (out: Out, S: Surface, ls: number[][][]) => {
  for (const l of ls) {
    quad(
      out,
      l.map(([y, v]) => S.on(y, v)),
      S.normal(l[2][0], l[2][1]),
      engrave,
    );
  }
};

/** A spiral from `r0` to `r1` about (y, v), from the angle `a0`, `turns` round in `k` pieces, turning by `dir`. */
const spiral = (
  y: number,
  v: number,
  r0: number,
  r1: number,
  a0: number,
  turns: number,
  k: number,
  dir = 1,
) =>
  Array.from({ length: k + 1 }, (_, j) => {
    const t = j / k;
    const [a, r] = [a0 + dir * t * turns * Math.PI * 2, r0 + (r1 - r0) * t];
    return [y + r * Math.cos(a), v + r * Math.sin(a)];
  });

/** A leaf from `at` toward the angle `a`, `l` long and `w` wide. */
const leaf = ([y, v]: number[], a: number, l: number, w: number) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const p = (u: number, x: number) => [y + c * u - s * x, v + s * u + c * x];
  return [p(0, 0), p(l * 0.45, w / 2), p(l, 0), p(l * 0.45, -w / 2)];
};

/**
 * A boss's engraving: a ring round its face, and in it a pair of C-scrolls back to back, a
 * smaller curl over and under each, and leaves between.
 */
const bossScroll = (out: Out, S: Surface) => {
  const ring = (r: number) => spiral(0, 0, r, r, 0, 1, 22);
  const curls: number[][][] = [];
  const cut: number[][][] = [];
  for (const d of [-1, 1]) {
    curls.push(spiral(d * 0.0054, 0, 0.0046, 0.0008, d > 0 ? Math.PI : 0, 1.7, 15, d));
    for (const e of [-1, 1]) {
      curls.push(spiral(d * 0.0032, e * 0.0078, 0.0026, 0.0005, -e * 1.57, 1.3, 8, d * e));
    }
    cut.push(leaf([0, d * 0.0015], d * 1.57, 0.0065, 0.0024));
    cut.push(leaf([d * 0.0088, d * 0.005], d > 0 ? 2.3 : -0.84, 0.0042, 0.0017));
  }
  lines(out, S, [ring(0.0132), ...curls]);
  leaves(out, S, cut);
};

/** The engraving of the two bosses. */
export const engraving = (out: Out) => {
  for (const s of [-1, 1]) {
    bossScroll(out, boss(s));
  }
};
