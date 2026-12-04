// The kusarigama's hook on the body it pulls, as drawn. No DOM.
import { CHEST } from '../../shared/blade';
import { HOOKED, HOOK_CUT } from '../../shared/ninja/constants';
import { heightOf } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { Orb } from '../beams';
import type { Vec3 } from '../mesh';

/** How far (m) the hooked body may be drawn from the hook's own place: the two are drawn at different times. */
const APART = 5;

/** `orbs` with the hook of each chain that pulls someone on the chest of the nearest who stumbles of `players`. */
export const onHook = (orbs: Orb[], players: PlayerState[]): Orb[] => {
  for (const o of orbs) {
    let near = o.power === HOOKED || o.late ? APART : 0;
    const { p } = o;
    for (const q of near ? players : []) {
      const at: Vec3 = [q.x, q.y + CHEST * heightOf(q), q.z];
      const d = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
      if (q.stun > 0 && !q.down && d < near) {
        [near, o.p, o.on] = [d, at, q.id];
      }
    }
  }
  return orbs;
};

/** How far `a` is from `b` (m). */
export const far = (a: Vec3, b: Vec3 = a) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Whether a chain turning empty at `p` has brought its foe to the hand: the sickle struck him there (room/sickle.ts). */
export const arrived = (p: Vec3, hand?: Vec3) => far(p, hand) < HOOK_CUT.reach + 1;
