// The beats of a xeno's bite on a boss, ticks of its lock (GLORY_TICKS): the feast's own (xeno/feast/), as the boss
// takes them. Its pulls and his shoves are wrestle.ts's.
import { IN, KILL } from '../../xeno/feast/data/wrestle';

/** It lands on him at FEAST.LEAP's strike, and the knock of it is gone after so many ticks, in so many swings. */
export const LANDS = { at: 29, over: 34, beats: 1.1 } as const;
/** Its whole weight is on him over these. */
export const WEIGHS = [28, 40] as const;
/** He fights it: from, in full, going, gone. */
export const FIGHTS = [33, 44, 92, 110] as const;
/** His strength leaves him over these. */
export const TIRES = [66, 108] as const;
/** His arms are on it: from, there, going, gone; the left one this much before the right, and after it at the end. */
export const ARMS = { on: [27, 40, 90, 106], apart: 5 } as const;
/** Its teeth go in, and it has him. */
export const TEETH = [IN, IN + 4] as const;
/** They are torn out of him. */
export const TORN = [KILL - 2, KILL + 2] as const;
/** A jolt is what a pull gained over so many ticks. */
export const JOLT = 4;
/** Seconds he takes to come back to his own stance, let go of before the kill. */
export const FREED = 0.35;
/** It is on him from its leap on: he turns to it over these ticks. */
export const TURNS = [16, 34] as const;
