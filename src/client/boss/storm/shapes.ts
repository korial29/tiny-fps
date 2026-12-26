// The small shapes the bosses' effects are made of: a line and a chevron lying on the floor, a star and a ring turned to
// the eye. Plain numbers, nothing allocated (rules 4 and 6, docs/PERFORMANCE.md).
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { POINT, point } from './write';

type Rgb = readonly number[];

/** Writes a line flat on the floor at the height `y`, `half` wide each side, at least a pixel of the pixel mode's at each end; 6 vertices. */
export const strip = (
  a: Floats,
  w: number,
  ax: number,
  y: number,
  az: number,
  bx: number,
  bz: number,
  half: number,
  rgb: Rgb,
  eye: Vec3,
): number => {
  const d = Math.hypot(bx - ax, bz - az) || 1;
  const [sx, sz] = [-(bz - az) / d, (bx - ax) / d];
  const p = Math.max(half, FLOOR.k * Math.hypot(ax - eye[0], az - eye[2]));
  const q = Math.max(half, FLOOR.k * Math.hypot(bx - eye[0], bz - eye[2]));
  w = point(a, w, ax - sx * p, y, az - sz * p, rgb);
  w = point(a, w, ax + sx * p, y, az + sz * p, rgb);
  w = point(a, w, bx + sx * q, y, bz + sz * q, rgb);
  w = point(a, w, ax - sx * p, y, az - sz * p, rgb);
  w = point(a, w, bx + sx * q, y, bz + sz * q, rgb);
  w = point(a, w, bx - sx * q, y, bz - sz * q, rgb);
  return w;
};

/** The eye's own right and up at (x, y, z), and the way to it. */
const [R, U, N] = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];
const facing = (x: number, y: number, z: number, eye: Vec3): number => {
  const [dx, dy, dz] = [eye[0] - x, eye[1] - y, eye[2] - z];
  const d = Math.hypot(dx, dy, dz) || 1;
  [N[0], N[1], N[2]] = [dx / d, dy / d, dz / d];
  const h = Math.hypot(N[0], N[2]) || 1;
  [R[0], R[1], R[2]] = [N[2] / h, 0, -N[0] / h];
  U[0] = N[1] * R[2];
  U[1] = N[2] * R[0] - N[0] * R[2];
  U[2] = -N[1] * R[0];
  return d;
};

/** Appends a star of `n` points at (x, y, z), turned to the eye and `off` metres nearer it: `rgb` in its middle, `rim` at its points, `r` long, its hollows at `r1`. */
export const star = (
  out: Out,
  x: number,
  y: number,
  z: number,
  r: number,
  r1: number,
  n: number,
  rgb: Rgb,
  rim: Rgb,
  turn: number,
  eye: Vec3,
  off: number,
): void => {
  const a = room(out, n * 12 * POINT);
  let w = out.length;
  const d = facing(x, y, z, eye);
  const near = Math.min(off, d * 0.5);
  const [cx, cy, cz] = [x + N[0] * near, y + N[1] * near, z + N[2] * near];
  const [p, q] = [Math.max(r, 2 * FLOOR.k * d), Math.max(r1, 1.2 * FLOOR.k * d)];
  // The light middle over the whole.
  for (let k = 0; k < 2; k++) {
    const [s, c] = [k ? 0.55 : 1, k ? rgb : rim];
    const up = 0.02 * k;
    const [mx, my, mz] = [cx + N[0] * up, cy + N[1] * up, cz + N[2] * up];
    for (let i = 0; i < 2 * n; i++) {
      w = point(a, w, mx, my, mz, c);
      for (let j = i; j < i + 2; j++) {
        const at = turn + (j * Math.PI) / n;
        const f = s * (j % 2 ? q : p);
        const [u, v] = [Math.cos(at) * f, Math.sin(at) * f];
        w = point(a, w, mx + R[0] * u + U[0] * v, my + U[1] * v, mz + R[2] * u + U[2] * v, c);
      }
    }
  }
  out.length = w;
};

/** Appends a ring of radius `r` round (x, y, z), turned to the eye and `off` metres nearer it, `half` thick each side. */
export const halo = (
  out: Out,
  x: number,
  y: number,
  z: number,
  r: number,
  half: number,
  c: Float64Array,
  rgb: Rgb,
  eye: Vec3,
  off: number,
): void => {
  const a = room(out, c.length * 3 * POINT);
  let w = out.length;
  const d = facing(x, y, z, eye);
  const near = Math.min(off, d * 0.5);
  const [cx, cy, cz] = [x + N[0] * near, y + N[1] * near, z + N[2] * near];
  const h = Math.max(half, FLOOR.k * d);
  const put = (i: number, f: number) => {
    const [u, v] = [c[i] * f, c[i + 1] * f];
    w = point(a, w, cx + R[0] * u + U[0] * v, cy + U[1] * v, cz + R[2] * u + U[2] * v, rgb);
  };
  for (let i = 0; i + 3 < c.length; i += 2) {
    put(i, r - h);
    put(i, r + h);
    put(i + 2, r + h);
    put(i, r - h);
    put(i + 2, r + h);
    put(i + 2, r - h);
  }
  out.length = w;
};

/** Writes a chevron on the floor at (x, y, z): its point (gx, gz) ahead, its arms (ox, oz) aside and back; 12 vertices. */
export const chevron = (
  a: Floats,
  w: number,
  x: number,
  y: number,
  z: number,
  gx: number,
  gz: number,
  ox: number,
  oz: number,
  rgb: readonly number[],
): number => {
  for (let s = -1; s <= 1; s += 2) {
    const [ex, ez] = [x + ox * s - gx * 0.5, z + oz * s - gz * 0.5];
    const [tx, tz] = [gx * 0.62, gz * 0.62];
    w = point(a, w, x + gx * 0.5, y, z + gz * 0.5, rgb);
    w = point(a, w, ex, y, ez, rgb);
    w = point(a, w, ex - tx, y, ez - tz, rgb);
    w = point(a, w, x + gx * 0.5, y, z + gz * 0.5, rgb);
    w = point(a, w, ex - tx, y, ez - tz, rgb);
    w = point(a, w, x + gx * 0.5 - tx, y, z + gz * 0.5 - tz, rgb);
  }
  return w;
};
