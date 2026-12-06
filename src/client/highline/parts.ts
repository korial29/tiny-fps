// The steelwork's pieces, in the vertex format of mesh.ts with a map texture (u, v in metres, the
// layer, the light): plain boxes, I-beams and bars between two points. Drawn only.
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';

export type Out = number[];

/** The light of structural steel: palette index 0 (white), dimmed to a dark grey steel. */
export const DARK = 0.5;
/** The light of a bright galvanised fitting. */
export const BRIGHT = 0.85;

/** Pushes the axis box min..max, six faces with level()'s world-metre texture coordinates. */
export const cube = (out: Out, min: Vec3, max: Vec3, light = DARK, tex: number = TEX.STEEL) => {
  for (let a = 0; a < 3; a++) {
    const [p, q] = [(a + 1) % 3, (a + 2) % 3];
    const [du, dv] = a == 0 ? [2, 1] : a == 1 ? [0, 2] : [0, 1];
    for (const up of [0, 1]) {
      const n: Vec3 = [0, 0, 0];
      n[a] = up ? 1 : -1;
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const v: Vec3 = [0, 0, 0];
        [v[a], v[p], v[q]] = [(up ? max : min)[a], (i ? max : min)[p], (j ? max : min)[q]];
        out.push(...v, ...n, v[du], v[dv], tex, light);
      }
    }
  }
};

/**
 * An I-beam along axis `along` (0 for x, 2 for z) from `s0` to `s1`, its top at y, `w` wide and
 * `h` deep, centred on `at` across: two flanges and a web.
 */
export const ibeam = (
  out: Out,
  along: 0 | 2,
  s0: number,
  s1: number,
  at: number,
  y: number,
  w: number,
  h: number,
  light = DARK,
) => {
  const f = Math.max(0.03, h * 0.12);
  const box = (lo: number, hi: number, y0: number, y1: number) => {
    const min: Vec3 = along == 0 ? [s0, y0, at + lo] : [at + lo, y0, s0];
    const max: Vec3 = along == 0 ? [s1, y1, at + hi] : [at + hi, y1, s1];
    cube(out, min, max, light);
  };
  box(-w / 2, w / 2, y - f, y);
  box(-w * 0.12, w * 0.12, y - h + f, y - f);
  box(-w / 2, w / 2, y - h, y - h + f);
};

/**
 * An I-beam column from y0 up to y1 at (x, z), `w` square: its flanges face x, so a runner coming
 * along z sees the I; a base plate on what it stands on and a cap plate under what it carries.
 */
export const column = (
  out: Out,
  x: number,
  z: number,
  y0: number,
  y1: number,
  w: number,
  light = DARK,
) => {
  const [h, f, t] = [w / 2, Math.max(0.025, w * 0.1), 0.03];
  for (const s of [-1, 1]) {
    const [a, b] = [x + s * h, x + s * (h - f)];
    cube(out, [Math.min(a, b), y0 + t, z - h], [Math.max(a, b), y1 - t, z + h], light);
  }
  cube(out, [x - h + f, y0 + t, z - w * 0.06], [x + h - f, y1 - t, z + w * 0.06], light);
  cube(out, [x - h - 0.1, y0, z - h - 0.1], [x + h + 0.1, y0 + t, z + h + 0.1], light);
  cube(out, [x - h - 0.05, y1 - t, z - h - 0.05], [x + h + 0.05, y1, z + h + 0.05], light);
};

/**
 * A bar of square section `k` from a to b (a strut, a rod, a cable): four sides and two ends, its
 * sides turned square to `side` as near as they can. Texture u runs along it.
 */
export const bar = (
  out: Out,
  a: Vec3,
  b: Vec3,
  k: number,
  light = DARK,
  side: Vec3 = [0, 1, 0],
) => {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  if (l < 1e-6) {
    return;
  }
  const t = d.map(v => v / l) as Vec3;
  const cross = (p: Vec3, q: Vec3): Vec3 => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const norm = (v: Vec3): Vec3 => {
    const m = Math.hypot(...v) || 1;
    return v.map(x => x / m) as Vec3;
  };
  let s = cross(t, side);
  if (Math.hypot(...s) < 1e-3) {
    s = cross(t, [1, 0, 0]);
  }
  s = norm(s);
  const r = norm(cross(s, t));
  const h = k / 2;
  const at = (p: Vec3, i: number, j: number): Vec3 =>
    [0, 1, 2].map(c => p[c] + s[c] * i * h + r[c] * j * h) as Vec3;
  const ring: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (let e = 0; e < 4; e++) {
    const [i0, j0] = ring[e];
    const [i1, j1] = ring[(e + 1) % 4];
    const n = norm([0, 1, 2].map(c => s[c] * (i0 + i1) + r[c] * (j0 + j1)) as Vec3);
    const q: [Vec3, number, number][] = [
      [at(a, i0, j0), 0, 0],
      [at(b, i0, j0), l, 0],
      [at(b, i1, j1), l, k],
      [at(a, i1, j1), 0, k],
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      out.push(...q[i][0], ...n, q[i][1], q[i][2], TEX.STEEL, light);
    }
  }
  for (const [p, sign] of [
    [a, -1],
    [b, 1],
  ] as [Vec3, number][]) {
    const n = t.map(v => v * sign) as Vec3;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y] = ring[i];
      out.push(...at(p, x, y), ...n, x * h, y * h, TEX.STEEL, light);
    }
  }
};

/** Pushes the flat quad a b c d (in order round it), seen from both sides, steel textured in metres along a to b. */
export const plate = (
  out: Out,
  a: Vec3,
  b: Vec3,
  c: Vec3,
  d: Vec3,
  light = DARK,
  tex: number = TEX.STEEL,
) => {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = Math.hypot(...n) || 1;
  const [le, lf] = [Math.hypot(...e), Math.hypot(...f)];
  const c4: [Vec3, number, number][] = [
    [a, 0, 0],
    [b, le, 0],
    [c, le, lf],
    [d, 0, lf],
  ];
  for (const i of [0, 1, 2, 0, 2, 3]) {
    out.push(...c4[i][0], ...n.map(v => v / l), c4[i][1], c4[i][2], tex, light);
  }
};

/**
 * A drum of `sides` flat sides round (x, z), radius r, from y0 to y1, with a flat lid: a water
 * tank, a fan's housing. Texture u runs round it in metres.
 */
export const drum = (
  out: Out,
  x: number,
  z: number,
  r: number,
  y0: number,
  y1: number,
  sides = 8,
  light = DARK,
  tex: number = TEX.STEEL,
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
    const c: [Vec3, number, number][] = [
      [[p[0], y0, p[1]], k * edge, y0],
      [[q[0], y0, q[1]], (k + 1) * edge, y0],
      [[q[0], y1, q[1]], (k + 1) * edge, y1],
      [[p[0], y1, p[1]], k * edge, y1],
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      out.push(...c[i][0], ...n, c[i][1], c[i][2], tex, light);
    }
    for (const [v, w] of [
      [x, z],
      [p[0], p[1]],
      [q[0], q[1]],
    ]) {
      out.push(v, y1, w, 0, 1, 0, v, w, tex, light);
    }
  }
};

/** The map is 240 m long: a point at z has its twin at ZED - z (map.ts flip()). */
export const ZED = 240;

/** The twin of the vertices `v` across the centre line z = ZED / 2: z and the normal's z turned over. */
export const mirror = (v: number[]): number[] => {
  const out = v.slice();
  for (let i = 0; i < out.length; i += STRIDE) {
    out[i + 2] = ZED - out[i + 2];
    out[i + 5] = -out[i + 5];
  }
  return out;
};
