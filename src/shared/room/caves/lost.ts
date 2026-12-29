// One of the brood he has lost (docs/CAVES.md "Rules"; caves/data.ts LOST): stuck somewhere, or left behind. One he has to
// kill to go on comes out of a lair near him, one he may run from is gone: neither holds back the next of the brood.
import { LOST } from '../../caves/data';
import type { Lair } from '../../caves/types';
import { PLAYER_H } from '../../constants/core';
import { eyeHeight } from '../../physics';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import { hidden } from '../../world';
import type { Player } from '../shared';
import { broodOf } from './body';
import { settle, waiting } from './lairs';

const apart = (a: Lair['at'], { x, y, z }: PlayerState): number =>
  Math.hypot(a[0] - x, a[1] - y, a[2] - z);

/** Whether he sees no part of what stands at `at`, its feet there. */
const unseen = (room: Room, him: PlayerState, [x, y, z]: Lair['at']): boolean =>
  hidden(room.world, [him.x, him.y + eyeHeight(him), him.z], [x, y + PLAYER_H / 2, z]);

/** The nearest lair on a floor, LOST.NEAR metres off or more, that he does not see. */
const outlet = (room: Room, him: PlayerState): Lair | undefined =>
  room.ctf
    .caves!.state.def.ambushes.flatMap(a => a.lairs)
    .filter(l => l.on === 'floor' && apart(l.at, him) > LOST.NEAR && unseen(room, him, l.at))
    .sort((a, b) => apart(a.at, him) - apart(b.at, him))[0];

/** One look at the brood after `man`, every LOST.EVERY ticks: those that go, for the room to dismiss. */
export const stray = (room: Room, man: PlayerState): Player[] => {
  const { lost, owner, state } = room.ctf.caves!;
  if (room.ticks % LOST.EVERY) {
    return [];
  }
  return broodOf(room).filter(p => {
    const { id } = p.info;
    const i = owner.get(id);
    const at: Lair['at'] = [p.state.x, p.state.y, p.state.z];
    if (i === undefined || p.state.down || waiting(room, p) || !unseen(room, man, at)) {
      lost.delete(id);
      return false;
    }
    const since = lost.get(id) ?? room.ticks;
    lost.set(id, since);
    if (room.ticks - since < LOST.TICKS) {
      return false;
    }
    if (!state.def.ambushes[i].hold) {
      return true;
    }
    const lair = outlet(room, man);
    if (lair) {
      settle(room.world, p.state, lair, state.def.ambushes[i].kind);
      lost.delete(id);
    }
    return false;
  });
};
