// The Jarl's cinematic in the room (boss/wave.ts INTRO; the user, 2027-01-01): the host owns its time, as the caves' scenes
// (room/caves.ts watching(), waits()). From the first person's first input (room/boss.ts awaits()) the room stands still for
// it, once a match; any person's fresh key past SKIP_AFTER ends it. His guards set off as it ends.
import { ACT } from '../../boss/data';
import { INTRO, filmed } from '../../boss/wave';
import { SKIP_AFTER } from '../../caves/data';
import type { Input } from '../../types';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** An input during the cinematic: it moves nobody. False when none plays: the step goes on. */
export const watches = (room: Room, p: Player, i: Input): boolean => {
  const throne = room.ctf.boss;
  if (!throne || room.ctf.over || !filmed(throne)) {
    return false;
  }
  if (!p.bot) {
    // A key held since before is no press: each person's own last input says which are new.
    const was = throne.presses.get(p.info.id);
    throne.skip ||= INTRO - throne.t >= SKIP_AFTER && was !== undefined && !!(i.keys & ~was);
    throne.presses.set(p.info.id, i.keys);
  }
  return true;
};

/** Whether the room stands still this tick for the cinematic, which goes on. */
export const films = (room: Room): boolean => {
  const throne = room.ctf.boss;
  if (!throne?.seated || room.ctf.over || !filmed(throne)) {
    return false;
  }
  if (throne.skip || --throne.t <= 0) {
    throne.go(ACT.WATCH);
  }
  return true;
};
