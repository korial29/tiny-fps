// Deathmatch's spawns, the host's alone: the client cannot tell where the enemies are.
import { havenFor, startFor } from '../deathmatch/havens';
import { respawn } from '../physics';
import type { PlayerState } from '../types';
import type { Player } from './shared';
import type { Room } from '../room';

/** Where player `id` comes in (at the `start`, or back once down), away from those of `others` who are up, looking at the map's middle. */
export const haven = (
  room: Room,
  id: number,
  others: readonly PlayerState[],
  start = false,
): Pick<PlayerState, 'x' | 'y' | 'z' | 'yaw'> => {
  const foes = others.filter(o => o.id !== id && !o.down);
  const [x, y, z] = (start ? startFor : havenFor)(room.world, foes, [room.ticks, id]);
  const [a, b] = room.world.def.teams.map(t => t.base);
  // Yaw zero faces -z.
  const yaw = Math.atan2(x - (a[0] + b[0]) / 2, z - (a[2] + b[2]) / 2);
  return { x: Math.fround(x), y: Math.fround(y), z: Math.fround(z), yaw: Math.fround(yaw) };
};

/** Player `p` has lain his time: back on his feet at a haven, looking where he looked (EV.RESPAWN). */
export const comeBack = (room: Room, p: Player): void => {
  const others = room.players().map(q => q.state);
  respawn(p.state, room.world, p.info.team, room.kit(p));
  const { x, y, z } = haven(room, p.info.id, others);
  Object.assign(p.state, { x, y, z });
};
