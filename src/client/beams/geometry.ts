// The camera-facing shapes the tracer is drawn with: ribbons, discs, the arc's crescent, the spun disc.
import { CUT } from '../../shared/types';
import { STRIDE } from '../mesh';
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
  // Scalars and indexed writes, no array (2026-12-24): the same operations in the same order as
  // the unit(), cross() and maps it was written with, so the same vertices (geometry.test.ts).
  // flat = unit([d.x, 0, d.z]), side = unit(cross(flat, [0, 1, 0])).
  let h = Math.hypot(d[0], 0, d[2]) || 1;
  const f0 = d[0] / h;
  const f1 = 0 / h;
  const f2 = d[2] / h;
  let x = f1 * 0 - f2 * 1;
  let y = f2 * 0 - f0 * 0;
  let z = f0 * 1 - f1 * 0;
  h = Math.hypot(x, y, z) || 1;
  const d0 = x / h;
  const d1 = y / h;
  const d2 = z / h;
  const n0 = d0 * BANK_SIN;
  const n1 = BANK_COS;
  const n2 = d2 * BANK_SIN;
  // e = unit(cross(n, side)).
  x = n1 * d2 - n2 * d1;
  y = n2 * d0 - n0 * d2;
  z = n0 * d1 - n1 * d0;
  h = Math.hypot(x, y, z) || 1;
  const e0 = x / h;
  const e1 = y / h;
  const e2 = z / h;
  // e, f, n right-handed as the disc's own frame, or its faces would turn inside out.
  const g0 = n1 * e2 - n2 * e1;
  const g1 = n2 * e0 - n0 * e2;
  const g2 = n0 * e1 - n1 * e0;
  const c = Math.cos(spin);
  const sn = Math.sin(spin);
  const x0 = e0 * c + g0 * sn;
  const x1 = e1 * c + g1 * sn;
  const x2 = e2 * c + g2 * sn;
  const y0 = g0 * c - e0 * sn;
  const y1 = g1 * c - e1 * sn;
  const y2 = g2 * c - e2 * sn;
  const v = kit.hunter.discVertices(1);
  for (let i = 0; i < v.length; i += STRIDE) {
    // The point moved to p (w = 1), then the normal turned only (w = 0), then the rest as it is.
    const end = Math.min(i + STRIDE, v.length);
    const a = room(out, STRIDE);
    let j = out.length;
    for (let o = i, w = 1; o <= i + 3; o += 3, w--) {
      a[j++] = w * p[0] + v[o] * x0 + v[o + 1] * y0 + v[o + 2] * n0;
      a[j++] = w * p[1] + v[o] * x1 + v[o + 1] * y1 + v[o + 2] * n1;
      a[j++] = w * p[2] + v[o] * x2 + v[o + 1] * y2 + v[o + 2] * n2;
    }
    for (let m = i + 6; m < end; m++) {
      a[j++] = v[m];
    }
    out.length = j;
  }
};
/** spun()'s bank, DISC_BANK's cosine and sine. */
const [BANK_COS, BANK_SIN] = [Math.cos(DISC_BANK), Math.sin(DISC_BANK)];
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
  // Scalars into module scratch (2026-12-24): the same operations in the same order as the sub(),
  // cross(), unit() and maps it was written with, so the same vertices (geometry.test.ts).
  const d0 = b[0] - a[0];
  const d1 = b[1] - a[1];
  const d2 = b[2] - a[2];
  const t0 = a[0] - eye[0];
  const t1 = a[1] - eye[1];
  const t2 = a[2] - eye[2];
  // s = cross(d, a - eye), or cross(d, [0, 1, 0]) seen end on.
  let x = d1 * t2 - d2 * t1;
  let y = d2 * t0 - d0 * t2;
  let z = d0 * t1 - d1 * t0;
  if (Math.hypot(x, y, z) < 1e-6 * Math.hypot(d0, d1, d2)) {
    x = d1 * 0 - d2 * 1;
    y = d2 * 0 - d0 * 0;
    z = d0 * 1 - d1 * 0;
  }
  const h = Math.hypot(x, y, z) || 1;
  const s = RIB_S;
  s[0] = x / h;
  s[1] = y / h;
  s[2] = z / h;
  corners(RIB_P, RIB_Q, a, w, eye, lift, lo, s0);
  corners(RIB_T, RIB_R, b, wb, eye, lift, lo, s0);
  vert(out, RIB_P, rgb);
  vert(out, RIB_Q, rgb);
  vert(out, RIB_R, rgb);
  vert(out, RIB_P, rgb);
  vert(out, RIB_R, rgb);
  vert(out, RIB_T, rgb);
};
/** ribbon()'s scratch: its unit width across and its four corners, copied out by vert(). */
const RIB_S: Vec3 = [0, 0, 0];
const RIB_P: Vec3 = [0, 0, 0];
const RIB_Q: Vec3 = [0, 0, 0];
const RIB_R: Vec3 = [0, 0, 0];
const RIB_T: Vec3 = [0, 0, 0];
/** A ribbon's two corners at c into `p` and `q`, of half width k each side of RIB_S, lifted toward the eye. */
const corners = (
  p: Vec3,
  q: Vec3,
  c: Vec3,
  k: number,
  eye: Vec3,
  lift: number,
  lo: number,
  s0: number,
) => {
  const h = Math.hypot(eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]) || 1;
  const l0 = ((eye[0] - c[0]) / h) * lift;
  const l1 = ((eye[1] - c[1]) / h) * lift;
  const l2 = ((eye[2] - c[2]) / h) * lift;
  // In the pixel mode at least one of its pixels wide (floor.ts), a tapered end too.
  const f = floored(k * far(eye, c, lo), eye, c, s0);
  let wide = 1 * f;
  p[0] = c[0] + RIB_S[0] * wide + l0;
  p[1] = c[1] + RIB_S[1] * wide + l1;
  p[2] = c[2] + RIB_S[2] * wide + l2;
  wide = -1 * f;
  q[0] = c[0] + RIB_S[0] * wide + l0;
  q[1] = c[1] + RIB_S[1] * wide + l1;
  q[2] = c[2] + RIB_S[2] * wide + l2;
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
  // Scalars into module scratch (2026-12-24): the same operations in the same order as the cross(),
  // unit() and maps it was written with, each point once, so the same vertices (geometry.test.ts).
  // r = unit(cross(d, [0, 1, 0])), u = cross(r, d).
  let x = d[1] * 0 - d[2] * 1;
  let y = d[2] * 0 - d[0] * 0;
  let z = d[0] * 1 - d[1] * 0;
  const h = Math.hypot(x, y, z) || 1;
  const r0 = x / h;
  const r1 = y / h;
  const r2 = z / h;
  const u0 = r1 * d[2] - r2 * d[1];
  const u1 = r2 * d[0] - r0 * d[2];
  const u2 = r0 * d[1] - r1 * d[0];
  const t = cut == CUT.ARC_L ? -TILT : TILT;
  const ct = Math.cos(t);
  const st = Math.sin(t);
  const ax = ARC_AX;
  ax[0] = r0 * ct + u0 * st;
  ax[1] = r1 * ct + u1 * st;
  ax[2] = r2 * ct + u2 * st;
  // Across the flight and square to the span, toward the bottom of the swing: cross(ax, d).
  x = ax[1] * d[2] - ax[2] * d[1];
  y = ax[2] * d[0] - ax[0] * d[2];
  z = ax[0] * d[1] - ax[1] * d[0];
  const bow = ARC_BOW;
  bow[0] = cut == CUT.ARC_L ? x : -x;
  bow[1] = cut == CUT.ARC_L ? y : -y;
  bow[2] = cut == CUT.ARC_L ? z : -z;
  const N = 6;
  for (let pass = 0; pass < 2; pass++) {
    const back = pass ? 0.35 : 0;
    const k = pass ? 0.55 : 1;
    let a = ARC_A;
    let b = ARC_B;
    arcAt(a, -N, N, c, d, k, back);
    for (let j = -N; j < N; j++) {
      arcAt(b, j + 1, N, c, d, k, back);
      for (let i = 0; i < WAVE.length; i++) {
        const hw = WAVE[i][0];
        const rgb = WAVE[i][1];
        const tint = ARC_RGB;
        tint[0] = rgb[0] * k;
        tint[1] = rgb[1] * k;
        tint[2] = rgb[2] * k;
        ribbon(out, a, b, hw * k * arcW(j, N), tint, eye, 0.02 * i, hw * k * arcW(j + 1, N));
      }
      const p = a;
      a = b;
      b = p;
    }
  }
};
/** The crescent's thickness at its point n of N a side: 1 in the middle, 0.15 at its tips. */
const arcW = (n: number, N: number) => 1 - (Math.abs(n) / N) ** 2 * 0.85;
/** The crescent's point j into `p`, for its span ARC_AX and bow ARC_BOW, its size k, `back` behind c. */
const arcAt = (p: Vec3, j: number, N: number, c: Vec3, d: Vec3, k: number, back: number) => {
  const a = (j / N) * BOW;
  for (let i = 0; i < 3; i++) {
    p[i] =
      c[i] +
      (ARC_AX[i] * Math.sin(a) - ARC_BOW[i] * (1 - Math.cos(a)) * 0.6) * CRESCENT * k -
      d[i] * ((1 - Math.cos(a)) * CRESCENT * 0.5 + back);
  }
};
/** crescent()'s scratch: its span, its bow, two points along it and a ribbon's colour. */
const ARC_AX: Vec3 = [0, 0, 0];
const ARC_BOW: Vec3 = [0, 0, 0];
const ARC_A: Vec3 = [0, 0, 0];
const ARC_B: Vec3 = [0, 0, 0];
const ARC_RGB = [0, 0, 0];
