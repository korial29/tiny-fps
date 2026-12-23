// What a match is played with (moved out of tactics.ts, 2026-12-22). No DOM.
import type { Force, Shop } from './force';

/**
 * What a match is played with (mount.ts, 2026-12-20), by side: the hero's (`mine`) and the enemy
 * commander's (`foe`). Each unset part is the demo's.
 */
export interface TacticsSetup {
  /** Each side's budget and kinds (SHOP: BUDGET over SQUAD_TYPES). */
  mine?: Shop;
  foe?: Shop;
  /** The enemy's force, by index into its kinds: drawn from `seed` in its shop when unset. */
  foeForce?: Force;
  /** The hero's side starts each match holding the point nearest its landing zone. */
  defend?: boolean;
  /**
   * The player's own body armed at this rank with all its weapons, as his ranked profile gives
   * (the conquest's offensive, 2026-12-20): his squads' fighters keep their kinds' loadouts.
   */
  heroRank?: number;
  /** The level the fighters of the side opposite the player's play at (0 to 7): the room's when unset. */
  foeSkill?: number;
}
