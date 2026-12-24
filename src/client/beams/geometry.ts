// The camera-facing shapes the tracer is drawn with: ribbons, discs, the arc's crescent, the spun disc.
import { CUT } from '../../shared/types';
import { STRIDE, cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { room } from '../verts';
import type { Out } from '../verts';
import { DISC_BANK } from './constants';
import { kit } from '../classes/kit';
import { floored } from './floor';

/** A disc's least radius in the pixel mode, as a share of FLOOR's half width: one wider than a pixel has one's middle in it wherever it falls. */
const DISC_FLOOR = 1.5;

/**
 * One bright vertex at `p`, of colour `rgb`, written by index: `push(...)` spread built an array a
 * vertex, most of a Landfall defence's glow garbage (2026-12-24). The same ten numbers as before.
 */
export const vert = (out: Out, p: Vec3, rgb: number[]) => {
  const a = room(out, STRIDE);
  let j = out.length;
  a[j++] = p[0];
  a[j++] = p[1];
  a[j++] = p[2];
  a[j++] = 0;
  a[j++] = 1;
  a[j++] = 0;
  a[j++] = rgb[0];
  a[j++] = rgb[1];
  a[j++] = -2;
  a[j++] = rgb[2];
  out.length = j;
};
/**
 * The armour's disc (discVertices()) at `p` flying along `d`: its face up, banked DISC_BANK toward
 * its right, turned `spin` radians about its face. Lit like the bodies: it is metal, not light.
 */
export const spun = (out: Out, p: Vec3, d: Vec3, spin: number) => {
  const flat = unit([d[0], 0, d[2]]);
  const side = unit(cross(flat, [0, 1, 0]));
  const [cb, sb] = [Math.cos(DISC_BANK), Math.sin(DISC_BANK)];
  const n: Vec3 = [side[0] * sb, cb, side[2] * sb];
  const e = unit(cross(n, side));
  // e, f, n right-handed as the disc's own frame, or its faces would turn inside out.
  const f = cross(n, e);
  const [c, s] = [Math.cos(spin), Math.sin(spin)];
  const x: Vec3 = [0, 1, 2].map(k => e[k] * c + f[k] * s) as Vec3;
  const y: Vec3 = [0, 1, 2].map(k => f[k] * c - e[k] * s) as Vec3;
  const v = kit.hunter.discVertices(1);
  for (let i = 0; i < v.length; i += STRIDE) {
    for (const [o, w] of [
      [i, 1],
      [i + 3, 0],
    ]) {
      out.push(...[0, 1, 2].map(k => w * p[k] + v[o] * x[k] + v[o + 1] * y[k] + v[o + 2] * n[k]));
    }
    out.push(...v.slice(i + 6, i + STRIDE));
  }
};
/**
 * What glows is drawn at its size times this: beyond 5 m it grows with the distance (at most 2.5
 * times), so that it stays a few pixels; nearer it may shrink down to `lo`, so that a ball or a
 * flash at the own muzzle does not fill the view.
 */
export const far = (eye: Vec3, c: Vec3, lo: number) =>
  Math.min(Math.max(Math.hypot(eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]) / 5, lo), 2.5);

/**
 * A flat ribbon along a to b, of half width w at a and wb at b, its width turned across the view
 * from eye and lifted toward it by `lift`; in the pixel mode at least `s` times FLOOR's half width.
 */
export const ribbon = (
  out: Out,
  a: Vec3,
  b: Vec3,
  w: number,
  rgb: number[],
  eye: Vec3,
  lift: number,
  wb = w,
  lo = 1,
  s0 = 1,
) => {
  const d = sub(b, a);
  let s = cross(d, sub(a, eye));
  if (Math.hypot(...s) < 1e-6 * Math.hypot(...d)) {
    s = cross(d, [0, 1, 0]);
  }
  s = unit(s);
  const [p, q, r, t] = (
    [
      [a, w, 1],
      [a, w, -1],
      [b, wb, -1],
      [b, wb, 1],
    ] as [Vec3, number, number][]
  ).map(([c, k, side]) => {
    const to = unit(sub(eye, c));
    // In the pixel mode at least one of its pixels wide (floor.ts), a tapered end too.
    const wide = side * floored(k * far(eye, c, lo), eye, c, s0);
    return c.map((v, i) => v + s[i] * wide + to[i] * lift) as Vec3;
  });
  for (const v of [p, q, r, p, r, t]) {
    vert(out, v, rgb);
  }
};

/** A disc of radius r round c facing the eye, lifted toward it, as a fan of n triangles; in the pixel mode `least` times FLOOR's half width at least. */
export const disc = (
  out: Out,
  c: Vec3,
  r: number,
  rgb: number[],
  eye: Vec3,
  lift = 0,
  n = 8,
  lo = 0.1,
  least = DISC_FLOOR,
) => {
  // Scalar maths into module scratch, each rim point once: it runs many times a frame (paint.ts),
  // and its arrays were a sixth of a Landfall defence's garbage (2026-12-24). The same operations in
  // the same order as sub(), cross() with [0, 1, 0], unit() and the maps it replaced: the vertices
  // are bit-identical (geometry.test.ts).
  const t0 = c[0] - eye[0];
  const t1 = c[1] - eye[1];
  const t2 = c[2] - eye[2];
  // s = unit(cross(to, [0, 1, 0])), u = unit(cross(s, to)).
  let x = t1 * 0 - t2 * 1;
  let y = t2 * 0 - t0 * 0;
  let z = t0 * 1 - t1 * 0;
  let h = Math.hypot(x, y, z) || 1;
  const s0 = x / h;
  const s1 = y / h;
  const s2 = z / h;
  x = s1 * t2 - s2 * t1;
  y = s2 * t0 - s0 * t2;
  z = s0 * t1 - s1 * t0;
  h = Math.hypot(x, y, z) || 1;
  const u0 = x / h;
  const u1 = y / h;
  const u2 = z / h;
  // In the pixel mode at least DISC_FLOOR of its pixels across (floor.ts): a spark or a ball far off.
  const k = floored(r * far(eye, c, lo), eye, c, least);
  h = Math.hypot(t0, t1, t2) || 1;
  const l = DISC_L;
  l[0] = c[0] - (t0 / h) * lift;
  l[1] = c[1] - (t1 / h) * lift;
  l[2] = c[2] - (t2 / h) * lift;
  // The rim points i and i + 1, swapped each triangle so that each is worked out once.
  let a = DISC_A;
  let b = DISC_B;
  for (let i = 0; i < n + 1; i++) {
    x = Math.cos((i * 2 * Math.PI) / n) * k;
    y = Math.sin((i * 2 * Math.PI) / n) * k;
    b[0] = l[0] + s0 * x + u0 * y;
    b[1] = l[1] + s1 * x + u1 * y;
    b[2] = l[2] + s2 * x + u2 * y;
    if (i > 0) {
      vert(out, l, rgb);
      vert(out, a, rgb);
      vert(out, b, rgb);
    }
    const p = a;
    a = b;
    b = p;
  }
};
/** disc()'s scratch: its middle and two rim points, copied out by vert() before the next write. */
const DISC_L: Vec3 = [0, 0, 0];
const DISC_A: Vec3 = [0, 0, 0];
const DISC_B: Vec3 = [0, 0, 0];

/** The arc of energy's crescent: its half span (m), the radians it bends round, its tilt off level, and its glow and core. */
export const [CRESCENT, BOW, TILT] = [0.8, 1.2, 0.6];
export const WAVE: [number, number[]][] = [
  [0.1, [0.15, 0.7, 1.6]],
  [0.035, [1.4, 2.6, 3]],
];

/**
 * An arc of energy at `c` flying along `d`, thrown by the cut `cut`: a crescent across its flight,
 * tilted the way the blade came down (from the top left for ARC_L), bowed out the way the blade
 * went and its tips bent back, thick in the middle, with a fainter one trailing.
 */
export const crescent = (out: Out, c: Vec3, d: Vec3, cut: number, eye: Vec3) => {
  const r = unit(cross(d, [0, 1, 0]));
  const u = cross(r, d);
  const t = cut == CUT.ARC_L ? -TILT : TILT;
  const ax = r.map((v, i) => v * Math.cos(t) + u[i] * Math.sin(t)) as Vec3;
  // Across the flight and square to the span, toward the bottom of the swing.
  const bow = cross(ax, d).map(v => (cut == CUT.ARC_L ? v : -v)) as Vec3;
  const N = 6;
  for (const [back, k] of [
    [0, 1],
    [0.35, 0.55],
  ]) {
    const at = (j: number): Vec3 => {
      const a = (j / N) * BOW;
      return c.map(
        (v, i) =>
          v +
          (ax[i] * Math.sin(a) - bow[i] * (1 - Math.cos(a)) * 0.6) * CRESCENT * k -
          d[i] * ((1 - Math.cos(a)) * CRESCENT * 0.5 + back),
      ) as Vec3;
    };
    for (let j = -N; j < N; j++) {
      const w = (n: number) => 1 - (Math.abs(n) / N) ** 2 * 0.85;
      WAVE.forEach(([h, rgb], i) =>
        ribbon(
          out,
          at(j),
          at(j + 1),
          h * k * w(j),
          rgb.map(v => v * k),
          eye,
          0.02 * i,
          h * k * w(j + 1),
        ),
      );
    }
  }
};
