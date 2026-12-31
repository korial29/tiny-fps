// The caves' guards and their chief, there and in the Dictator's palace (docs/BOSS.md), as a hit finds them (docs/CAVES.md "The chief"; the user, 2026-12-30: "the boss to beat last"):
// while he hangs back his halberd's blade turns everything aside, and once he fights nothing keeps him stumbling. Its own file
// beside chief.ts: the room's hits read it in every match, whose bundle has no caves (host.ts).
import { outward } from '../../caves/arena';
import { CHIEF } from '../../caves/data';
import { busy } from '../../caves/chief/state';
import type { Captaincy } from '../../caves/chief/state';
import type { Arena } from '../../caves/types';
import { SPECIAL, WHIRL } from '../../caves/chief/data';
import type { ServerText } from '../../protocol/text';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** What the room keeps of the guards' chief where he is met, the caves or the Dictator's palace; none elsewhere. */
export const captaincyOf = ({ ctf: { caves, boss } }: Room): Captaincy | undefined =>
  caves ?? boss?.captain;

/** Whether `p` is the guards' chief and hangs back still: one of his men is up, or yet to come. */
export const hangsBack = (room: Room, { info, state }: Player): boolean => {
  const { caves, boss } = room.ctf;
  if (!info.chief || state.down) {
    return false;
  }
  if (boss) {
    const { guards, owed } = boss;
    return (
      owed > 0 ||
      room.players().some(q => q.info.id !== info.id && guards.includes(q.info.id) && !q.state.down)
    );
  }
  if (!caves) {
    return false;
  }
  const i = caves.owner.get(info.id);
  if (i === undefined) {
    return false;
  }
  return (
    caves.runs[i].sent < caves.state.def.ambushes[i].count ||
    room
      .players()
      .some(q => q.info.id !== info.id && caves.owner.get(q.info.id) === i && !q.state.down)
  );
};

/** The ground that `p`, one of the guards, keeps to (Ambush.arena): none in the palace, whose floor he goes all over. */
export const arenaOf = ({ ctf: { caves } }: Room, { info }: Player): Arena | undefined => {
  const i = caves?.owner.get(info.id);
  return i === undefined ? undefined : caves!.state.def.ambushes[i].arena;
};

/** Whether `by` is outside the ground that `foe`, one of the guards, fights on (Ambush.arena). */
export const outside = (room: Room, foe: Player, by: Player): boolean => {
  const arena = arenaOf(room, foe);
  return !!arena && outward(arena, by.state) > 1;
};

/** Whether `foe` is one of the guards and their fight has yet to start (room/caves/guards.ts). */
const stands = ({ ctf: { caves } }: Room, { info }: Player): boolean =>
  !!caves?.posts.has(info.id) && !caves.joined;

/**
 * Whether nothing `by` does hurts `foe`: the chief while he hangs back, and each of the guards before the fight or from outside their ground (the user,
 * 2026-12-30: the fight takes place in the plain), so that nobody picks them off from the gorge or a cleft. A glory kill under way
 * goes on, wherever it takes them.
 */
export const shrugs = (room: Room, foe: Player, by: Player | undefined): boolean =>
  hangsBack(room, foe) || (!!by && !by.state.lock && (stands(room, foe) || outside(room, foe, by)));

/** Told to all: the blow of `by`, or his `shot`, ends on the blade of `who`, or is beaten back with a `parry`. */
export const tellFend = (
  room: Room,
  by: Player,
  who: Player,
  parry = false,
  shot = false,
): void => {
  const text = JSON.stringify({
    t: 'fend',
    by: by.info.id,
    who: who.info.id,
    ...(parry && { parry }),
    ...(shot && { shot }),
  } satisfies ServerText);
  room.players().forEach(q => q.conn.send(text));
};

/** Whether `foe` turns a hit of `by` aside so: all are told, to see and hear it, as of a katana's block (melee.ts fend()). */
export const turned = (room: Room, foe: Player, by: Player | undefined): boolean => {
  if (!by || !shrugs(room, foe, by)) {
    return false;
  }
  const { chief } = captaincyOf(room)!;
  if (room.ticks >= chief.told + CHIEF.tell) {
    chief.told = room.ticks;
    tellFend(room, by, foe);
  }
  return true;
};

/** He stumbles for `ticks`: for CHIEF.firm more nothing but a parry makes him stumble again. */
const steadies = (room: Room, p: Player, ticks: number): void => {
  const his = p.info.chief && captaincyOf(room);
  if (his) {
    his.chief.firm = room.ticks + ticks + CHIEF.firm;
  }
};

/** A parry has thrown `p` back for `ticks`: the chief is open to cuts so long. */
export const opens = (room: Room, p: Player, ticks: number): void => {
  steadies(room, p, ticks);
  const his = p.info.chief && captaincyOf(room);
  if (his) {
    his.chief.open = room.ticks + ticks;
  }
};

/** What a cut or a shot takes from `foe`, times itself: more from the chief while a parry has him open, or as he gets over a special of his. */
export const bared = (room: Room, foe: Player): number => {
  const his = foe.info.chief ? captaincyOf(room) : undefined;
  const { duel } = his ?? {};
  return his && (room.ticks < his.chief.open || (duel?.act && !busy(duel))) ? CHIEF.open : 1;
};

/** Whether `foe` is the chief and the last blow has fallen on him: nothing touches him any more. */
export const spent = ({ ctf: { caves } }: Room, { info }: Player): boolean =>
  !!info.chief && !!caves?.yielded;

/**
 * Whether `hp` more would be the last of the chief's, alone: he does not die in the caves (the user, 2026-12-31), but stands with
 * one health left, his attacks over, till the tick's end, when he gets away (escape.ts).
 */
export const yields = (room: Room, foe: Player, hp: number): boolean => {
  const { caves } = room.ctf;
  const { info, state } = foe;
  if (!info.chief || !caves || state.down || state.hp > hp || hangsBack(room, foe)) {
    return false;
  }
  [caves.yielded, caves.duel] = [true, undefined];
  Object.assign(state, { hp: 1, swing: 0, charge: 0 });
  return true;
};

/** Whether `p` is the chief in his whirl, past its warning: he goes at its pace (room/waves.ts fierce()). */
export const whirling = (room: Room, { info }: Player): boolean => {
  const d = info.chief ? captaincyOf(room)?.duel : undefined;
  return d?.act === SPECIAL.WHIRL && d.t >= WHIRL.warn;
};

/** Whether a cut or a shove that throws a man for `ticks` makes `foe` stumble: any but the chief, and him now and then. */
export const sways = (room: Room, foe: Player, ticks: number): boolean => {
  const his = foe.info.chief ? captaincyOf(room) : undefined;
  if (!his) {
    return true;
  }
  // Nor does anything stop a special of his once it is told.
  if (hangsBack(room, foe) || spent(room, foe) || busy(his.duel) || room.ticks < his.chief.firm) {
    return false;
  }
  steadies(room, foe, ticks);
  return true;
};
