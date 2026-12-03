import { TAU } from '../../shared/physics';
import { ease, span } from '../gun/reload';
import type { Vec3 } from '../mesh';

/** Breaths a second standing still: one every four seconds. */
export const BREATH_HZ = 0.25;
/** The drift's figure eight runs at half the breath across, so the hands trace a lying eight. */
const DRIFT_HZ = BREATH_HZ / 2;

/** Seconds between two looks at the gun's side standing still, and how long one lasts. */
export const LOOK_EVERY = 7;
const LOOK_FOR = 1.8;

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
  const drift = Math.sin(TAU * DRIFT_HZ * clock + 0.6);
  return {
    at: [0.003 * drift * still, 0.004 * breath * still, 0],
    roll: 0.014 * Math.sin(TAU * DRIFT_HZ * clock + 2.1) * still,
    nose: 0.01 * breath * still,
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
  return ease(span(t, 0, 0.5)) * (1 - ease(span(t, LOOK_FOR - 0.5, LOOK_FOR)));
};
