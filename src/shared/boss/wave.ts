// A capital boss's fight before he fights (the user, 2027-01-01: "add a guard before the bosses' fight", "the boss sends
// his guards"): INTRO, the Jarl's cinematic, the room still; ORDER, he sends his guards; WATCH, he stands at his place while red
// fights them. Nothing hurts him meanwhile. The last guard down, his own opening act comes, then his first phase. The
// Dictator's waves are of his THRONE (data.ts WAVES). Ticks, TICK_HZ a second. The page reads it too.
import { TICK_HZ } from '../constants/core';
import type { BossState } from '../types';
import { ACT } from './data';

/** The Jarl's cinematic, the user's idea (2027-01-01); 1,020 at most, the act's time on the wire (protocol/boss.ts). */
export const INTRO = 9 * TICK_HZ;

/** His order; his guards set off GO ticks into it. After the cinematic there is none: they set off as it ends. */
export const [ORDER, GO] = [1.5 * TICK_HZ, 0.6 * TICK_HZ];

/** The guards of each wave, men of his own faction's class. */
export const GUARDS: readonly number[] = [4];

/**
 * What a hit of theirs takes of itself, and their health over the Dictator's guards' (data.ts GUARD_HP; 31 at most on the wire).
 * Ordinary bots at their class's full strength, four put red's three bots down ten times in 26 s; at 0.4, three to five times, and
 * the fights were too hard (2027-01-01). With these, 26 to 40 s and about one down, at ranks 1 to 8.
 */
export const [GUARD_BITE, GUARD_TOUGH] = [0.15, 1.4];

/** The clock stands while they fight, so long at most: a guard nobody can find must not hold the match for ever. */
export const HELD_MOST = 180 * TICK_HZ;

/** Whether `act` is one before he fights. */
export const waving = (act: number): boolean =>
  act === ACT.INTRO || act === ACT.ORDER || act === ACT.WATCH;

/** Whether his cinematic holds the world still, on the host and in the page's prediction alike: nobody moves. */
export const filmed = (boss: Pick<BossState, 'act'> | undefined): boolean =>
  boss?.act === ACT.INTRO;
