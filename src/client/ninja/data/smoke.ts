// The ninja's smoke clouds as numbers (smoke.ts draws them).
import { SMOKE_TICKS } from '../../../shared/ninja/constants';
import { TICK_HZ } from '../../../shared/constants/core';

/** Seconds a cloud lasts, takes to swell and takes to thin out at its end. */
export const CLOUD = { life: SMOKE_TICKS / TICK_HZ, swell: 1, fade: 2.5 };
/** Balls in a cloud: enough to hide a man, few enough to draw cheaply. */
export const BALLS = 14;
/** Clouds at once at most: the oldest goes. */
export const MOST = 6;
/** The ball each is drawn of: its bands and slices. */
export const SPHERE_CUT = [4, 6];
/** The generator's first seed. */
export const SEED = 7;
/**
 * A ball's place in its cloud (of SMOKE_R): a dome on the roof, wider than tall, most of it low:
 * how far out and how high at most; its size, the least and how much more at most; its grey, the
 * same.
 */
export const DOME = { wide: 0.75, high: 0.7, size: [0.35, 0.25], grey: [0.5, 0.2] };
/** Its swell (of SMOKE_R): at its start, how much more once swollen, how much more each second it hangs. */
export const GROW = [0.4, 0.6, 0.04];
/** The smoke's opacity at full thickness. */
export const OPACITY = 0.8;
