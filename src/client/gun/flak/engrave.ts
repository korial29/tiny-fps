// The flak shotgun's scroll engraving: thin dark lines cut into the barrels' flanks, the fences and the action's sides, at the close level only.
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { ACTION, BARREL_R, BARREL_X, BARREL_Z } from './constants';
import { engrave } from './paint';
import { B, cross, quad } from './shape';

/** How wide a line is cut, and how far it stands off the steel so that it never flickers into it. */
const [WIDE, LIFT] = [0.0005, 0.00018];
/** A piece of line longer than this is a quad; a shorter one, a single triangle (see lines()). */
const LONG = 0.003;

/** A surface the lines are cut in: its point at (Blender y, `v` up it from its middle) and its normal there. */
interface Surface {
  on: (y: number, v: number) => Vec3;
  normal: (y: number, v: number) => Vec3;
}

/** The outer flank of the tube (a barrel, or a fence carrying it on) on the side `s`. */
const flank = (s: number): Surface => {
  const r = BARREL_R + LIFT;
  return {
    on: (y, v) => B(s * (BARREL_X + r * Math.cos(v / r)), y, BARREL_Z + r * Math.sin(v / r)),
    normal: (_, v) => [s * Math.cos(v / r), Math.sin(v / r), 0],
  };
};

/** The action's side on the side `s`: its squircle section's half width at `v` over its middle. */
const side = (s: number): Surface => {
  const { z, a, b, e } = ACTION;
  const x = (v: number) => {
    const sn = Math.min(Math.abs(v / b) ** (1 / e), 1);
    return a * Math.sqrt(1 - sn * sn) ** e;
  };
  return {
    on: (y, v) => B(s * (x(v) + LIFT), y, z + v),
    normal: (_, v) => unit([s, -(x(v + 0.0005) - x(v - 0.0005)) / 0.001, 0]),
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
 * Lines cut in `S`: each a polyline of [y, v]. A long straight piece (a border) is a thin quad;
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

/** A fine double border: two rectangles from y0 to y1 and `h` up and down, the inner `gap` in. */
const border = (y0: number, y1: number, h: number, gap: number): number[][][] =>
  [0, gap].flatMap(g => [
    [
      [y0 + g, h - g],
      [y1 - g, h - g],
    ],
    [
      [y0 + g, g - h],
      [y1 - g, g - h],
    ],
    [
      [y0 + g, g - h],
      [y0 + g, h - g],
    ],
    [
      [y1 - g, g - h],
      [y1 - g, h - g],
    ],
  ]);

/** The panel on each barrel's flank (Blender y from, to) and the half height of its outer border. */
const PANEL = [0.028, 0.218];
const BORDER = 0.0102;

/**
 * The barrels' engraving (the user: a rich hunting gun's scroll, fine and legible): a panel on
 * each barrel's outer flank from the action to the first collar in a fine double border, filled by
 * a vine waving along it. Off each crest the vine rolls on into a C-scroll up to the border; off
 * each crossing of the middle a smaller tendril curls the other way; leaves sprout along it, one
 * back from each crossing and one out of the foot of each scroll.
 */
const barrelScroll = (out: Out, S: Surface) => {
  const [y0, y1] = PANEL;
  const [s0, s1, A, waves] = [y0 + 0.006, y1 - 0.006, 0.0013, 3];
  const k = (s1 - s0) / waves;
  // Eight points a wave, so that each crest and each crossing is one of them.
  const stem = Array.from({ length: waves * 8 + 1 }, (_, j) => {
    const y = s0 + ((s1 - s0) * j) / (waves * 8);
    return [y, A * Math.sin(((y - s0) / k) * Math.PI * 2)];
  });
  const curls: number[][][] = [];
  const cut: number[][][] = [];
  for (let c = 0; c < waves * 2; c++) {
    const u = c % 2 ? -1 : 1;
    const y = s0 + k * (c / 2 + 0.25);
    const r = 0.0035;
    // The C-scroll: from the crest, forward, round toward the border and in, a turn and a half.
    curls.push(spiral(y, u * (A + r), r, r * 0.12, -u * Math.PI * 0.5, 1.5, 9, u));
    // The tendril: from the next crossing, back and toward the other border, smaller.
    const yc = y + k / 4;
    const t = 0.0019;
    curls.push(spiral(yc - t * 0.4, -u * t, t, t * 0.15, u * Math.PI * 0.35, 1.25, 6, u));
    cut.push(leaf([yc, 0], Math.PI - u * 0.5, 0.0058, 0.0021));
    cut.push(leaf([y - 0.0012, u * A * 0.7], u * 0.55 + Math.PI, 0.0045, 0.0017));
  }
  lines(out, S, [...border(y0, y1, BORDER, 0.0014), stem, ...curls]);
  leaves(out, S, cut);
};

/**
 * The fences' engraving: on each fence's outer flank a C-scroll of a turn and a half opening
 * forward, a smaller curl under it turning the other way, a tendril off its foot, and two leaves.
 */
const fenceScroll = (out: Out, S: Surface) => {
  lines(out, S, [
    spiral(-0.0135, 0.0015, 0.0075, 0.0012, Math.PI * 0.7, 1.45, 12),
    spiral(-0.0222, -0.0074, 0.0028, 0.0006, 0, 1.2, 6, -1),
    spiral(-0.0065, -0.0068, 0.002, 0.0004, Math.PI, 1.1, 6),
  ]);
  leaves(out, S, [
    leaf([-0.0182, 0.0066], 2.6, 0.006, 0.0022),
    leaf([-0.009, -0.0045], -0.4, 0.0048, 0.0018),
  ]);
};

/**
 * The action's sides: a panel in a fine double border with rounded-off corners, two C-scrolls
 * facing each other across a short stem, each with a tendril curling out of it and a leaf, and a
 * small curl in each corner.
 */
const actionScroll = (out: Out, S: Surface) => {
  const { y } = ACTION;
  const [y0, y1, h] = [y - 0.025, y + 0.025, 0.0115];
  const cut: number[][][] = [];
  const curls: number[][][] = [];
  for (const d of [-1, 1]) {
    const c = y + d * 0.0115;
    // Each scroll from the stem's end out toward its end of the panel and round, inward.
    curls.push(spiral(c + d * 0.002, 0, 0.0072, 0.0009, d > 0 ? Math.PI : 0, 1.45, 18, d));
    curls.push(spiral(c - d * 0.0035, -d * 0.0075, 0.0018, 0.0003, d * 1.2, 1.1, 6, -d));
    cut.push(leaf([y - d * 0.0035, 0], d > 0 ? 1.1 : Math.PI + 1.1, 0.0055, 0.002));
    cut.push(leaf([c + d * 0.0105, -d * 0.006], d > 0 ? -0.9 : Math.PI - 0.9, 0.0042, 0.0016));
    for (const e of [-1, 1]) {
      curls.push(
        spiral(
          c + d * 0.0108,
          e * 0.0078,
          0.0016,
          0.0003,
          e > 0 ? -Math.PI / 2 : Math.PI / 2,
          0.9,
          5,
          d * e,
        ),
      );
    }
  }
  lines(out, S, [
    ...border(y0, y1, h, 0.0013),
    [
      [y - 0.0063, 0],
      [y + 0.0063, 0],
    ],
    ...curls,
  ]);
  leaves(out, S, cut);
};

/** The engraving of the barrels, the fences or the action's sides, on both sides. */
export const engraving = (out: Out, part: 'barrels' | 'fences' | 'action') => {
  for (const s of [-1, 1]) {
    if (part == 'barrels') {
      barrelScroll(out, flank(s));
    } else if (part == 'fences') {
      fenceScroll(out, flank(s));
    } else {
      actionScroll(out, side(s));
    }
  }
};
