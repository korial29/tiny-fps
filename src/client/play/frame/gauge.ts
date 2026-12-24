import { CHARGE_TAP, CHARGE_TICKS } from '../../../shared/constants/guns';
import { drawOf } from '../../../shared/gun/maths';
import { drawnOf } from '../../../shared/ninja/throw';
import type { PlayerState } from '../../../shared/types';

/** Where the half draw starts on the bow's gauge, 0 to 1: the notch of `i.fg.bow` (hud/css.ts). */
export const HALF_DRAW = CHARGE_TAP / CHARGE_TICKS;

/** Whether the weapon in the hands of the ninja `p` is his bow: the gun's slot, none of the others. */
const bowing = (p: PlayerState): boolean =>
  !(p.fists || p.wield || p.railed || p.rifled || p.sided || p.flaked || p.rocketed);

/**
 * The gauge under the crosshair for the own player: how far his throw or his bow is charged, 0 to 1
 * (0 hides it), and the bow's draw (drawOf(): 0 a tap, 1 half, 2 full), unset for a throw. An
 * arrow's damage goes by its draw, so the player must see it (the user, 2026-12-24).
 */
export const gaugeOf = (p: PlayerState | undefined, ninja: boolean): [number, number?] => {
  if (!p || p.down) {
    return [0];
  }
  if (p.rifled) {
    return [drawnOf(p.charge ?? 0, p.burst ?? 0)];
  }
  return ninja && p.charge && bowing(p) ? [p.charge / CHARGE_TICKS, drawOf(p.charge)] : [0];
};
