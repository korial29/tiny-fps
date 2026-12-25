// The conquest's offensive (the user, 2026-12-20): a mission played on the tactics layer
// (demo/rts/), the player's squads against a rival's. Its tuned numbers; army.ts reads them.
import { ROLE } from '../../../shared/kit';
import type { SquadKind } from '../../../shared/tactics/data';
import type { Trait } from '../../../shared/types';

/** A kind of squad of an army, as the tactics take it. */
export interface ArmyKind extends SquadKind {
  rank: number;
}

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
 * The player's budget (the user, 2026-12-20): BASE, RANK more for each rank of his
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
 *
 * Each has a role of its own (the user, 2026-12-24): "Scouts fast, fragile, see further; Assault
 * normal, captures faster; Heavy slow, well armoured, big fire power" (its LOADOUTS); `about` says
 * what they do. The Scouts lift the fog at 55 m and in sight at 160 m, where
 * the others do at 35 and 120 (tactics/data.ts FOG_R, SIGHT_R). Tuned the same day on 54 AI matches:
 * at 6 health and 3 armour points more, kills a death were Assault 0.87, Scouts 0.63, Heavy 1.36
 * (0.98, 0.83, 1.07 without the roles), so the Scouts went to 7 health and the Heavy to 2 points more: the marine's
 * still, the other classes' since in TRAITS.
 */
export const KINDS: readonly Omit<ArmyKind, 'role' | 'rank' | 'weapons'>[] = [
  { name: 'Assault', size: 4, cost: 80, about: 'quick to take a point', capture: 1.5 },
  {
    name: 'Scouts',
    size: 3,
    cost: 60,
    about: 'fast and far-sighted, but frail',
    eyes: { near: 55, far: 160 },
  },
  { name: 'Heavy', size: 4, cost: 110, about: 'slow and well armoured' },
];

const [FAST, SLOW] = [1.2, 0.85];

/**
 * Each class's Assault, Scouts and Heavy: their pace, health and armour (KINDS' order).
 *
 * Tuned to balance the classes (the user, 2026-12-25) on the duels (`npm run duel`, docs/BOTS.md), the
 * marine the reference, whole points of a class's 8 health. With one set for all, the first class's
 * wins and its kills for each of the other's were, at rank 7: marine-ninja 70 %, 1.43; hunter-ninja 77 %,
 * 1.58; hunter-marine 63 %, 1.26 (30 fights, error 9). With these, on 100 fresh fights (error 5): 49 %,
 * 0.97; 45 %, 0.98; 49 %, 1.00. At rank 6, marine-ninja 53 %; at rank 10, 57, 53
 * and 47 % (30 fights). Rank 5 has its exception (RANK_TRAITS). A
 * fresh fighter must keep more than WOUNDS.most points in all: army.test.ts holds it from SQUAD_RANK.
 */
export const TRAITS: Readonly<Record<number, readonly (Trait | undefined)[]>> = {
  [ROLE.MARINE]: [undefined, { pace: FAST, health: 0.875 }, { pace: SLOW, armor: 2 }],
  [ROLE.NINJA]: [
    { health: 1.375 },
    { pace: FAST, health: 1.25 },
    { pace: SLOW, health: 1.375, armor: 2 },
  ],
  [ROLE.HUNTER]: [undefined, { pace: FAST, health: 0.75 }, { pace: SLOW, armor: 1 }],
};

/**
 * The traits that differ at one rank, by rank then class. The marine's Scouts get their rail gun
 * at 6: before it, at rank 5, the ninja's TRAITS left the marine 17 and 23 % of the duels (30 fights each).
 * His bonus is lower there (the main session, 2026-12-25): on 100 fresh fights (error 5) marine-ninja
 * 56 %, 1.05 kills for one; hunter-ninja 58 %, 1.15; hunter-marine, which this leaves alone, 56 %, 1.11.
 * A point less on each squad gave 65 and 71 %.
 */
export const RANK_TRAITS: Readonly<Record<number, typeof TRAITS>> = {
  5: {
    [ROLE.NINJA]: [
      { health: 1.25 },
      { pace: FAST, health: 1 },
      { pace: SLOW, health: 1.125, armor: 2 },
    ],
  },
};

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

/** A class's fighters in its kinds' lines. */
export const FIGHTERS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]: 'marines',
  [ROLE.NINJA]: 'ninjas',
  [ROLE.HUNTER]: 'hunters',
};
