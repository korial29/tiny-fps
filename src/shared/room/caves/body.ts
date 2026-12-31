// The bodies of the caves' brood (docs/CAVES.md): who of it is in the room, and one more brought in, whatever it is.
import { Bot } from '../../bot';
import { Stalk } from '../../bot/caves/stalk';
import { AT_ONCE, BROOD_UP, CAVES_SKILL, GUARD, SQUAD } from '../../caves/data';
import type { Ambush, Lair } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { GUARD_INFO } from '../../halberd/guard';
import { classOf } from '../../rank';
import { respawn } from '../../physics';
import type { Room } from '../../room';
import { NEUTRAL_COLOR, XENOS, XENO_ROT } from '../../survival';
import { KIND, RISE, ZOMBIE_NAME } from '../../survival/crawler/data';
import { isCrawler, isGuard, isZombie } from '../../survival/crawler/kits';
import { unmask } from '../../survival/crawler/zombie';
import type { Player } from '../shared';
import { settle, waiting } from './lairs';

/** Out of the room with them. */
export const dismiss = (room: Room, out: readonly Player[]): void => {
  for (const p of out) {
    room.peers.delete(p.conn);
    room.ctf.leave(p.info.id);
    room.freed.add(p.info.id);
  }
};

export const broodOf = (room: Room): Player[] =>
  room.players().filter(p => p.bot && p.info.team === XENOS);

/** Whether it still fights, or waits to rise in a body. */
export const alive = (p: Player): boolean => !p.state.down || !!p.grave;

const kindOf = ({ info }: Player): Ambush['kind'] =>
  isCrawler(info) ? 'crawler' : isZombie(info) ? 'zombie' : isGuard(info) ? 'guard' : 'xeno';

/** Whether one more of `kind` may go after him: under BROOD_UP out of their lairs, and his class's AT_ONCE of it. */
export const spare = (room: Room, kind: Exclude<Ambush['kind'], 'guard'>): boolean => {
  const up = broodOf(room).filter(p => alive(p) && !waiting(room, p));
  const [man] = room.humans();
  const most = AT_ONCE[man ? classOf(room.kit(man)) : 'marine'][kind];
  return up.length < BROOD_UP && up.filter(p => kindOf(p) === kind).length < most;
};

/** A body for one more of the brood: a new one, else the longest fallen whose acid is gone; none while the room is full. */
const bodyFor = (room: Room): Player | undefined => {
  if (room.players().length < room.rules.maxPlayers) {
    room.enlist(room.players(), XENOS);
    return room.players().at(-1);
  }
  const lain = (p: Player) => room.rots.get(p.info.id) ?? 0;
  return broodOf(room)
    .filter(p => !alive(p) && lain(p) > XENO_ROT * TICK_HZ)
    .sort((a, b) => lain(b) - lain(a))[0];
};

/** One of `kind` in at `lair`, a zombie as the `k`th of the lost squad, a guard as their `chief` or one of his men: undefined when the room has no body for it. */
export const enter = (
  room: Room,
  kind: Ambush['kind'],
  lair: Lair,
  k: number,
  chief = false,
): Player | undefined => {
  const p = bodyFor(room);
  if (!p) {
    return undefined;
  }
  unmask(room, p);
  if (kind === 'crawler') {
    p.info.kind = KIND.CRAWLER;
  } else if (kind === 'zombie') {
    Object.assign(p.info, SQUAD[k % SQUAD.length]);
    Object.assign(p.info, { name: ZOMBIE_NAME, kind: KIND.ZOMBIE, color: NEUTRAL_COLOR });
  }
  if (kind === 'guard') {
    Object.assign(p.info, { ...GUARD_INFO, name: GUARD.name, color: NEUTRAL_COLOR });
    if (chief) {
      p.info.chief = true;
    }
  }
  respawn(p.state, room.world, XENOS, room.kit(p));
  settle(room.world, p.state, lair, kind);
  // A zombie of the squad gets up from the floor, as one of the latch's does.
  p.state.rise = kind === 'zombie' ? RISE * TICK_HZ : 0;
  const { id } = p.info;
  p.bot = new Bot(id, room.rules.botSkill ?? CAVES_SKILL);
  p.bot.stalk = kind === 'guard' ? undefined : new Stalk();
  room.rots.delete(p.info.id);
  // One of an earlier ambush, long dead, whose body it takes: no longer of it.
  room.ctf.caves!.owner.delete(p.info.id);
  return p;
};
