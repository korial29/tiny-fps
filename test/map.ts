import { GRAVITY, JUMP_SPEED, PLAYER_R } from '../src/shared/constants/core';
import { ROOFTOPS } from '../src/shared/map';
import { build } from '../src/shared/world';

export const world = build(ROOFTOPS);

/** The highest a jump lifts the feet. */
export const APEX = JUMP_SPEED ** 2 / (2 * GRAVITY);

/** Whether the brush meets the open box of the standing cylinder at (x, z) from y to y + h. */
export const meets = (
  b: (typeof ROOFTOPS.brushes)[number],
  x: number,
  y: number,
  z: number,
  h: number,
) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;
