// A leaf, a feather or a strip of paper that tumbles, seen from both sides: two triangles, unlit. Plain numbers in and
// out, nothing allocated (rules 4 and 6, docs/PERFORMANCE.md).
import type { Floats } from '../../verts';
import { point } from './write';

/** Writes one round (x, y, z), `size` half its length, turned by `a` (it rolls and pitches at two paces), `own` its chance, 0 to 1; `under` of its colour as it shows its back; 6 vertices. */
export const leaf = (
  o: Floats,
  w: number,
  x: number,
  y: number,
  z: number,
  size: number,
  a: number,
  own: number,
  rgb: readonly number[],
  under: number,
): number => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const yaw = own * 40 + a * 0.37;
  const [m, n] = [Math.sin(yaw), Math.cos(yaw)];
  // Its length pitches, its width rolls: never edge on for long.
  const [lx, ly, lz] = [n * size, s * 0.7 * size, m * size];
  const wide = (0.42 + 0.25 * own) * size;
  const [bx, by, bz] = [-m * wide, c * 0.6 * wide, n * wide];
  const k = c > 0 ? 1 : under;
  w = point(o, w, x - lx, y - ly, z - lz, rgb, k);
  w = point(o, w, x + bx, y + by, z + bz, rgb, k);
  w = point(o, w, x + lx, y + ly, z + lz, rgb, k);
  w = point(o, w, x - lx, y - ly, z - lz, rgb, k);
  w = point(o, w, x + lx, y + ly, z + lz, rgb, k);
  w = point(o, w, x - bx, y - by, z - bz, rgb, k);
  return w;
};
