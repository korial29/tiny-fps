// The campaign (the user, 2026-12-16): a solo tournament staged by a mad dictator, map after map,
// with one class picked for good and one bot level picked before it starts. The order, the game
// mode of each map and the lives are the user's; the bot counts, the 3 lives and the 5 waves were
// proposed and agreed the same day. The final boss comes later.
import { ROLE } from '../../shared/kit';
import type { GameMode } from '../../shared/mode';

/** A step of the tournament: the map's key in MAPS, its game mode, and `Rules.bots`. */
export interface Stage {
  map: string;
  mode: GameMode;
  /**
   * Players the bots fill the room up to (Rules.bots): 6 is the player and 5 bots in the free for
   * all, 8 is 3 allies against the waves in survival, 4 v 4 in capture the flag.
   */
  bots: number;
}

export const STAGES: readonly Stage[] = [
  { map: 'highline', mode: 'deathmatch', bots: 6 },
  { map: 'landfall', mode: 'survival', bots: 8 },
  { map: 'tranquility', mode: 'ctf', bots: 8 },
  { map: 'seraphfall', mode: 'ctf', bots: 8 },
];

/**
 * The classes a campaign can pick. The astronaut is not one: on the moon the marine and the ninja
 * become the astronaut, with the marine's kit (the user, 2026-12-16), as roleOf() already does.
 * Nor is the xenomorph: an animal makes no sense as a tournament fighter (the user, 2026-12-16).
 */
export const CLASSES: readonly number[] = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];

/** Defeats a campaign survives: at none left it starts again from the first map, class picked again. */
export const LIVES = 3;

/** Survival's stage is won by holding out this many waves. */
export const SURVIVE_WAVES = 5;

/** Bot levels, Rules.botSkill: 0 (novice) to 7 (godlike). */
export const SKILLS = 8;
