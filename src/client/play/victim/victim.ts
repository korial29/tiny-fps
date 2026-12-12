// The view of a glory kill's victim (the user, 2026-12-12: friends online were glory killed and never
// saw by whom). Every glory kill he suffers, a xenomorph's feast, a katana's or fists' execution, a
// crawler's latch, turns his own eyes to his killer for its whole length, then lets the down
// view take over. One path for all of them. Pure, no DOM.
import { EXEC } from '../../../shared/constants/health';
import { clamp } from '../../../shared/maths/clamp';
import { eyeHeight } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { ease } from '../../shape/ease';

/** Seconds the eyes take to turn to the killer, and back after. */
export const VICTIM_BLEND = 0.25;

/**
 * The one killing `me` in a glory kill among `others`, if any: the two locked together and `me`
 * not the killer. `beast` tells a xenomorph's side (its feast and a crawler's latch are on one
 * who is not); an execution says who is who (EXEC). A saber lock is no glory kill.
 */
export const killerOf = (
  me: PlayerState | undefined,
  others: readonly PlayerState[],
  beast: (id: number) => boolean,
): PlayerState | undefined => {
  if (!me?.lock || me.down) {
    return undefined;
  }
  const foe = others.find(q => q.id === me.foe);
  if (!foe?.lock || foe.foe !== me.id) {
    return undefined;
  }
  if (me.exec === EXEC.VICTIM) {
    return foe;
  }
  return !me.exec && beast(foe.id) && !beast(me.id) ? foe : undefined;
};

/** Where the victim's eyes look, and how far the view is turned from his own (0 to 1, eased). */
export interface VictimView {
  yaw: number;
  pitch: number;
  k: number;
}

export interface VictimCam {
  /** Advances `dt` s: `me` and his `killer` (killerOf()) while it lasts, `yaw`/`pitch` his own look. */
  frame(
    me: PlayerState | undefined,
    killer: PlayerState | undefined,
    yaw: number,
    pitch: number,
    dt: number,
  ): VictimView;
}

/**
 * The look from `me`'s eyes at `killer`: at its eyes, or level when its body is no taller than his
 * knees (a crawler on his face is drawn before his eyes whatever he looks at: grip.ts).
 */
export const lookAt = (me: PlayerState, killer: PlayerState): [number, number] => {
  const [dx, dz] = [killer.x - me.x, killer.z - me.z];
  const yaw = Math.hypot(dx, dz) > 1e-3 ? Math.atan2(-dx, -dz) : me.yaw;
  const eye = me.y + eyeHeight(me);
  const head = killer.y + eyeHeight(killer);
  const dy = head - me.y < 0.6 ? 0 : head - eye;
  return [yaw, Math.atan2(dy, Math.max(Math.hypot(dx, dz), 0.3))];
};

export const createVictimCam = (): VictimCam => {
  let k = 0;
  let last: [number, number] = [0, 0];
  return {
    frame(me, killer, yaw, pitch, dt) {
      k = clamp(k + (me && killer ? dt : -dt) / VICTIM_BLEND, 0, 1);
      if (me && killer) {
        last = lookAt(me, killer);
      }
      if (!k) {
        return { yaw, pitch, k: 0 };
      }
      const e = ease(k);
      // The shortest way round from his own look to the killer.
      const turn = Math.atan2(Math.sin(last[0] - yaw), Math.cos(last[0] - yaw));
      return { yaw: yaw + turn * e, pitch: pitch + (last[1] - pitch) * e, k: e };
    },
  };
};
