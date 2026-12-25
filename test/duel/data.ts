// The duels' numbers (npm run duel, docs/BOTS.md#duels): short fights of two armies of the conquest,
// class against class, to balance the classes without a whole match.
import { ROLE } from '../../src/shared/kit';

/** The classes that fight, by the name the options and the table give them. */
export const CLASSES = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  hunter: ROLE.HUNTER,
} as const;
export type ClassName = keyof typeof CLASSES;

/** The pairs of `npm run duel`. */
export const PAIRS: readonly (readonly [ClassName, ClassName])[] = [
  ['marine', 'ninja'],
  ['hunter', 'ninja'],
  ['hunter', 'marine'],
];

/** The squads that fight, by index into an army's kinds: the whole army, or two squads of one kind. */
export const SQUADS = { army: [0, 1, 2], assault: [0, 0], scouts: [1, 1], heavy: [2, 2] } as const;
export type SquadsName = keyof typeof SQUADS;

/** The maps fought on, in turn: open ones, as a tactics match's. */
export const DUEL_MAPS: readonly string[] = ['highline', 'seraphfall'];

/** What `npm run duel` plays unless told otherwise. */
export const DEFAULTS = { fights: 30, rank: 7, seed: 1 } as const;

/** Seconds a fight lasts at most: then the side with more fighters up wins. */
export const LIMIT = 60;
/** The level of both sides' bots (Rules.botSkill), the tactics' own troops'. */
export const LEVEL = 4;

/** Metres between the two armies at the start, the least and the most. */
export const APART: readonly [number, number] = [40, 60];
/** Metres from the middle of the map a fight's middle is drawn within. */
export const FIELD = 45;
/**
 * Metres between two squads of an army in its line, the second where the first has no place. 15 m reads
 * as the full matches do (2026-12-25, docs/BOTS.md): at 6 m the armies met in one knot, where the
 * ninja's bombs made 40 % of his kills, against 13 % in a match.
 */
export const LINES: readonly number[] = [15, 12];
/** Metres between a squad's middle and its fighters. */
export const RING = 2;
/** The most the two armies' floors, and a fighter's and his army's, differ in height. */
export const [STEEP, UNEVEN] = [3, 1.5];
/** Places drawn for each width of the line; then the fight goes to another map, NEXT seeds further. */
export const [TRIES, NEXT] = [600, 7919];
/** Seconds between two looks at the squads' orders. */
export const LOOK = 1;
/** Seeds in a row on the same open map: a map takes longer to build than a fight to play. */
export const BLOCK = 10;
