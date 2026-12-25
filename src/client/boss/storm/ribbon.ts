// A straight ribbon of light turned to the eye, plain numbers in and out: nothing allocated (rules 4 and 6,
// docs/PERFORMANCE.md), unlike beams/geometry.ts ribbon(), which takes points.
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import type { Floats } from '../../verts';
import { POINT, point } from './write';

/** Numbers a ribbon takes. */
export const RIBBON = 6 * POINT;

/** Writes the ribbon from (ax, ay, az), `wa` wide each side and coloured `ca`, to (bx, by, bz), `wb` and `cb`: at least one of the pixel mode's pixels wide where it is not nothing. `near`: metres nearer the eye, for a layer over another. */
export const ribbon = (
  a: Floats,
  w: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  wa: number,
  wb: number,
  ca: readonly number[],
  cb: readonly number[],
  eye: Vec3,
  near = 0,
): number => {
  const [gx, gy, gz] = [bx - ax, by - ay, bz - az];
  const [px, py, pz] = [ax - eye[0], ay - eye[1], az - eye[2]];
  const [qx, qy, qz] = [bx - eye[0], by - eye[1], bz - eye[2]];
  // Across its way and the eye's, at each end.
  let [mx, my, mz] = [gy * pz - gz * py, gz * px - gx * pz, gx * py - gy * px];
  let [nx, ny, nz] = [gy * qz - gz * qy, gz * qx - gx * qz, gx * qy - gy * qx];
  const [da, db] = [Math.hypot(px, py, pz) || 1, Math.hypot(qx, qy, qz) || 1];
  if (near) {
    const [s, t] = [near / da, near / db];
    [ax, ay, az, bx, by, bz] = [
      ...([ax - px * s, ay - py * s, az - pz * s] as const),
      ...([bx - qx * t, by - qy * t, bz - qz * t] as const),
    ];
  }
  const p = (wa && Math.max(wa, FLOOR.k * da)) / (Math.hypot(mx, my, mz) || 1);
  const q = (wb && Math.max(wb, FLOOR.k * db)) / (Math.hypot(nx, ny, nz) || 1);
  [mx, my, mz, nx, ny, nz] = [mx * p, my * p, mz * p, nx * q, ny * q, nz * q];
  w = point(a, w, ax - mx, ay - my, az - mz, ca);
  w = point(a, w, ax + mx, ay + my, az + mz, ca);
  w = point(a, w, bx + nx, by + ny, bz + nz, cb);
  w = point(a, w, ax - mx, ay - my, az - mz, ca);
  w = point(a, w, bx + nx, by + ny, bz + nz, cb);
  w = point(a, w, bx - nx, by - ny, bz - nz, cb);
  return w;
};
