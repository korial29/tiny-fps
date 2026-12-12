// A Tesla gun's bolt as the frame draws it.
import type { Vec3 } from '../mesh';

/**
 * A bolt this frame: from its muzzle `a` to where it ends `b`; `k` how strongly it holds the enemy
 * `on`, 0 to 1; `id` whose it is. `strike`: a branch that leaves it at `t` (0 at the muzzle, 1 at
 * the end) and strikes the wall or the floor at `p` (strike.ts). `age`: seconds since the bolt came
 * out, set by the tracer.
 */
export interface Zap {
  a: Vec3;
  b: Vec3;
  k?: number;
  on?: number;
  id?: number;
  strike?: { t: number; p: Vec3 };
  age?: number;
}
