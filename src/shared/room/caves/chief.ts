// Where the caves' guards fight (docs/CAVES.md "The chief"; the user, 2026-12-30: "the fight must take place in the plain; the
// boss stays there, at the centre"): the ground they keep to, the centre their chief holds, and what they do while the
// player is outside it. How they go and fight is the bots' (bot/halberd/).
import { outward, placeToward } from '../../caves/arena';
import { FOUND, KEEPS, LULL } from '../../caves/data';
import type { Arena } from '../../caves/types';
import type { Sight } from '../../bot/types';
import type { Room } from '../../room';
import type { PlayerState } from '../../types';
import type { Player } from '../shared';
import { due, fights, open } from '../chief/specials';
import { arenaOf, hangsBack, outside } from './ward';

type Told = Pick<Sight, 'chief' | 'order' | 'arena' | 'stands'>;

/** Whether he leaves the player the time to take the third weapon, his last man down (LULL): he stays at his place, and strikes who comes within his reach. */
export const lulls = (room: Room, p: Player): boolean => {
  const { state, alone, duel } = room.ctf.caves!;
  return (
    !duel &&
    !(state.found & FOUND.third) &&
    state.def.finds.some(f => f.kind === 'third') &&
    p.state.hp > room.kit(p).hp - LULL.hurt &&
    (!state.offered || room.ticks < alone + LULL.ticks)
  );
};

/** Their chief's: his place at the centre while his men fight, with the player outside, and between two attacks. */
const leads = (
  room: Room,
  p: Player,
  arena: Arena,
  man: Player | undefined,
  out: boolean,
): Told => {
  const held = hangsBack(room, p);
  const { plan, duel } = room.ctf.caves!;
  // He does not wait at home with a special for one behind a rock, or out of its reach: he comes for him.
  // An attack or a special over, he goes all the way back before he comes at him again.
  if (p.bot!.spent || duel?.act) {
    plan.away = true;
  } else if (Math.hypot(p.state.x - arena.at[0], p.state.z - arena.at[2]) < KEEPS.back) {
    plan.away = false;
  }
  const home =
    held || out || !man || plan.away || lulls(room, p) || (due(room) && open(room, p, man));
  return {
    ...{ arena, chief: { held } },
    order: { to: arena.at, ...(!home && { foe: man.info.id }) },
  };
};

/** With the player outside his men wait for him, a line across his way in. */
const waits = (room: Room, p: Player, arena: Arena, man: PlayerState): Told => {
  const { owner, joined } = room.ctf.caves!;
  const i = owner.get(p.info.id);
  const line = room
    .players()
    .filter(q => owner.get(q.info.id) === i && joined?.has(q.info.id) && !q.state.down);
  const round = (line.indexOf(p) - (line.length - 1) / 2) * KEEPS.apart;
  return { arena, order: { to: placeToward(arena, man, KEEPS.line, round) } };
};

/** What one of the guards, `p`, is told as he thinks; nothing when he is none, or keeps to no ground. */
export const guardSight = (room: Room, p: Player, players: readonly Player[]): Told => {
  const { owner, state, posts, joined } = room.ctf.caves!;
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
  if (!joined?.has(p.info.id)) {
    // By his chief still, his face to the player.
    return { arena, stands: true, order: { to: posts.get(p.info.id) ?? arena.at } };
  }
  return out ? waits(room, p, arena, man.state) : { arena };
};

/** One tick of his fight alone (room/caves.ts prowl()): there while he is up, his men down and the player on his feet, till the last blow has fallen on him. */
export const fightOn = (room: Room, players: readonly Player[], man: Player): void => {
  const caves = room.ctf.caves!;
  const p = players.find(o => o.info.chief && !o.state.down && caves.owner.has(o.info.id));
  if (!p || man.state.down || caves.yielded || hangsBack(room, p)) {
    caves.duel = undefined;
    return;
  }
  if (!caves.state.offered) {
    [caves.state.offered, caves.alone] = [true, room.ticks];
  }
  if (lulls(room, p)) {
    return;
  }
  const arena = arenaOf(room, p);
  // From his place, and at one who is on his ground.
  const placed = !arena || outward(arena, p.state) < KEEPS.home;
  fights(room, p, [man], man, late => (late || (due(room) && placed)) && !outside(room, p, man));
};
