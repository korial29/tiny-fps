// The ways of the caves' brood up a wall and over the ceiling: no mesh knows them, so a climb is played ahead
// with the physics that will play it, and the rock ahead is felt step by step.
import { CEILING } from '../../constants/health';
import type { Kit } from '../../kit';
import { forward, move } from '../../physics';
import { holdOver, roomUnder } from '../../physics/ceiling';
import { overhead } from '../../physics/state';
import { KEY } from '../../types';
import type { PlayerState } from '../../types';
import { ray } from '../../world';
import type { World } from '../../world';
import type { Intent } from '../types';
import { CLIMB, FEEL, WALL } from './data';

/** The keys of a way up: straight at the wall, up it and onto the ceiling. */
export const UP = KEY.FORWARD | KEY.SPRINT;

/** Whether going straight along `yaw` brings `p` up a wall within reach and under the ceiling. */
export const climbs = (w: World, p: PlayerState, yaw: number, kit: Kit): boolean => {
  const [fx, fz] = forward(yaw);
  if (ray(w, [p.x, p.y + 1.2, p.z], [fx, 0, fz], WALL.REACH) >= WALL.REACH) {
    return false;
  }
  const q = { ...p };
  for (let k = 0; k < CLIMB.TICKS && !overhead(q); k++) {
    move(q, { seq: 0, keys: UP, yaw, pitch: 0 }, w, 0, [], kit);
  }
  return overhead(q);
};

/** Whether the ceiling goes on along `yaw` with room under it, as far as it feels. */
const goesOn = (w: World, p: PlayerState, yaw: number): boolean => {
  const [fx, fz] = forward(yaw);
  let top: number | undefined = p.y + CEILING.H;
  for (const d of FEEL.AHEAD) {
    const [x, z] = [p.x + fx * d, p.z + fz * d];
    top = holdOver(w, x, z, top);
    if (top === undefined || !roomUnder(w, x, z, top)) {
      return false;
    }
  }
  return true;
};

/**
 * The turn off `yaw` nearest to none that the ceiling goes on along, the side `side` (1 or -1) tried
 * first; undefined where it hangs with no way on.
 */
export const turnOver = (w: World, p: PlayerState, yaw: number, side: number): number | undefined =>
  FEEL.TURNS.flatMap(a => (a ? [a * side, -a * side] : [0])).find(a => goesOn(w, p, yaw + a));

/** Whether the step `i` leaves it under the ceiling: an edge narrower than what it feels is met here. */
export const stays = (w: World, p: PlayerState, i: Intent, kit: Kit | undefined): boolean => {
  const q = { ...p };
  move(q, { seq: 0, ...i }, w, 0, [], kit);
  return overhead(q);
};
