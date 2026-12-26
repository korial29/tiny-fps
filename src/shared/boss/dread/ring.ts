// The ring the Dreadnought's fist sends over the floor (docs/DREADNOUGHT.md "Ground slam"): where it is at
// an age, and whom it meets. Pure: the room, the bots and the client's drawing use it alike.
import { TICK_HZ } from '../../constants/core';
import type { Ring } from '../../types';
import { DREAD_BOX, LEVEL, SLAM } from './data';

/** The ring's radius `t` ticks after the blow (any fraction): it leaves from the body's edge. */
export const ringR = (t: number): number => DREAD_BOX[0] + (SLAM.pace * t) / TICK_HZ;

/** Ticks it runs: past them it is gone. */
export const RING_LIFE = Math.ceil(((SLAM.range - DREAD_BOX[0]) * TICK_HZ) / SLAM.pace);

/** Whether the ring, `t` ticks old, meets the body whose feet are at (x, y, z): on the floor, or not high enough over it. */
export const ringMeets = (
  r: Omit<Ring, 't'>,
  t: number,
  { x, y, z }: { x: number; y: number; z: number },
): boolean =>
  Math.abs(Math.hypot(x - r.x, z - r.z) - ringR(t)) <= SLAM.half &&
  y < r.y + SLAM.h &&
  y > r.y - LEVEL;
