// The conquest's region bonuses (the user, 2026-12-18): a player holding all 3 territories of a
// region gets its bonus in every conquest match, for himself alone (not his bots). The conquest
// lists them (client/conquest/perks.ts), the join carries them (PlayerInfo.perks), and the kit of
// a ranked room reads them (kitOf(), kit.ts), so the host and the predictor play them alike.
import { TICK_HZ } from '../constants/core';

/** The bonuses, one a region, by the region's key (client/conquest/data.ts REGIONS), in ring order. */
export const PERKS = ['highline', 'landfall', 'tranquility', 'seraphfall'] as const;
export type Perk = (typeof PERKS)[number];

/** Highline's: armour points on top of his rank's at each spawn, ARMOR_MAX at most (the user, 2026-12-18). */
export const PERK_ARMOR = 1;
/** Landfall's: health added to his class's and his rank's (the user, 2026-12-18). */
export const PERK_HP = 2;
/** Seraphfall's: ticks his count down (DOWN_TICKS) ends sooner, 1 s (the user, 2026-12-18). */
export const PERK_EARLY = TICK_HZ;
// Tranquility's: the officer's escort follows him from rank 1 (escort/index.ts owed()).
