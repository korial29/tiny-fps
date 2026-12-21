// The conquest's offensive (the user, 2026-12-20): a mission played on the tactics layer
// (demo/rts/), the player's squads against a rival's. Its tuned numbers; army.ts reads them.
import { ROLE } from '../../../shared/kit';

/**
 * The regions whose territories may draw the offensive (data.ts POOLS): Highline, the map the
 * tactics were built on (the user, 2026-12-20), and Tranquility, whose buildings stand on slabs
 * over its crater (lot 4, 2026-12-20, the main session: src/shared/tactics/buildings/site/relief.ts), and
 * Seraphfall, A and C in Hell, B on the body (the Seraphfall lot, 2026-12-20: src/shared/tactics/buildings/site/seraph.ts), and
 * Landfall, on its generated variants' dry sand (lot 5, 2026-12-20, the main session): its
 * capital, which plays the assault on the beachhead (data.ts capitalMode()), never draws it
 * (enemy.ts offensiveOn()).
 */
export const OFFENSIVE_REGIONS: ReadonlySet<string> = new Set([
  'highline',
  'tranquility',
  'seraphfall',
  'landfall',
]);

/**
 * The player's requisition budget (the user, 2026-12-20): BASE, RANK more for each rank of his
 * profile, HELD more for each territory he holds, MAX at most.
 */
export const PLAYER_BUDGET = { base: 240, rank: 15, held: 10, max: 400 } as const;

/**
 * The rival's budget by the conquest's tier (state.ts tierOf()): from a little over the tactics
 * page's 250-point force to past a full one. A defence raises it by the tactics' DEFEND_BONUS.
 */
export const ENEMY_BUDGETS: readonly number[] = [260, 300, 340];

/**
 * The squads are troops, not the hero (the main session, 2026-12-20): their fighters drop with
 * their kind's loadout at SQUAD_RANK at least, the tactics page's DROP_RANK (src/shared/tactics/data.ts,
 * army.test.ts holds them equal), so no army is pistols and blades alone. The hero's own body
 * keeps the player's rank.
 */
export const SQUAD_RANK = 5;

/** The rival's troops' rank by the conquest's tier (state.ts tierOf()), SQUAD_RANK at least. */
export const ENEMY_RANKS: readonly number[] = [5, 6, 7];

/**
 * The three kinds of squad of an army, the faction's class alone (the user, 2026-12-20): sizes and
 * costs as the tactics page's (src/shared/tactics/data.ts SQUAD_TYPES, army.test.ts holds them equal).
 */
export const KINDS = [
  { name: 'Assault', size: 4, cost: 80, about: 'the line' },
  { name: 'Scouts', size: 3, cost: 60, about: 'light and fast' },
  { name: 'Heavy', size: 4, cost: 110, about: 'the heavy guns' },
] as const;

/**
 * Each class's weapons by kind, as rank/data.ts UNLOCKS names them, in the order of preference: a
 * squad carries those of them its rank unlocks (rank/index.ts grant()), all its rank's when none.
 */
export const LOADOUTS: Readonly<Record<number, readonly (readonly string[])[]>> = {
  [ROLE.MARINE]: [
    ['rifle', 'pistol', 'katana'],
    ['pistol', 'katana', 'rail'],
    ['flak', 'rocket', 'rifle'],
  ],
  [ROLE.NINJA]: [
    ['yumi', 'shuriken', 'katana'],
    ['katana', 'shuriken', 'kusarigama'],
    ['bombs', 'yumi', 'katana'],
  ],
  [ROLE.HUNTER]: [
    ['harpoon', 'pistol', 'blades'],
    ['blades', 'pistol', 'disc'],
    ['cannon', 'laser', 'disc', 'harpoon'],
  ],
};

/** A class's fighters in the requisition's lines. */
export const FIGHTERS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]: 'marines',
  [ROLE.NINJA]: 'ninjas',
  [ROLE.HUNTER]: 'hunters',
};
