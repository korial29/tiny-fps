// The chief of the caves' guards as a hit finds him (docs/CAVES.md "The chief"; the user, 2026-12-30: "the boss to beat last"):
// while he hangs back his halberd's blade turns everything aside, and once he fights nothing keeps him stumbling. Its own file
// beside chief.ts: the room's hits read it in every match, whose bundle has no caves (host.ts).
import { CHIEF } from '../../caves/data';
import type { ServerText } from '../../protocol/text';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** Whether `p` is the guards' chief and hangs back still: one of his men is up, or yet to come. */
export const hangsBack = (room: Room, { info, state }: Player): boolean => {
  const { caves } = room.ctf;
  if (!info.chief || !caves || state.down) {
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

/** Whether `foe` turns a hit of `by` aside so: all are told, to see and hear it, as of a katana's block (melee.ts fend()). */
export const turned = (room: Room, foe: Player, by: Player | undefined): boolean => {
  if (!by || !hangsBack(room, foe)) {
    return false;
  }
  const { chief } = room.ctf.caves!;
  if (room.ticks >= chief.told + CHIEF.tell) {
    chief.told = room.ticks;
    const text = JSON.stringify({
      t: 'fend',
      by: by.info.id,
      who: foe.info.id,
    } satisfies ServerText);
    room.players().forEach(q => q.conn.send(text));
  }
  return true;
};

/** He stumbles for `ticks`: for CHIEF.firm more nothing but a parry makes him stumble again. */
const steadies = (room: Room, p: Player, ticks: number): void => {
  if (p.info.chief && room.ctf.caves) {
    room.ctf.caves.chief.firm = room.ticks + ticks + CHIEF.firm;
  }
};

/** A parry has thrown `p` back for `ticks`: the chief is open to cuts so long. */
export const opens = (room: Room, p: Player, ticks: number): void => {
  steadies(room, p, ticks);
  if (p.info.chief && room.ctf.caves) {
    room.ctf.caves.chief.open = room.ticks + ticks;
  }
};

/** What a cut takes from `foe`, times itself: less from the chief, but more while he is open. */
export const bared = (room: Room, foe: Player): number =>
  !foe.info.chief ? 1 : room.ticks < (room.ctf.caves?.chief.open ?? 0) ? CHIEF.open : CHIEF.cuts;

/** Whether a cut or a shove that throws a man for `ticks` makes `foe` stumble: any but the chief, and him now and then. */
export const sways = (room: Room, foe: Player, ticks: number): boolean => {
  const { caves } = room.ctf;
  if (!foe.info.chief || !caves) {
    return true;
  }
  if (hangsBack(room, foe) || room.ticks < caves.chief.firm) {
    return false;
  }
  steadies(room, foe, ticks);
  return true;
};
