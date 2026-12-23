// The paint on an open map's floors: its avenues' lines, its plazas' inlay, the motor pools' pads
// and bays (gen/open/pools.ts), where the jeeps and the planes will park.
import type { OpenDef } from '../../../shared/gen/open/types';
import type { Vec3 } from '../../mesh';
import { face } from '../../render/vision';
import type { Out } from '../parts';
import { BAY, LIFT, PAD, PAINT } from './data';

const rect = (out: Out, x0: number, z0: number, x1: number, z1: number, y: number, rgb: Vec3) =>
  face(out, [x0, y + LIFT, z0], [x1, y + LIFT, z1], 1, 1, -1, rgb);

/** A flat ring round (x, z). */
const ring = (out: Out, x: number, z: number, y: number, rgb: Vec3) => {
  const p = (i: number, r: number): Vec3 => {
    const a = (i / PAD.SIDES) * 2 * Math.PI;
    return [x + Math.cos(a) * r, y + LIFT, z + Math.sin(a) * r];
  };
  for (let i = 0; i < PAD.SIDES; i++) {
    const c = [p(i, PAD.R - PAD.W), p(i + 1, PAD.R - PAD.W), p(i + 1, PAD.R), p(i, PAD.R)];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      out.push(...c[k], 0, 1, 0, rgb[0], rgb[1], -1, rgb[2]);
    }
  }
};

export const marks = (open: OpenDef, out: Out) => {
  for (const { q, h, k } of open.marks) {
    rect(out, ...q, open.ground + h, PAINT[k]);
  }
  for (const { planes, cars } of open.pools) {
    for (const [x, y, z] of planes) {
      ring(out, x, z, y, PAINT.pad);
      const { H, HW, T } = PAD;
      rect(out, x - HW - T / 2, z - H, x - HW + T / 2, z + H, y, PAINT.pad);
      rect(out, x + HW - T / 2, z - H, x + HW + T / 2, z + H, y, PAINT.pad);
      rect(out, x - HW + T / 2, z - T / 2, x + HW - T / 2, z + T / 2, y, PAINT.pad);
    }
    for (const [x, y, z] of cars) {
      const { W, L, T } = BAY;
      rect(out, x - W, z - L, x - W + T, z + L, y, PAINT.bay);
      rect(out, x + W - T, z - L, x + W, z + L, y, PAINT.bay);
      rect(out, x - W + T, z - T / 2 - L, x + W - T, z + T / 2 - L, y, PAINT.bay);
    }
  }
};
