import type { PlayerState } from '../../shared/types';
import { CHECK } from '../gait/fidget';
import { eyeHeight } from '../../shared/physics';
import { aimed, pointed } from '../gun/held';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Runner } from './types';

/**
 * A look at the gun in one hand standing still (CHECK, the user, 2026-11-29): the grip comes up
 * before the chest, right of the middle, from the eye in the body's level frame (right, up,
 * ahead, metres); the barrel turns to the left and up (the way it points, in the same frame), and
 * its top rolls to the right (radians), so that its right side faces the eye.
 */
export const INSPECT = { at: [0.1, -0.34, 0.3], way: [-0.75, 0.35, 0.55], roll: 0.45 };

/** How far into a look at his gun the runner is, 0 to 1: none while he aims. */
export const checking = (r: Runner): number =>
  r.gait.fidget.kind == CHECK ? r.gait.fidget.k * (1 - r.aim) : 0;

/**
 * The grip and axes of the gun of `p` held `k` of the way from its aim at `to` (aimed()) to its look
 * (INSPECT), for lifted().
 */
export const inspected = (p: PlayerState, to: Vec3, k: number): [Vec3, Vec3[]] => {
  const [grip, ax] = aimed(p, to);
  if (k <= 0) {
    return [grip, ax];
  }
  const [r, u, f] = basis(p.yaw, 0);
  const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const of = (v: number[], i: number) => r[i] * v[0] + u[i] * v[1] + f[i] * v[2];
  const at = [0, 1, 2].map(i => grip[i] + (eye[i] + of(INSPECT.at, i) - grip[i]) * k) as Vec3;
  // The barrel's way, from the aim's to the look's, and the roll about it.
  const way = [0, 1, 2].map(i => ax[2][i] + (of(INSPECT.way, i) - ax[2][i]) * k);
  const [c, s] = [Math.cos(INSPECT.roll * k), Math.sin(INSPECT.roll * k)];
  const side = [0, 1, 2].map(i => ax[0][i] * c - ax[1][i] * s) as Vec3;
  const up = [0, 1, 2].map(i => ax[1][i] * c + ax[0][i] * s) as Vec3;
  return [at, pointed(at, [0, 1, 2].map(i => at[i] + way[i]) as Vec3, side, up)];
};
