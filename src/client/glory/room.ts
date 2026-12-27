// How far the map lets a glory kill throw its foe (types.ts Move.fly): the host leaves the body where
// it fell, so the throw is drawn alone, and must end on the same floor with no wall crossed. The map
// is the same for everyone, and so is the throw.
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import { ROOM } from './data';
import { spot, way } from './figure';
import type { Stage } from './figure';
import type { Move } from './types';

/** Of `far` metres from the stage's feet along its way, the share a body has room for. */
export type Room = (g: Stage, far: number) => number;

/** The share of its throw that `move` has room for. */
export const thrown = (move: Move, g: Stage, room: Room): number =>
  move.fly ? room(g, Math.max(...move.fly.map(k => k[1][0]))) : 1;

/** In the map `world`: up to a wall or the floor's edge, less his own length lying past his hips. */
export const roomIn =
  (world: World): Room =>
  (g, far) => {
    const most = far + ROOM.length;
    const on = way(g, [0, 1, 0]);
    let free = most;
    for (const up of ROOM.heights) {
      for (const side of [-ROOM.half, ROOM.half]) {
        free = Math.min(free, ray(world, spot(g, [side, 0, up]), on, most));
      }
    }
    const { over, step, level } = ROOM;
    for (let d = step; d < free; d += step) {
      const drop = ray(world, spot(g, [0, d, over]), [0, -1, 0], 2 * over) - over;
      if (Math.abs(drop) > level) {
        free = d - step;
      }
    }
    return Math.min(Math.max(free - ROOM.length, 0) / far, 1);
  };
