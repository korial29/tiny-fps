// The Hunters of a commander's squads (the user, 2026-12-24): what their bots do otherwise than a
// Hunter's bot in any other mode. They lost almost every tactics match, 1-7 to the marines and 0-8
// to the ninjas (0.61 and 0.67 kills a death), for two habits: the blades drawn at 5 m where a cut
// reaches 2.6 m, so 7 damage a squad fight between 2.5 and 5 m to a marine's 30; and warning shots,
// a rifle's 0.1 s but a harpoon's or a disc's 2 to 3 s. Without both, on the same seeds: 7-1 and 4-4
// (12-4 and 9-7, 1.09 and 0.99 kills a death, over 16 each). Pure, no DOM, no Node API.
import type { Seen, Sight } from './types';

/**
 * Metres within which a troop Hunter takes the blades (the user, 2026-12-24; MELEE's 5 before), as
 * the marine his katana. Once out they stay so OUT metres farther, as in every mode (arsenal.ts).
 */
export const TROOP_BLADES = 2.5;

/** Whether the bot is a Hunter of a commander's squad: only the tactics give orders (bot/order.ts). */
export const hunterTroop = (s: Pick<Sight, 'order' | 'kit'>): boolean =>
  !!s.order && !!s.kit?.hunter;

/** Whether the bot spares `foe` the warning shots: troop Hunter against bot, never against a hand. */
export const unwarned = (s: Pick<Sight, 'order' | 'kit'>, foe: Seen): boolean =>
  hunterTroop(s) && !foe.byHand;
