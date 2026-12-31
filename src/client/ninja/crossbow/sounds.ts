// Every sound of the repeating crossbow, in one place: borrowed from the nearest weapons until the
// sound designer gives it its own (the user, 2026-12-31). Each is a sound with its level (dB) heard
// on others and in the own hands, and its pitch.
import { SOUND } from '../../sfx/sounds';

export type Cue = readonly [sound: number, db: number, own: number, rate: number];

/** A bolt loosed: the string's snap, and the energy it lets go. */
export const SHOT: readonly Cue[] = [
  [SOUND.NINJA_BOW, 0, -2, 1.3],
  [SOUND.LASER, -5, -8, 1.25],
];
/** A bolt bursting: the plasma's pop, and on a body a thud under it. */
export const HIT: Cue = [SOUND.SPLASH, 1, 1, 1.1];
export const THUD: Cue = [SOUND.IMPACT_SOFT, 3, 3, 1];
/** The reload: the magazine let go, and the new one slapped home. */
export const RELOAD: readonly Cue[] = [
  [SOUND.EJECT, -3, -3, 1],
  [SOUND.CLICK, 0, 0, 1],
];
/** It comes to hand: its string drawn. */
export const DRAWN: Cue = [SOUND.NINJA_BOW_DRAW, -6, -6, 1.2];
