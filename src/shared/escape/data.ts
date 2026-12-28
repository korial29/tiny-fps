// The escape's numbers (Rules.escape, docs/ESCAPE.md; the main session's proposal of 2026-12-28, to
// tune by the user's play). Metres and host ticks.
import { TICK_HZ } from '../constants/core';
import type { ClassKey } from '../rank';
import type { Find } from './types';

/** The arena it is played on (WorldDef.escape, src/shared/cells/). */
export const ESCAPE_MAP = 'cells';

/** The rank his health comes from, whatever his profile's. */
export const ESCAPE_RANK = 1;

/** The bit of EscapeState.found each find sets. */
export const FOUND: { readonly [K in Find['kind']]: number } = { first: 1, second: 2 };

/** What each find gives a class, ids of UNLOCKS. The rifle comes with its grenades (rank/index.ts ARMS). */
export const FIND_ARMS: { readonly [C in ClassKey]: { readonly [K in Find['kind']]: string[] } } = {
  marine: { first: ['pistol'], second: ['rifle'] },
  ninja: { first: ['katana'], second: ['shuriken'] },
  hunter: { first: ['blades', 'pistol'], second: ['harpoon'] },
  xeno: { first: [], second: [] },
};

/** Metres round a find where he takes it. */
export const FIND_R = 1.2;

/** The guards' level (Rules.botSkill): the lowest. */
export const ESCAPE_SKILL = 0;
/** Players the room holds at most: SneakState.aware has a bit for 16 ids. */
export const ESCAPE_FIELD = 16;

/** The flight's reinforcements: on their feet at once at most, in all, and the ticks between two. */
export const RESERVE = 3;
export const RESERVE_ALL = 8;
export const RESERVE_EVERY = 6 * TICK_HZ;
/** Metres from him under which a gate brings nobody in. */
export const GATE_NEAR = 10;
/** Ticks between two calls of the flight's alarm, which tell the guards it woke where he is. */
export const CRY_EVERY = 5 * TICK_HZ;
