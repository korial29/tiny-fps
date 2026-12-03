import { GRAVITY, JUMP_SPEED, ORBIT, PLAYER_R } from '../src/shared/constants/core';
import { MOON } from '../src/shared/moon';
import { build } from '../src/shared/world';
import type { Brush } from '../src/shared/world';

export const world = build(MOON);
export const { teams } = MOON;
// The ground's: the orbital station floats over the rille (station.test.ts).
export const brushes = MOON.brushes.filter(b => b.min[1] < ORBIT.SEAM);
export const meets = (b: Brush, x: number, y: number, z: number, h: number) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;
/** The rille: open to the kill floor between these two z. */
export const [RILLE0, RILLE1] = [132, 148];
/** The jumps at half gravity: height, hang time and the flat reach of a run, a sprint and a dash's extra. */
export const HALF = GRAVITY / 2;
export const APEX = JUMP_SPEED ** 2 / (2 * HALF);
/** The highest top under (x, z) at or above y0, or -Infinity: what a falling player lands on. */
export const topAt = (x: number, z: number) =>
  Math.max(
    -Infinity,
    ...brushes
      .filter(b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2])
      .map(b => b.max[1]),
  );
export const relief = world.relief!;
export const { at } = MOON.relief!;
