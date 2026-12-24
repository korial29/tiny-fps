// The blows of the kusarigama's sickle (the user, 2026-12-03), on the host: a sweep of the reaping
// (ninja/hook.ts tells when), and its strike on the foe the chain has pulled in (room/hook.ts).
import { strike } from '../blade';
import { felled } from '../gun';
import { HOOK_CUT, REAP } from '../ninja/constants';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { FALL, LIMB } from '../types';
import type { Player } from './shared';
import type { Room } from '../room';

/** The sickle of `p` takes `hp` from `foe`, thrown away from `p` if it puts him down: whether it did. */
const bite = (room: Room, p: Player, foe: Player, hp: number): boolean => {
  const [dx, dz] = [foe.state.x - p.state.x, foe.state.z - p.state.z];
  room.acid(foe, p);
  return room.harm(
    foe,
    room.tally(foe, hp),
    p,
    FRAG.BLADE,
    felled(FALL.STRUCK, dx, dz),
    ARM.KUSARIGAMA,
  );
};

/** A sweep of `p` struck at the view tick `view`: every enemy it reaches as `p` drew him takes REAP's hp, no shock and no stumble. */
export const reap = (room: Room, p: Player, view: number | undefined) => {
  const seen = strike(room.world, p.state, room.enemies(p, view), REAP);
  const foes = room.players().filter(q => seen.some(s => s.id === q.info.id));
  if (foes.length) {
    p.state.hits = (p.state.hits + 1) & 255;
    foes.forEach(foe => bite(room, p, foe, REAP.hp));
  }
};

/** The sickle of `p` strikes the `foe` his chain has just let go of, in its reach and no wall between: one it puts down loses his head. */
export const behead = (room: Room, p: Player, foe: Player) => {
  if (strike(room.world, p.state, [foe.state], HOOK_CUT).length) {
    p.state.hits = (p.state.hits + 1) & 255;
    if (bite(room, p, foe, HOOK_CUT.hp)) {
      foe.state.lost = LIMB.HEAD;
    }
  }
};
