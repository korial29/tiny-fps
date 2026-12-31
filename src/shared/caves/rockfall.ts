// The rock that comes down behind him as he steps out of the gorge into the clearing (docs/CAVES.md "The rockfall"; the user,
// 2026-12-31: "an explosion that causes a rockfall at the way out of the plain, behind the player, so that it is more coherent to
// stay in the arena and fight the boss"). Its boxes are in the grid once it has fallen (CavesState.fell, land.ts settle()),
// on the host and in his page's prediction alike. How it is drawn is client/caves/rockfall/.
import { TEX } from '../types';
import type { Brush } from '../world';
import { GROUND } from './outside.data';

/** From one cliff to the other, and from under the bridge of rock (outside.data.ts ARCH) on. */
export const SEALS = { x: 60.5, z: [48, 57.5] } as const;
/**
 * How far out it comes and how high it is there, the lowest first: what a shot meets. A body meets its foot, to the sky
 * (Brush.sheer): no class climbs it, holds to it or runs along it. He is stopped by the scene 4.7 m further out at the least.
 */
export const TIERS: readonly (readonly [x: number, high: number])[] = [
  [64.8, 1.2],
  [64.2, 2.7],
  [63.4, 4.3],
  [62.4, 6],
];

export const rockfallBrushes = (): Brush[] =>
  TIERS.map(([x, high]) => ({
    min: [SEALS.x, GROUND - 1, SEALS.z[0]],
    max: [x, GROUND + high, SEALS.z[1]],
    top: TEX.ROCK,
    side: TEX.ROCK,
    ghost: true,
    slick: true,
    sheer: true,
    falls: true,
  }));
