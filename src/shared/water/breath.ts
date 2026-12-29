// The breath of a swimmer whose head is under the water (the user, 2026-12-29: an oxygen gauge, in all the game's water:
// Landfall's sea and the caves' drowned tunnel). The host counts it and hurts him (room/breath.ts); his own page counts
// the same for its gauge (client/water/lungs.ts), so nothing of it is sent.
import { SWIM_EYE, TICK_HZ } from '../constants/core';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { waterAt } from './pools';

export const BREATH = {
  /** Ticks he holds it: the drowned tunnel is 22 s from end to end for who never stops, and is there to be looked at. */
  HOLD: 40 * TICK_HZ,
  /** Ticks of air each tick with the head out gives back: full again in 4 s. */
  BACK: 10,
  /** Out of air, ticks between two losses of 1 hp: 12 s more for a marine's 8. */
  HURT: 1.5 * TICK_HZ,
  /** The share of it left at which the gauge warns him. */
  LOW: 0.25,
} as const;

/** Whether his head is under the water, so that he holds his breath. */
export const holding = (
  p: Pick<PlayerState, 'x' | 'y' | 'z' | 'mode' | 'down'>,
  w: World,
): boolean =>
  p.mode === MODE.SWIM && !p.down && p.y + SWIM_EYE < (waterAt(w.def, p.x, p.z) ?? -Infinity);

/** The ticks of air left after `ticks` more, the head under the water (`held`) or out of it. Under 0: for how long he has had none. */
export const breathe = (air: number, held: boolean, ticks = 1): number =>
  held ? air - ticks : Math.min(BREATH.HOLD, Math.max(air, 0) + BREATH.BACK * ticks);
