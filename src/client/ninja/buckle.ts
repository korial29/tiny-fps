// The steel buckle at the front of the ninja's sash (the user, 2026-12-06: a small steel buckle or
// clasp at the front): a frame with rounded corners and a bar down its middle, each bar round across
// as a rolled rim, in the shoulder pads' forged steel and lighter at its crest as their lames.
// Bent round the waist as the sash is, carried by the pelvis as the throwing blades are (sash.ts).
import { PAD } from '../armor/regions/colours';
import { FORGED, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { RIM } from './pads';
import { KUNAI, SASH_Y } from './sash';

/**
 * The buckle: its half width and half height (m), its corners' radius, its bars' width and how high
 * they stand, its middle bar's width, how far off the waist (KUNAI's) the sash's face is, and how
 * far into it the bars' feet sink.
 */
export const BUCKLE = {
  w: 0.027,
  h: 0.021,
  round: 0.008,
  bar: 0.0065,
  high: 0.0042,
  mid: 0.0045,
  off: 0.019,
  sink: 0.0008,
};
/** Its shades of PAD: a bar's foot and its crest. */
const [FOOT, CREST] = [1.25, RIM];

/** The pelvis' height at rest. */
const PELVIS_Y = solve(rest()).pos[J.PELVIS][1];

/** The sash's face on build `b` at `x` across and `y` up (the pelvis' frame), `h` out of it: the point and the way out. */
const onSash = (b: number, x: number, y: number, h: number): [Vec3, Vec3] => {
  const [rx, rz] = [KUNAI.wide + BUCKLE.off, KUNAI.deep[b] + BUCKLE.off];
  const a = Math.asin(Math.max(-1, Math.min(1, x / rx)));
  const n = [Math.sin(a) / rx, 0, -Math.cos(a) / rz];
  const k = Math.hypot(...n);
  const o: Vec3 = [n[0] / k, 0, n[2] / k];
  return [[rx * Math.sin(a) + o[0] * h, y + SASH_Y - PELVIS_Y, -rz * Math.cos(a) + o[2] * h], o];
};

/** A bar's section across: [share of its half width, share of its height] round a half circle. */
const section = (steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * Math.PI;
    return [-Math.cos(t), Math.sin(t)];
  });

const made: number[][] = [];

/** The buckle at rest on build `b`'s pelvis: STRIDE vertices, finer `fine`. */
const make = (b: number, fine: boolean) => {
  const out: number[] = [];
  const sec = section(fine ? 6 : 3);
  const push = (p: Vec3, n: Vec3, s: number) =>
    out.push(...p, ...n, PAD[0] * s, PAD[1] * s, FORGED, PAD[2] * s);
  /** A bar along the 2D path `pts` (x, y each, with the way across it out), `w` wide. */
  const bar = (pts: [number, number, number, number][], w: number, closed: boolean) => {
    const ring = pts.map(([x, y, ox, oy]) =>
      sec.map(([c, h]): [Vec3, Vec3, number] => {
        const [p, o] = onSash(
          b,
          x + ox * c * (w / 2),
          y + oy * c * (w / 2),
          h * BUCKLE.high - BUCKLE.sink,
        );
        // Round across: its normal off the half circle's, the way across and out.
        const [nc, nh] = [c / (w / 2), h / BUCKLE.high];
        const across: Vec3 = [ox, oy, 0];
        const n = [0, 1, 2].map(i => across[i] * nc + o[i] * nh) as Vec3;
        const k = Math.hypot(...n) || 1;
        return [p, [n[0] / k, n[1] / k, n[2] / k], FOOT + (CREST - FOOT) * h];
      }),
    );
    for (let i = 0; i + 1 < ring.length + (closed ? 1 : 0); i++) {
      const [r0, r1] = [ring[i], ring[(i + 1) % ring.length]];
      for (let k = 0; k + 1 < sec.length; k++) {
        const q = [r0[k], r1[k], r1[k + 1], r0[k + 1]];
        // Wound to face its normals.
        const [a, c, d] = [q[0][0], q[1][0], q[2][0]];
        const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        const m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const flip = m[0] * q[0][1][0] + m[1] * q[0][1][1] + m[2] * q[0][1][2] < 0;
        (flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).forEach(j => push(...q[j]));
      }
    }
  };
  // The frame: round its rounded rectangle, the way across pointing out of it.
  const { w, h, round, bar: bw, mid } = BUCKLE;
  const [cx, cy, r] = [w - round, h - round, round - bw / 2];
  const steps = fine ? 6 : 2;
  const frame: [number, number, number, number][] = [];
  [
    [cx, cy, 0],
    [-cx, cy, 1],
    [-cx, -cy, 2],
    [cx, -cy, 3],
  ].forEach(([x, y, q]) => {
    for (let i = 0; i <= steps; i++) {
      const a = ((q + i / steps) * Math.PI) / 2;
      frame.push([x + r * Math.cos(a), y + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  });
  bar(frame, bw, true);
  // The bar down its middle, its ends into the frame.
  const inner = h - bw / 2;
  bar(
    [-inner, 0, inner].map((y): [number, number, number, number] => [0, y, 1, 0]),
    mid,
    false,
  );
  return out;
};

/** Appends the buckle for build `b`'s pelvis at `at` turned by `q`; finer `fine` (close up). */
export const buckle = (out: Out, at: Vec3, q: Quat, b: number, fine: boolean) => {
  const m = (made[b * 2 + +fine] ??= make(b, fine));
  place(out, m, at, [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, -1])], [0, 0, 0], 1);
};
