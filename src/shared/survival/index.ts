// Survival (the user, 2026-11-29): the humans hold out together against waves of xenomorph bots.
// The room keeps its two teams so that every foe test stays as it is: the humans are team 0, the
// xenomorphs team 1. Only the look is neutral: no flag, the humans and every base white, the
// xenomorphs red (XENO_COLOR).
import { ROLE } from '../kit';
import type { Rules } from '../types';

/** The game modes a room plays, capture the flag first (the default). */
export const MODES = ['ctf', 'survival'] as const;
export type GameMode = (typeof MODES)[number];

/** What the humans, their allied bots and every base wear in survival, in place of the team colours. */
export const NEUTRAL_COLOR = '#ffffff';

/** The xenomorphs' colour in survival: red, told apart at once from the white allied bots (the user, 2026-11-29). */
export const XENO_COLOR = '#ff3d4f';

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

/** Seconds a human lies down before he is back (the user, 2026-11-29: 8 s, so a group can be overrun). */
export const SURVIVAL_DOWN = 8;

/**
 * Seconds a fallen xenomorph's body and its pool of acid last (the user, 2026-11-30: they cluttered
 * the view until the next wave); it lies, out of sight, until the next wave brings it back.
 */
export const XENO_ROT = 5;

/** Seconds between two waves: after the last xenomorph of one is down, or the first wave's wait. */
export const WAVE_BREAK = 5;

/** Seconds a wave lasts at most: past them the next one comes on top of what is left. */
export const WAVE_TIME = 60;

/** Metres from every human a xenomorph comes in at least, out of his sight when the map allows. */
export const LAIR_CLEAR = 30;

/**
 * The xenomorphs of wave `n` (from 1) against `humans`: one more per human each wave, so a lone
 * marine meets 2, 3, 4…, four of them 8, 12…, never past `room` (the places the humans leave).
 */
export const waveSize = (n: number, humans: number, room: number): number =>
  Math.max(0, Math.min(room - humans, humans * (n + 1)));

/** The bots' skill in wave `n`: one level more a wave from the room's, at most 7 (persona.ts). */
export const waveSkill = (n: number, skill: number): number =>
  Math.min(7, skill + Math.max(0, n - 1));

/** How much faster the xenomorphs of wave `n` run than the first's: 5 % a wave. */
export const wavePace = (n: number): number => 1 + 0.05 * Math.max(0, n - 1);

/** How much harder their claws strike in wave `n`: 20 % a wave, rounded to whole health. */
export const waveBite = (n: number, hp: number): number =>
  Number.isFinite(hp) ? Math.round(hp * (1 + 0.2 * Math.max(0, n - 1))) : hp;

/**
 * A survival xenomorph's health, half the class's XENO_HP (the user, 2026-11-29: they come in
 * numbers, so each goes down sooner).
 */
export const SURVIVAL_XENO_HP = 6;
