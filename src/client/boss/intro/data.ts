// The camera of the Jarl's cinematic (shared/boss/wave.ts INTRO, docs/JARL.md): three shots, each a slow track of keys gone
// through without a stop (caves/cast/track.ts), cut on his moves (beats.ts). Metres in his den (shared/den/data.ts), degrees,
// seconds.
import { INTRO as TICKS } from '../../../shared/boss/wave';
import { TICK_HZ } from '../../../shared/constants/core';
import { JARL_AT } from '../../../shared/den/data';
import type { Key } from '../../caves/cast/track';
import { BEATS } from './beats';

/** It lasts this long, seconds. */
export const LASTS = TICKS / TICK_HZ;

const [X, Z] = JARL_AT;
const [ROUND, ORDER] = BEATS.cuts;

/** Seconds; where the eye is, x, y, z; the point it looks at, x, y, z; the lens, degrees over the page's. The sand is at about 1.2. */
export const SHOTS: readonly (readonly Key[])[] = [
  // His back before the great fire, his guards either side of him, from near the sand.
  [
    [0, X - 2.9, 1.85, Z + 8.2, X - 0.3, 3.05, Z, -22],
    [ROUND, X - 1.9, 1.95, Z + 5.4, X + 0.1, 3.2, Z, -22],
  ],
  // Coming round on us: his mask, from under it.
  [
    [ROUND, X + 0.7, 2.6, Z + 4.3, X - 0.1, 3.3, Z, -26],
    [ORDER, X - 0.5, 2.95, Z + 2.75, X + 0.05, 3.5, Z, -26],
  ],
  // The order, past his left shoulder: his arm out against the gate, a guard either side, and the way to red.
  [
    [ORDER, X + 2.1, 3.15, Z - 4.3, X + 0.7, 2.6, Z + 10, -14],
    [LASTS, X + 2.5, 3.75, Z - 6.3, X + 0.6, 2.5, Z + 10, -14],
  ],
];
/** A hand's breath in it: metres, turns a second. */
export const HELD = { by: 0.018, hz: 0.31 };
