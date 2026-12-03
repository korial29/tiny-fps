// Moving the cylinder by its speed for one step.
import { STEP_H } from '../constants/core';
import { bound } from '../relief';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { DT, SKIN, f32, len } from './maths';
import { heightOf, gravity } from './state';
import { push, jostle, span } from './collision';
import type { Body } from './collision';

/**
 * Moves the cylinder by its speed for one step: sideways (sliding along the boxes, which takes the
 * speed into them away), then up or down by g times the world's gravity (a ceiling stops a rise, a floor a
 * fall). Returns the speed it came down on a floor at, or -1 when it is not on one. With `snap`
 * a drop of at most STEP_H stays on the ground (a stair going down is not a fall). The bodies
 * are walls and floors like the boxes; a brush wins over a body that shoves him into it.
 */
export const fly = (
  p: PlayerState,
  w: World,
  h: number,
  g: number,
  snap: boolean,
  bodies: readonly Body[],
): number => {
  const y0 = p.y;
  p.x += p.vx * DT;
  p.z += p.vz * DT;
  let [cx, cz] = push(p, w, h);
  const [jx, jz] = jostle(p, bodies, h);
  if (jx || jz) {
    const [ex, ez] = push(p, w, h);
    cx += jx + ex;
    cz += jz + ez;
  }
  const d = len(cx, cz);
  if (d) {
    const into = (p.vx * cx + p.vz * cz) / d;
    if (into < 0) {
      p.vx -= (into * cx) / d;
      p.vz -= (into * cz) / d;
    }
  }
  bound(p, w);
  const [floor, ceil] = span(p, w, h, bodies);
  // Constant acceleration, integrated exactly (average speed): the jump peaks at v² / 2g.
  const vy = p.vy - g * gravity(w) * DT;
  p.y += ((p.vy + vy) / 2) * DT;
  p.vy = vy;
  if (p.y + h > ceil) {
    p.y = ceil - h;
    p.vy = Math.min(p.vy, 0);
  }
  // A falling player whose feet end within SKIN of the floor (or below it) stands on it: the
  // margin keeps a player resting on it, or a jump that comes back to its starting height, from
  // landing on one step or the next depending on rounding. A rising player that ends
  // below it (a jump onto a step) is lifted onto it and keeps rising.
  if (p.vy <= 0 ? p.y <= floor + SKIN : p.y < floor) {
    p.y = floor;
    if (p.vy <= 0) {
      const hit = -p.vy;
      p.vy = 0;
      return hit;
    }
  } else if (snap && p.vy <= 0 && floor >= y0 - STEP_H) {
    p.y = floor;
    p.vy = 0;
    return 0;
  }
  return -1;
};

/**
 * A step along its speed, through the boxes and bodies as fly() takes it, with no gravity and no
 * control: the xenomorph's dash to its glory kill's prey (gun.ts).
 */
export const coast = (p: PlayerState, w: World, bodies: readonly Body[]): void => {
  fly(p, w, heightOf(p), 0, false, bodies);
  [p.x, p.y, p.z] = [f32(p.x), f32(p.y), f32(p.z)];
};
