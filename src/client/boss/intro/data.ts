// The camera of the Jarl's cinematic (shared/boss/wave.ts INTRO, docs/JARL.md), a track of keys gone through without a
// stop (caves/cast/track.ts): a plain push on him till it is staged. Metres in his den (shared/den/data.ts), degrees, seconds.
import { INTRO as TICKS } from '../../../shared/boss/wave';
import { TICK_HZ } from '../../../shared/constants/core';
import { JARL_AT } from '../../../shared/den/data';
import type { Key } from '../../caves/cast/track';

/** It lasts this long, seconds. */
export const LASTS = TICKS / TICK_HZ;

const [X, Z] = JARL_AT;

/** Seconds; where the eye is, x, y, z; the point it looks at, x, y, z; the lens, degrees over the page's. */
export const CAMERA: readonly Key[] = [
  [0, X + 3, 3.4, Z + 17, X, 3, Z, -20],
  [LASTS, X + 0.8, 2.6, Z + 7, X, 3.2, Z, -20],
];
