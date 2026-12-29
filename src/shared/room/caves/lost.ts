// One of the brood he has lost (docs/CAVES.md "Rules"; caves/data.ts LOST): stuck somewhere, or left behind. It is
// gone, and does not hold back the next of the brood.
import { LOST } from '../../caves/data';
import type { Lair } from '../../caves/types';
import { PLAYER_H } from '../../constants/core';
import { eyeHeight } from '../../physics';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import { isGuard } from '../../survival/crawler/kits';
import { hidden } from '../../world';
import type { Player } from '../shared';
import { broodOf } from './body';
import { waiting } from './lairs';

/** Whether he sees no part of what stands at `at`, its feet there. */
const unseen = (room: Room, him: PlayerState, [x, y, z]: Lair['at']): boolean =>
  hidden(room.world, [him.x, him.y + eyeHeight(him), him.z], [x, y + PLAYER_H / 2, z]);

/** One look at the brood after `man`, every LOST.EVERY ticks: those that go, for the room to dismiss. */
export const stray = (room: Room, man: PlayerState): Player[] => {
  const { lost, owner } = room.ctf.caves!;
  if (room.ticks % LOST.EVERY) {
    return [];
  }
  return broodOf(room).filter(p => {
    const { id } = p.info;
    const at: Lair['at'] = [p.state.x, p.state.y, p.state.z];
    // A guard bars the way to the ship: hiding from him does not beat him.
    if (
      !owner.has(id) ||
      p.state.down ||
      isGuard(p.info) ||
      waiting(room, p) ||
      !unseen(room, man, at)
    ) {
      lost.delete(id);
      return false;
    }
    const since = lost.get(id) ?? room.ticks;
    lost.set(id, since);
    return room.ticks - since >= LOST.TICKS;
  });
};
