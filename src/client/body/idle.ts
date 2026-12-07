import { TAU } from '../../shared/physics';
import { ease, span } from '../shape/ease';
import type { Vec3 } from '../mesh';
import {
  BREATH_HZ,
  DRIFT_HZ,
  DRIFT_PHASE,
  IDLE_ACROSS,
  IDLE_NOSE,
  IDLE_ROLL,
  IDLE_UP,
  LOOK_EVERY,
  LOOK_FOR,
  LOOK_TURN,
  ROLL_PHASE,
} from './data/motion';

// The names importers take from here.
export { BREATH_HZ, LOOK_EVERY } from './data/motion';

/**
 * What the weapon in the view does standing still: metres off its hold in camera space, a roll and
 * a nose lift in radians, and how far into a look at its side it is (0 to 1).
 */
export type Idle = { at: Vec3; roll: number; nose: number; look: number };

/**
 * The weapon in the first person breathing and drifting while its holder stands (the user,
 * 2026-11-28): it rises and falls 4 mm with each breath, its nose 0.6° with it, wanders 3 mm across
 * in a slow figure eight and rolls 0.8°. `still` (0 to 1) fades it out as the holder walks; the
 * stride's own sway takes over.
 */
export const idle = (clock: number, still: number): Idle => {
  const breath = Math.sin(TAU * BREATH_HZ * clock);
  const drift = Math.sin(TAU * DRIFT_HZ * clock + DRIFT_PHASE);
  return {
    at: [IDLE_ACROSS * drift * still, IDLE_UP * breath * still, 0],
    roll: IDLE_ROLL * Math.sin(TAU * DRIFT_HZ * clock + ROLL_PHASE) * still,
    nose: IDLE_NOSE * breath * still,
    look: lookOf(clock) * still,
  };
};

/**
 * A look at the gun's side every LOOK_EVERY seconds at rest (the user, 2026-11-29): it turns in half
 * a second, holds, and turns back in half a second.
 */
export const lookOf = (clock: number): number => {
  // At the end of each period, so none comes as the holder appears.
  const t = (clock % LOOK_EVERY) - (LOOK_EVERY - LOOK_FOR);
  return ease(span(t, 0, LOOK_TURN)) * (1 - ease(span(t, LOOK_FOR - LOOK_TURN, LOOK_FOR)));
};
