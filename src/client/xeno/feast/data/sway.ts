// The pummelling killer's sway as numbers (sway.ts plays it): ticks of the lock and metres.
import { PUMMEL } from '../constants';

export const [, c0, home, held] = PUMMEL.GUT;
export const [, raised, poised, smash] = PUMMEL.SMASH;

/** After the kill each foot steps back under him, the right one first, catching him: from a tick to another. */
export const STRIDE = [
  [106, 117],
  [smash + 5, 103],
];
