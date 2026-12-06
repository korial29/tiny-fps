// The xenomorph's glare at its prey as numbers (glare.ts turns its head): ticks of the lock and radians.
import { KILL } from './wrestle';

/** The ticks its head takes to come back to the player's look. */
export const [FREE, END] = [KILL + 134, KILL + 204];
/** The furthest down it looks, and how far aside of its body it can, then can no more (radians). */
export const LOW = -1;
export const SIDE = [1.3, 2.5];
