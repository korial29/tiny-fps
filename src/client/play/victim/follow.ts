// The camera of a player waiting for his return, in every mode but tactics (the user,
// 2026-12-23): his own fall first, then his killer seen from behind, in third person, until he is
// back on his feet. It holds on the last of the killer when he leaves. Pure, no DOM.
import { ground } from '../../../shared/relief';
import type { PlayerState } from '../../../shared/types';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { KILLCAM } from '../killcam';
import type { Kill } from '../killcam';
import { EASES, FOLLOW } from './data';

export interface FollowCam {
  /**
   * Advances dt seconds: `me` the own player, `killer` the id of who put him down (undefined: a
   * fall, his own rocket, tactics). Nothing while he is up or just fallen.
   */
  frame(
    me: PlayerState | undefined,
    killer: number | undefined,
    others: readonly PlayerState[],
    dt: number,
  ): Kill | undefined;
}

/** The turn from `a` to `b`, the shortest way round. */
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const createFollowCam = (world: World): FollowCam => {
  /** Seconds he has been down. */
  let t = 0;
  /** The pivot, once the killer has been seen; the look and the share of the way back that is free. */
  let pivot: Vec3 | undefined;
  let yaw = 0;
  let share = 1;

  return {
    frame(me, killer, others, dt) {
      if (!me?.down) {
        [t, pivot] = [0, undefined];
        return undefined;
      }
      t += dt;
      const foe = killer === undefined ? undefined : others.find(p => p.id === killer);
      if (t < FOLLOW.AFTER || (!foe && !pivot)) {
        return undefined;
      }
      let cut = !pivot;
      if (foe) {
        const to: Vec3 = [foe.x, foe.y + FOLLOW.UP, foe.z];
        const old = pivot ?? to;
        cut ||= Math.hypot(...to.map((v, i) => v - old[i])) > FOLLOW.JUMP;
        const move = cut ? 1 : 1 - Math.exp(-dt * FOLLOW.MOVE);
        pivot = old.map((v, i) => v + (to[i] - v) * move) as Vec3;
        // Lying, he looks nowhere: the view stays as it was.
        if (cut || !foe.down) {
          yaw += turn(yaw, foe.yaw) * (cut ? 1 : 1 - Math.exp(-dt * FOLLOW.TURN));
        }
      }
      const o = pivot!;
      // Behind him: forward(yaw) is (-sin yaw, -cos yaw).
      const d: Vec3 = [Math.sin(yaw) * FOLLOW.BACK, FOLLOW.RISE, Math.cos(yaw) * FOLLOW.BACK];
      const len = Math.hypot(...d);
      const free = ray(world, o, d.map(c => c / len) as Vec3, len, KILLCAM.PAD) / len;
      // Off a wall at once, back out softly.
      share =
        cut || free < share ? free : share + (free - share) * (1 - Math.exp(-dt * EASES.CLEAR));
      share = Math.min(share, 1);
      const at = o.map((v, i) => v + d[i] * share) as Vec3;
      at[1] = Math.max(at[1], ground(world, at[0], at[2]) + KILLCAM.PAD);
      return {
        at,
        yaw,
        pitch: Math.atan2(o[1] - at[1], FOLLOW.BACK * share || 1),
        k: 1,
      };
    },
  };
};
