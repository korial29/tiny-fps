// The ring the Dreadnought's fist sends over the floor (docs/DREADNOUGHT.md "Ground slam"): where it is at
// an age, and whom it meets. Pure: the room, the bots and the client's drawing use it alike.
import { TICK_HZ } from '../../constants/core';
import type { Ring } from '../../types';
import { DREAD_BOX, LEVEL, SLAM } from './data';

/** How a ring runs: from what radius to what range, at what pace, how high and half as wide as it hurts, and metres under its floor it still meets a body. */
export interface Wave {
  from: number;
  range: number;
  pace: number;
  h: number;
  half: number;
  level: number;
}
/** The Dreadnought's: the caves' chief of the guards has his own (caves/chief/). */
const FIST: Wave = {
  from: DREAD_BOX[0],
  range: SLAM.range,
  pace: SLAM.pace,
  h: SLAM.h,
  half: SLAM.half,
  level: LEVEL,
};

/** The ring's radius `t` ticks after the blow (any fraction): it leaves from the body's edge. */
export const ringR = (t: number, w: Wave = FIST): number => w.from + (w.pace * t) / TICK_HZ;

/** Ticks one runs. */
export const ringLife = (w: Wave): number => Math.ceil(((w.range - w.from) * TICK_HZ) / w.pace);

/** Ticks it runs: past them it is gone. */
export const RING_LIFE = ringLife(FIST);

/** Whether the ring, `t` ticks old, meets the body whose feet are at (x, y, z): on the floor, or not high enough over it. */
export const ringMeets = (
  r: Omit<Ring, 't'>,
  t: number,
  { x, y, z }: { x: number; y: number; z: number },
  w: Wave = FIST,
): boolean =>
  Math.abs(Math.hypot(x - r.x, z - r.z) - ringR(t, w)) <= w.half &&
  y < r.y + w.h &&
  y > r.y - w.level;
