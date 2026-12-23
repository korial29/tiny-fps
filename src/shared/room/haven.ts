// Deathmatch's spawns and capture the flag's returns, the host's alone: the client cannot tell where the enemies are.
import { havenFor, startFor } from '../deathmatch/havens';
import { respawn } from '../physics';
import { campFor } from '../respawn/camp';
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

/**
 * Player `p` has lain his time: back on his feet, looking where he looked (EV.RESPAWN), at a haven;
 * in capture the flag at a point of his camp, far from the flag (respawn/).
 */
export const comeBack = (room: Room, p: Player): void => {
  const others = room.players().map(q => q.state);
  respawn(p.state, room.world, p.info.team, room.kit(p));
  if (room.world.camps) {
    const foes = room
      .players()
      .filter(q => q.info.team !== p.info.team && !q.state.down)
      .map(q => q.state);
    const at = campFor(room.world, p.info.team, foes, [room.ticks, p.info.id]);
    const [x, y, z] = at.map(Math.fround);
    Object.assign(p.state, { x, y, z });
    return;
  }
  const { x, y, z } = haven(room, p.info.id, others);
  Object.assign(p.state, { x, y, z });
};
