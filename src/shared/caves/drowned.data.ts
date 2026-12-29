// The drowned tunnel between the river and the crystals (the user, 2026-12-29: "a passage under the water in a tunnel,
// with crystals, a very beautiful passage"): the only way on is down through the pool at the lawn's end, under the
// crystals' cavern, across a drowned chamber, and up into a well open on the cavern. map.data.ts cuts its halls and its
// ways. Metres; 40 s of breath to swim it (water/breath.ts), no enemy in it.
import type { PoolDef } from '../water/pools';

/**
 * The water's one level, from the pool to the well: 0.14 m under the shore he dives from, 0.39 m under the cavern's
 * floor, both low enough for a swimmer to pull himself onto. A hundredth over a step of the rock, so that no floor is
 * at the very height of a swimmer's feet.
 */
export const LEVEL = 8.61;

const pool = (min: PoolDef['min'], max: PoolDef['max']): PoolDef => ({
  ...{ min, max, level: LEVEL },
  // The sea's tint takes the red away: amber crystals turned green. Clear as a spring's.
  clear: 0.45,
});
/** Where it lies: nothing else in these boxes of the plan is under the level. The river's hall, lower than it, ends west of both. */
export const DROWNED: readonly PoolDef[] = [pool([-10, -62], [38, -40]), pool([0, -40], [38, -26])];

/** The middle of the way through, from the shore he dives from to the cavern's floor: x, y, z of a swimmer's feet. */
export const SWUM: readonly (readonly [x: number, y: number, z: number])[] = [
  [-8.2, 8.75, -56],
  [-5.4, 6, -56],
  [-3, 2.6, -56.4],
  [2.5, 1.6, -57.5],
  [9, 0.4, -57],
  [15, -1.2, -53.5],
  [19, -2, -49.8],
  [25, -1.4, -45.5],
  [29, -1, -38],
  [25, 0.2, -31.8],
  [17.5, 1.2, -30.8],
  [10.5, 2.4, -35],
  [5, 4, -41.5],
  [0.8, 6, -46.2],
  [1.4, 7.5, -46.4],
  [4.4, 9, -46.2],
];
