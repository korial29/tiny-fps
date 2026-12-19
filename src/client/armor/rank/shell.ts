// The combat helmet's surface, which its pieces (helmet.ts, guard.ts) are laid on: the dome's
// outline (HELMET), the band's lower edge (EDGE) and its seam with the dome (BAND), in the head
// joint's frame (metres, -z the front), turns `a` in radians from the front, + to the right.
import { cross, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { pow } from '../../helmet/maths';
import { ease, span } from '../../shape/ease';
import { BAND, EDGE, HELMET } from './data';

/** The crown's height over the head joint. */
export const TOP = HELMET.c[1] + HELMET.r[1];

/** The turn `a` folded to 0 (the front) to pi (the back). */
export const fold = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** The band's lower edge at the turn `a` (radians from the front, + to the right). */
export const edgeAt = (a: number) => {
  const t = fold(a);
  const down = ease(span(t, EDGE.fall[0], EDGE.fall[1]));
  const up = ease(span(t, EDGE.rise[0], EDGE.rise[1]));
  return EDGE.brow + (EDGE.ear - EDGE.brow) * down + (EDGE.nape - EDGE.ear) * up;
};

/** The seam of the band with the dome at the turn `a`: a little lower at the back. */
export const seamAt = (a: number) => {
  const [front, back] = BAND.seam;
  return back + ((front - back) * (1 + Math.cos(a))) / 2;
};

/** How far out the shell is at height y, a share of its half width and depth. */
const girth = (y: number) => {
  const [, cy] = HELMET.c;
  if (y >= cy) {
    const q = HELMET.e[1];
    return Math.max(1 - ((y - cy) / HELMET.r[1]) ** q, 0) ** (1 / q);
  }
  return 1 + HELMET.flare * ((cy - y) / (cy - EDGE.ear)) ** 2;
};

/** The shell's outer surface at the turn `a` and height y. */
export const shellAt = (a: number, y: number): Vec3 => {
  const g = girth(Math.min(y, TOP));
  const p = 2 / HELMET.e[0];
  return [
    HELMET.c[0] + HELMET.r[0] * g * pow(Math.sin(a), p),
    y,
    HELMET.c[2] - HELMET.r[2] * g * pow(Math.cos(a), p),
  ];
};

/** `p` moved `k` along `d`. */
export const along = (p: Vec3, d: Vec3, k: number): Vec3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

/** The shell's outward normal at (a, y), and its upward tangent along the surface. */
export const frame = (a: number, y: number): [n: Vec3, up: Vec3] => {
  const h = 1e-4;
  const yy = Math.min(y, TOP - 2 * h);
  const da = sub(shellAt(a + h, yy), shellAt(a - h, yy));
  const up = unit(sub(shellAt(a, yy + h), shellAt(a, yy - h)));
  let n = unit(cross(da, up));
  const p = shellAt(a, yy);
  if (n[0] * (p[0] - HELMET.c[0]) + n[2] * (p[2] - HELMET.c[2]) + n[1] * (yy - HELMET.c[1]) < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  return [n, up];
};

/** The point `d` out of the shell's surface at (a, y), along its normal. */
export const off = (a: number, y: number, d: number): Vec3 =>
  along(shellAt(a, y), frame(a, y)[0], d);
