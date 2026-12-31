// Every sound of the repeating crossbow, in one place, its own (sfx/crossbow/; the user, 2026-12-31). Each is a sound
// with its level (dB) heard on others and in the own hands, and its pitch.
import { SOUND } from '../../sfx/sounds';

export type Cue = readonly [sound: number, db: number, own: number, rate: number];

/** A bolt loosed: the string's snap and the hiss of the bolt, in four takes. */
const SHOT: readonly Cue[] = [
  SOUND.CROSSBOW_SHOT,
  SOUND.CROSSBOW_SHOT_B,
  SOUND.CROSSBOW_SHOT_C,
  SOUND.CROSSBOW_SHOT_D,
].map(id => [id, 1.5, -1, 1] as const);
let take = 0;
/** The next shot's: never the take just heard. */
export const nextShot = (): Cue => SHOT[take++ % SHOT.length];
/** The share of the usual stray in pitch a shot keeps, about 1.5 %: more is heard as a toy (sfx/guns/data/levels.ts DRIFT). */
export const SHOT_STRAY = 0.25;
/** A bolt bursting, sizzling; and on a body a thud under it. */
export const HIT: Cue = [SOUND.CROSSBOW_HIT, -1, -1, 1];
export const THUD: Cue = [SOUND.CROSSBOW_THUD, 2, 2, 1];
/**
 * The reload, each part with when it starts, as a share of the swap (CROSSBOW_RELOAD, 1.5 s): the battery unlatched at
 * 0.35 s; the new one sliding in, slapped home at 0.95 s; the string drawn, caught and the bolt lit at 1.2 s.
 */
export const RELOAD: readonly (readonly [at: number, cue: Cue])[] = [
  [0.35 / 1.5, [SOUND.CROSSBOW_OUT, -0.5, -0.5, 1]],
  [0.87 / 1.5, [SOUND.CROSSBOW_HOME, 0, 0, 1]],
  [1.07 / 1.5, [SOUND.CROSSBOW_READY, 0, 0, 1]],
];
/** It comes to hand: its string drawn. */
export const DRAWN: Cue = [SOUND.CROSSBOW_DRAWN, 0, 0, 1];
