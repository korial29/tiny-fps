// The rock over a head that can be held, and the hold taken on it (docs/CAVES.md "Walls and ceiling").
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { CEILING } from '../constants/health';
import { EV, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { near } from '../world';
import type { World } from '../world';
import { gap } from './collision';
import { EPS, SKIN, f32 } from './maths';
import { enter } from './state';

/**
 * The underside over the circle at (x, z): the lowest bottom at `y` or higher of the brushes over it.
 * Undefined with nothing there, or when that brush is one no xeno holds (`slick`, `sheer`).
 */
export const underside = (w: World, x: number, z: number, y: number): number | undefined => {
  const reach = (PLAYER_R - EPS) ** 2;
  let low = Infinity;
  let held = false;
  for (const i of near(w, x, z, PLAYER_R)) {
    const b = w.def.brushes[i];
    if (b.min[1] < y - SKIN || b.min[1] >= low) {
      continue;
    }
    const [dx, dz] = gap(b, x, z);
    if (dx * dx + dz * dz < reach) {
      [low, held] = [b.min[1], !b.slick && !b.sheer];
    }
  }
  return held ? low : undefined;
};

/** Under the ceiling at the height `over`, still. */
export const hold = (p: PlayerState, over: number): void => {
  enter(p, MODE.CLING);
  p.wall = SIDE.CEILING;
  p.y = f32(over - CEILING.H);
  p.vx = p.vy = p.vz = 0;
};

/** Up a wall to the ceiling: its head at it, it goes on under it. */
export const mount = (p: PlayerState, w: World): void => {
  const head = p.y + PLAYER_H;
  const over = underside(w, p.x, p.z, head);
  if (over !== undefined && over <= head + SKIN) {
    hold(p, over);
    p.ev |= EV.GRAB;
  }
};
