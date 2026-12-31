// The blast that opens `threat` (docs/CAVES.md "The rockfall"), its numbers: seconds from the scene's start, metres, radians.
import { BLAST } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { FALLS } from '../rockfall/data';
import type { Key } from './track';

/** The guards' own part of the scene starts then: their clock is the scene's less this. */
export const LEAD = BLAST / TICK_HZ;

/**
 * From the clearing, he before the way he came by: metres ahead of him to the chief, off to the side of the opening's middle and
 * over his ground; the height it looks at, on the bridge then down the heap; the fov.
 */
export const BEFORE: readonly Key[] = [
  [0, 6.4, 1.5, 1.15, 3.9, -24],
  [0.6, 6.6, 1.5, 1.12, 3.6, -23],
  [LEAD, 7.1, 1.6, 1.05, 2.9, -22],
];
/**
 * Where it looks: the rock, and off its middle by this share of what he is. Stopped at an end of the opening, he is seen from
 * nearer its middle by `round` of what he is off it: the rocks at the ends hid him.
 */
export const ROCK = { x: 63, aside: 0.66, round: 0.5 };
/** Its shakes, at the blast and as the first slab lands: from when, how strong (rad), gone at what pace a second. */
export const SHAKES: readonly (readonly [at: number, by: number, dies: number])[] = [
  [FALLS.blast, 0.022, 4],
  [FALLS.first, 0.012, 3],
  [FALLS.shut, 0.01, 5],
];
/** He turns to it, ducking: from the chief (0) to the rock (1). */
export const TURNS: readonly Key[] = [
  [0.24, 0],
  [0.75, 1],
];
export const DUCKS = [0.28, 1.4] as const;
