// The still pools of the caves (dress/): not a sheet laid over the rock but the rock's own, which carries at each
// point how deep in a pool it is; the shader (glsl.ts) wets the stone round it and draws the water in it.
import type { Vec3 } from '../../mesh';
import { POOL } from './data';

/** A pool: its middle, about how wide, the way it is long, and the phases of its uneven outline. */
export interface Pool {
  p: Vec3;
  r: number;
  long: number;
  a: number;
  b: number;
}

/** Its outline's radius at the angle `e`. */
const edge = ({ r, long, a, b }: Pool, e: number) =>
  r *
  (1 + 0.35 * Math.cos(2 * (e - long)) + 0.16 * Math.sin(3 * e + a) + 0.07 * Math.sin(7 * e + b));

/** How deep in a pool a point is: 0 off its wet rim, 1 at the water's edge, 2 in its middle. */
export const createPools = (pools: readonly Pool[]) => {
  const near = new Map<string, Pool[]>();
  const key = (x: number, z: number) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`;
  for (const o of pools) {
    for (let i = -1; i < 2; i++) {
      for (let j = -1; j < 2; j++) {
        const k = key(o.p[0] + i * 3, o.p[2] + j * 3);
        near.set(k, [...(near.get(k) ?? []), o]);
      }
    }
  }
  return ([x, y, z]: Vec3): number => {
    let most = 0;
    for (const o of near.get(key(x, z)) ?? []) {
      const [dx, dz] = [x - o.p[0], z - o.p[2]];
      if (Math.abs(y - o.p[1]) < 0.4) {
        const d = Math.hypot(dx, dz) / edge(o, Math.atan2(dz, dx));
        most = Math.max(most, d < 1 ? 2 - d : 1 - (d - 1) / POOL.rim);
      }
    }
    return most;
  };
};
