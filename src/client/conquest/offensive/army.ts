// The offensive's armies and budgets (data.ts; the user, 2026-12-20): what the tactics match of a
// conquest's pending offensive is handed (src/shared/tactics/match.ts TacticsOptions), and the stars its end
// earns. Pure, no DOM; the conquest's page mounts the tactics with it.
import { KITS } from '../../../shared/kit';
import { hash } from '../../../shared/maths/hash';
import { RANK_MAX } from '../../../shared/rank/data';
import { classOf, weaponsOf } from '../../../shared/rank';
import { held } from '../enemy';
import { rulesOf, tierOf } from '../state';
import type { Conquest } from '../types';
import {
  ENEMY_BUDGETS,
  ENEMY_RANKS,
  FIGHTERS,
  KINDS,
  LOADOUTS,
  PLAYER_BUDGET,
  SQUAD_RANK,
} from './data';

/** A kind of squad, as the tactics take it (src/shared/tactics/data.ts SquadKind). */
export interface ArmyKind {
  name: string;
  role: number;
  size: number;
  cost: number;
  about: string;
  rank: number;
  weapons?: readonly string[];
}

const NUMBERS = ['', 'One', 'Two', 'Three', 'Four'];

/**
 * The three kinds of a faction's army (KINDS) at `rank`, SQUAD_RANK at least: its class alone,
 * each squad with the weapons of its loadout (LOADOUTS) that the rank unlocks, every one of the
 * rank's when none is.
 */
export const armyOf = (role: number, rank: number): ArmyKind[] => {
  const r = Math.max(SQUAD_RANK, Math.min(RANK_MAX, Math.floor(rank)));
  const unlocked = weaponsOf(classOf(KITS[role]), r);
  return KINDS.map((k, i) => {
    const carried = LOADOUTS[role][i].filter(w => unlocked.includes(w));
    const weapons = carried.length ? carried : unlocked;
    return {
      name: k.name,
      role,
      size: k.size,
      cost: k.cost,
      about: `${NUMBERS[k.size]} ${FIGHTERS[role]}, ${k.about}: ${weapons.join(', ')}.`,
      rank: r,
      weapons,
    };
  });
};

/** The player's budget: PLAYER_BUDGET's base, by rank and by territory held, capped. */
export const playerBudget = (c: Conquest, rank: number): number =>
  Math.min(
    PLAYER_BUDGET.max,
    PLAYER_BUDGET.base + PLAYER_BUDGET.rank * rank + PLAYER_BUDGET.held * held(c, c.role).length,
  );

/** The rival's budget by the conquest's tier (ENEMY_BUDGETS). */
export const enemyBudget = (c: Conquest): number => ENEMY_BUDGETS[tierOf(c)];

/**
 * The tactics match of the pending offensive (src/shared/tactics/match.ts TacticsOptions, without the game's
 * options, the page's): its territory's map (a generated variant's seed on a lesser territory),
 * both armies (troops at SQUAD_RANK at least, the rival's by ENEMY_RANKS), the rival's force drawn from the turn's seed, and a defence on a counter-attack.
 */
export const offensiveOf = (c: Conquest, rank: number) => {
  const p = c.pending!;
  const rules = rulesOf(c)!;
  return {
    map: rules.map,
    ...(rules.seed === undefined ? {} : { mapSeed: rules.seed }),
    seed: Math.floor(hash(c.turn, c.seed, 0x0ff) * 2 ** 31),
    player: { kinds: armyOf(c.role, rank), budget: playerBudget(c, rank) },
    enemy: { kinds: armyOf(p.enemy!, ENEMY_RANKS[tierOf(c)]), budget: enemyBudget(c) },
    // The conquest's level (the user, 2026-12-21): the rival's fighters and budget follow it.
    foeSkill: c.skill,
    ...(p.kind == 'counter' ? { defend: true } : {}),
    // His own body as his profile arms him; the tactics' readout of draws is the page's alone.
    heroRank: rank,
    readout: false,
  };
};

/** What the tactics tell of a match's end (src/shared/tactics/result.ts TacticsResult). */
export interface OffensiveEnd {
  won: boolean;
  /** The winning team, -1 for a draw; unset, a defeat is a loss. */
  winner?: number;
  reason: 'points' | 'wipe' | 'time';
  squadsLost: number;
  heroDowns: number;
}

/**
 * The stars of an offensive (stars.ts, a bit each; the user, 2026-12-20): no squad lost, won
 * before the clock, the hero never down. A defeat earns none.
 */
export const offensiveStars = (r: OffensiveEnd): number =>
  r.won
    ? (r.squadsLost == 0 ? 1 : 0) | (r.reason != 'time' ? 2 : 0) | (r.heroDowns == 0 ? 4 : 0)
    : 0;
