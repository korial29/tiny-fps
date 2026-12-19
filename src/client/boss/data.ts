// The crowd's excitement at the Dictator's fight (boss/excite.ts; the main session, 2026-12-19: a
// crowd round the arena, heard in sfx/boss/ and later drawn). Its numbers, 0 calm to 1 wild.

/** The calm crowd's level, between two events. */
export const BASE = 0.15;

/** Seconds for a jump to fall back by about two thirds (e^-1) towards BASE: gone in a few seconds. */
export const TAU = 1.2;

/** What stirs the crowd. */
export type Stir = 'laugh' | 'guard' | 'phase' | 'hit' | 'win';

/**
 * How much each event adds to the level, up to 1. The laugh: on his throne, a wave starting or one
 * of the player's side falling; a guard downed; a phase changing; a big hit on him; the win, which
 * holds the level at 1.
 */
export const JUMP: Readonly<Record<Stir, number>> = {
  laugh: 0.35,
  guard: 0.3,
  phase: 0.8,
  hit: 0.25,
  win: 1,
};

/** Health he loses between two snapshots that makes a big hit: half a fighter's (HP_MAX 8), a rocket's. */
export const BIG_HIT = 4;
