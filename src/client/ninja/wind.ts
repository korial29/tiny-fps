// The ninja's throwing weapon in hand (THROWN): what the simulation's state says he holds, read by
// the clock of his throws (clock.ts), his pose and combat/.
import type { PlayerState } from '../../shared/types';

/** The weapons thrown: as gun.ts names the hand's slots (2 the rail gun's: the kusarigama's chain, 3 the rifle's, 4 the pistol's), 5 the smoke bomb. */
export const THROWN = { HOOK: 2, BOMB: 3, SHURIKEN: 4, SMOKE: 5 } as const;

/**
 * The key of the bombs' draw from the sash in a set of throw motions (bomb/motions.ts DRAW): played
 * as they come to hand, a weapon's slot of no throw.
 */
export const DRAWN = 6;

/** The throwing weapon in `p`'s hand (THROWN, the bomb's for a smoke bomb), -1 for none. */
export const throwHand = (p: PlayerState): number =>
  p.down || p.fists || p.wield
    ? -1
    : p.sided
      ? THROWN.SHURIKEN
      : p.railed
        ? THROWN.HOOK
        : p.rifled
          ? THROWN.BOMB
          : -1;

/** Whether `p`, a ninja, has his bombs in hand. */
export const bombIn = (p: PlayerState) => throwHand(p) == THROWN.BOMB;

/** Whether `p`, a ninja, has his kusarigama in hand. */
export const hookIn = (p: PlayerState) => throwHand(p) == THROWN.HOOK;
