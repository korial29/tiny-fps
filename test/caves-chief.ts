// Test helper: the guards' chief in the small caves (caves.ts), his men with him or he alone.
import type { Arena, CavesDef, Lair } from '../src/shared/caves/types';
import { ROLE } from '../src/shared/kit';
import type { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import { isGuard } from '../src/shared/survival/crawler/kits';
import type { PlayerState } from '../src/shared/types';
import { act, ambush, caves, walk } from './caves';

const at = (x: number, z: number): Lair => ({ at: [x, 1, z], yaw: 0, on: 'floor' });
/** The ground they keep to in the small caves, its centre their chief's. */
export const arena: Arena = { at: [0, 1, -8], r: [44, 41] };
/** Their chief at its centre, `men` round him, the first two of whom attack first. */
export const clearing = (role: number = ROLE.MARINE, men = 5, over: Partial<CavesDef> = {}) => {
  const all = caves(
    {
      ambushes: [
        ambush({
          on: { min: [-50, 0, -50], max: [50, 5, 50] },
          kind: 'guard',
          count: men + 1,
          chief: true,
          first: 2,
          lairs: [at(0, -8), at(8, -8), at(-8, -8), at(8, -16), at(-8, -16), at(0, -18)],
          arena,
        }),
      ],
      ...over,
    },
    role,
  );
  // In the first part still: a death there starts it afresh.
  walk(all.room, all.man, 31);
  // They are in their places, and he on their ground: the fight starts.
  act(all.room, all.man);
  return all;
};
export const guards = (room: Room): Player[] =>
  room.players().filter(p => isGuard(p.info) && !p.state.down);
export const chiefOf = (room: Room): Player => guards(room).find(p => p.info.chief)!;
export const men = (room: Room): Player[] => guards(room).filter(p => !p.info.chief);
/** He alone is left. */
export const alone = (role?: number, over?: Partial<CavesDef>) => {
  const all = clearing(role, 0, over);
  return { ...all, chief: chiefOf(all.room) };
};
export const place = (p: Player, x: number, z: number, yaw = 0) =>
  Object.assign(p.state, { x, y: 1, z, vx: 0, vy: 0, vz: 0, yaw });
export const gap = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.z - b.z);
