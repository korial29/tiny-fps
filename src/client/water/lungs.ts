import { TICK_HZ } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import { BREATH, breathe, holding } from '../../shared/water/breath';
import type { World } from '../../shared/world';
import type { Hud } from '../hud/types';

/** Seconds under the water after which he comes up gasping; less is a head wetted by a wave. */
const DIVE = 3;

/**
 * The own player's breath as his page counts it, by the host's rule (shared/water/breath.ts): the
 * oxygen gauge, shown until his lungs are full again, and `gasp` as his head comes out, with how
 * much of his air he used, 0 to 1.
 */
export const createLungs = (world: World, hud: Pick<Hud, 'air'>, gasp: (used: number) => void) => {
  let air: number = BREATH.HOLD;
  /** Seconds the head has been under. */
  let under = 0;
  return {
    /** A frame of `dt` seconds; `beast`: a xenomorph, which holds no breath. */
    frame(me: PlayerState | undefined, beast: boolean, dt: number): void {
      if (!me || me.down || beast) {
        [air, under] = [BREATH.HOLD, 0];
      } else {
        const held = holding(me, world);
        if (!held && under > DIVE) {
          gasp(Math.min(1, 1 - air / BREATH.HOLD));
        }
        under = held ? under + dt : 0;
        air = breathe(air, held, dt * TICK_HZ);
      }
      hud.air?.(Math.max(air, 0) / BREATH.HOLD);
    },
  };
};
