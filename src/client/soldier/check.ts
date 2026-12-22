import type { PlayerState } from '../../shared/types';
import { CHECK } from '../gait/fidget';
import { eyeHeight } from '../../shared/physics';
import { aimed, pointed } from '../gun/held';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Runner } from './types';
import { INSPECT, RAISED } from './data/check';
import { ease, span } from '../shape/ease';
export { INSPECT } from './data/check';

/** How far into a look at his gun the runner is, 0 to 1: none while he aims. */
export const checking = (r: Runner): number =>
  r.gait.fidget.kind == CHECK ? r.gait.fidget.k * (1 - r.aim) : 0;

/** How far a pistol is up before the chest at `sp` of its reload (-1 none): the left hand feeds it there, not by the hip. */
export const raising = (sp: number): number =>
  sp < 0
    ? 0
    : ease(span(sp, RAISED.up[0], RAISED.up[1])) *
      (1 - ease(span(sp, RAISED.down[0], RAISED.down[1])));

/**
 * The grip and axes of the gun of `p` held `k` of the way from its aim at `to` (aimed()) to its look
 * (INSPECT), for lifted().
 */
export const inspected = (
  p: PlayerState,
  to: Vec3,
  k: number,
  /** The aim it starts from, when not aimed()'s (the pistol in both hands, brace.ts). */
  from: [Vec3, Vec3[]] = aimed(p, to),
): [Vec3, Vec3[]] => {
  const [grip, ax] = from;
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
