// Where the caves' guards fight (docs/CAVES.md "The chief"; the user, 2026-12-30: "the fight must take place in the plain; the
// boss stays there, at the centre"): the ground they keep to, the centre their chief holds, and what they do while the
// player is outside it. How they go and fight is the bots' (bot/halberd/).
import { placeToward } from '../../caves/arena';
import { KEEPS } from '../../caves/data';
import type { Arena } from '../../caves/types';
import type { Sight } from '../../bot/types';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import type { Player } from '../shared';
import { hangsBack, outside } from './ward';

type Told = Pick<Sight, 'chief' | 'order' | 'arena'>;

/** Whether a special attack of his is due: he takes his place for it (specials.ts). */
export const due = ({ ticks, ctf: { caves } }: Room): boolean =>
  !!caves?.duel && ticks >= caves.plan.next && caves.plan.struck;

/** Their chief's: his place at the centre while his men fight, with the player outside, and between two attacks. */
const leads = (
  room: Room,
  p: Player,
  arena: Arena,
  man: Player | undefined,
  out: boolean,
): Told => {
  const held = hangsBack(room, p);
  const home = held || out || !man || p.bot!.spent || due(room);
  return {
    ...{ arena, chief: { held } },
    order: { to: arena.at, ...(!home && { foe: man.info.id }) },
  };
};

/** With the player outside his men wait for him, a line across his way in. */
const waits = (room: Room, p: Player, arena: Arena, man: PlayerState): Told => {
  const { owner } = room.ctf.caves!;
  const i = owner.get(p.info.id);
  const line = room
    .players()
    .filter(q => owner.get(q.info.id) === i && !q.info.chief && !q.state.down);
  const round = (line.indexOf(p) - (line.length - 1) / 2) * KEEPS.apart;
  return { arena, order: { to: placeToward(arena, man, KEEPS.line, round) } };
};

/** What one of the guards, `p`, is told as he thinks; nothing when he is none, or keeps to no ground. */
export const guardSight = (room: Room, p: Player, players: readonly Player[]): Told => {
  const { owner, state } = room.ctf.caves!;
  const i = owner.get(p.info.id);
  const arena = i === undefined ? undefined : state.def.ambushes[i].arena;
  if (!arena) {
    return p.info.chief ? { chief: { held: hangsBack(room, p) } } : {};
  }
  const man = players.find(q => !q.bot && !q.state.down);
  const out = !!man && outside(room, p, man);
  if (p.info.chief) {
    return leads(room, p, arena, man, out);
  }
  return out ? waits(room, p, arena, man.state) : { arena };
};
