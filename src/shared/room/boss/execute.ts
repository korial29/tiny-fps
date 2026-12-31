// The Dictator's execution (docs/BOSS.md; the user, 2026-12-24: as in DOOM, stunned before each next
// phase and brutally struck): the game's glory kill (room/hunter.ts feast(), room/duel.ts duel())
// takes him only while he is BROKEN; before his last bar it throws him into his next phase.
import { GLORY_HP } from '../../constants/health';
import { SHURIKEN_MAX } from '../../ninja/constants';
import { refill } from '../../rank';
import type { Kit } from '../../kit';
import type { PlayerState } from '../../types';
import type { Room } from '../../room';
import { hangsBack } from '../caves/ward';
import { byHand } from '../shared';
import type { Player } from '../shared';

/**
 * Whether a glory kill of `p` may take player `id`: anyone but the Dictator, him only when takeable(), and the caves' chief of the
 * guards, never: it would run him through just before he gets away (the user, 2026-12-31).
 */
export const mayTake = (room: Room, p: Player, id: number): boolean => {
  if (room.ctf.caves && room.players().some(q => q.info.id === id && q.info.chief)) {
    return false;
  }
  const throne = room.ctf.boss;
  // In the palace he dies as anyone (the user, 2026-12-31): at the usual threshold, for the xeno's bite too.
  const him = throne && room.players().find(q => q.info.id === id && q.info.chief);
  if (him) {
    return him.state.hp <= GLORY_HP && !hangsBack(room, him);
  }
  if (throne?.kaze.shrines.some(s => s.id === id)) {
    // A shrine is no prey.
    return false;
  }
  if (!throne || throne.boss !== id) {
    return true;
  }
  const person = room.players().some(q => byHand(q) && !q.state.down);
  return !throne.air && throne.takeable(!byHand(p), person);
};

/** Every weapon `q` carries full again, as the racks and the packs fill them (a ranked room's: refill()). */
const stock = (q: PlayerState, kit: Kit): void => {
  if (kit.rank !== undefined) {
    refill(q, kit);
    return;
  }
  const top = (has: number | undefined, full: number) => ((has ?? -1) < 0 ? -1 : full);
  q.ammo = top(q.ammo, kit.ammo);
  if (kit.ninja) {
    // His crossbow's bolts carried; its magazine (`rockets`) is swapped from them.
    q.flak = top(q.flak, kit.rocket ?? 0);
  } else {
    q.flak = top(q.flak, kit.flak ?? 0);
    q.rockets = top(q.rockets, kit.rocket ?? 0);
  }
  // The Hunter's disc and cannon and the ninja's chain are no reserve: a countdown, a thing in hand.
  if (!kit.hunter) {
    q.rifle = top(q.rifle, kit.rifle);
  }
  if (!kit.hunter && !kit.ninja) {
    q.rail = top(q.rail, kit.rail);
  }
  if (kit.ninja) {
    q.side = top(q.side, SHURIKEN_MAX);
  }
};

/**
 * The execution of `prey` by `eater` is over: true when it was the Dictator before his last bar. He
 * lives, thrown into his next phase, and its author has his health and his ammunition back. On the
 * last bar it is his death, as anyone's (false).
 */
export const thrownDown = (room: Room, prey: Player, eater: Player): boolean => {
  const throne = room.ctf.boss;
  if (!throne || throne.boss !== prey.info.id || throne.execute()) {
    return false;
  }
  const kit = room.kit(eater);
  eater.state.hp = kit.hp;
  if (!kit.xeno) {
    stock(eater.state, kit);
  }
  return true;
};
