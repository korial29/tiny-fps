// The rank ladder's arithmetic, apart from the classes (kit.ts reads hpBonus(), so this file reads
// no kit). Pure integer maths: the host and the client agree on every value.
import { ARMOR_STEPS, HP_STEPS, RANK_MAX, SKILL_TOP, XP_RANKS } from './data';
import type { ArmorPiece } from './data';

/** A rank sent by a peer, an integer from 1 to RANK_MAX; anything else reads 1. */
export const rankFrom = (v: unknown): number =>
  typeof v === 'number' && Number.isInteger(v) ? Math.max(1, Math.min(RANK_MAX, v)) : 1;

/** The rank `xp` reaches: the highest whose threshold it meets. */
export const rankOf = (xp: number): number => {
  let r = 1;
  while (r < RANK_MAX && xp >= XP_RANKS[r]) {
    r++;
  }
  return r;
};

/** The health a rank adds to the class's own. */
export const hpBonus = (rank: number): number =>
  HP_STEPS.reduce((hp, [at, more]) => (rank >= at ? hp + more : hp), 0);

/** The armour pieces a rank wears, in the order of ARMOR_STEPS. */
export const piecesOf = (rank: number): ArmorPiece[] =>
  ARMOR_STEPS.flatMap(([at, piece]) => (rank >= at ? [piece] : []));

/** The armour points a rank spawns with: one a piece. */
export const armorOf = (rank: number): number => piecesOf(rank).length;

/** A bot's rank from its skill (Rules.botSkill), 0 the lowest. */
export const botRank = (skill: number): number =>
  rankFrom(1 + Math.round((Math.max(0, Math.min(SKILL_TOP, skill)) * (RANK_MAX - 1)) / SKILL_TOP));
