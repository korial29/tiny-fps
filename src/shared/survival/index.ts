// Survival (the user, 2026-11-29): the humans hold out together against waves of xenomorph bots.
// The room keeps its two teams so that every foe test stays as it is: the humans are team 0, the
// xenomorphs team 1. Only the look is neutral: no flag, no team colour, everyone and every base white.
import { ROLE } from '../kit';
import type { Rules } from '../types';

/** The game modes a room plays, capture the flag first (the default). */
export const MODES = ['ctf', 'survival'] as const;
export type GameMode = (typeof MODES)[number];

/** What everyone and every base wears in survival, in place of the team colours. */
export const NEUTRAL_COLOR = '#ffffff';

/** Seconds to hold out: the humans win when the clock runs out (the user, 2026-11-29). */
export const SURVIVAL_TIME = 300;

/** The humans' team in survival; the xenomorphs are the other one. */
export const HUMANS = 0;
export const XENOS = 1;

/** The mode of a rule set or of a roster's word: anything unknown plays capture the flag. */
export const modeOf = (mode: unknown): GameMode => (mode === 'survival' ? 'survival' : 'ctf');

export const isSurvival = (rules: Pick<Rules, 'mode'>): boolean =>
  modeOf(rules.mode) === 'survival';

/** A human may not be a xenomorph in survival: the class is the bots' (the user, 2026-11-29). */
export const humanRole = (role: number | undefined): number | undefined =>
  role === ROLE.XENO ? ROLE.MARINE : role;
