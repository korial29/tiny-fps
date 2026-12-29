// A leg's limb by its sections.
import type { Vec3 } from '../mesh';
import type { Quad } from './solid';

/** Sections square to the way from the origin to (x, y): `t` of the way, from h0 to h1 off its axis, `w` half as wide. */
export const along = ([x, y]: readonly [number, number]) => {
  const l = Math.hypot(x, y);
  const up = x < 0 || Math.abs(y) > Math.abs(x) ? [-y / l, x / l] : [-y / l, x / l];
  return (t: number, h0: number, h1: number, w: number): Quad => {
    const at = (h: number, z: number): Vec3 => [t * x + h * up[0], t * y + h * up[1], z];
    return [at(h0, w), at(h1, w), at(h1, -w), at(h0, -w)];
  };
};
