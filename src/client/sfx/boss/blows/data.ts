// The Dictator's acts and his lightning heard (docs/BOSS.md; the user, 2026-12-24): each sound's voices
// (synth.ts Voice; those every boss has in common.ts), synthesised like the game's other sounds, no recording, no voice line and no
// crowd (the user, 2026-12-19: too much parasitic noise); and how they are played (fight.ts).
import type { Voice } from '../../synth';

/** A spark of the warning, `late` s in: a grain of noise and the click of its current. */
const spark = (late: number, hz: number, vol: number): Voice[] => [
  [3, hz, -4, 0.001, 0.002, 0.03, 0, 0.6, 0, 1, vol, late],
  [0, hz / 5, -6, 0.001, 0.001, 0.022, 0, 0.35, 0, 1, vol * 0.6, late],
];

/**
 * BOSS_WARN: a bolt about to fall: sparks sooner and sooner, higher and louder over its warning
 * (WARN, 1.1 s), silence between them, and a thin charge rising under the last half second only.
 */
export const WARNING: Voice[] = [
  ...[0, 0.2, 0.37, 0.51, 0.62, 0.71, 0.79, 0.86, 0.92, 0.97, 1.01, 1.045].flatMap((t, i) =>
    spark(t, 2600 + 260 * i, 0.2 + 0.035 * i),
  ),
  [1, 180, 1.8, 0.5, 0.02, 0.05, 0.02, 0.12, 0, 1, 0.3, 0.53],
];

/**
 * BOSS_BOLT: the bolt falls: a dry thunder crack, the air torn three times in 60 ms, a blow in the
 * low end that stops short, and hardly any roll after it.
 */
export const THUNDER: Voice[] = [
  [3, 20000, -2, 0.001, 0.012, 0.13, 0, 0.9, 0, 1, 1.3],
  [3, 14000, -2, 0.001, 0.008, 0.11, 0, 0.8, 0, 1, 1, 0.028],
  [3, 9000, -2.5, 0.001, 0.01, 0.16, 0, 0.65, 0, 1, 0.9, 0.06],
  [2, 130, -3.5, 0.001, 0.02, 0.22, 0, 1, 0, 1, 0.7],
  [3, 700, -1.5, 0.004, 0.05, 0.42, 0, 0.14, 0, 1, 0.75, 0.02],
];

/**
 * BOSS_WIND: his heavy blow told (HEAVY_WIND, 0.7 s): the blade
 * ringing as it is raised, bright and at once so that it is placed even behind, then a growl of its
 * energy climbing to the blow.
 */
export const HEAVE: Voice[] = [
  [3, 7000, -2, 0.001, 0.01, 0.07, 0, 0.6, 0, 1, 0.5],
  [2, 1480, 0.05, 0.001, 0.02, 0.4, 0.003, 1, 0, 1, 0.3],
  [2, 2390, 0.05, 0.001, 0.01, 0.3, 0.003, 1, 0, 1, 0.2],
  [2, 3710, 0, 0.001, 0.01, 0.2, 0.002, 1, 0, 1, 0.12],
  [1, 98, 1.6, 0.45, 0.17, 0.08, 0.02, 0.2, 0, 1, 0.5],
  [1, 147, 1.6, 0.45, 0.17, 0.08, 0.03, 0.2, 0, 1, 0.34],
  [3, 1800, 1.8, 0.5, 0.12, 0.08, 0, 0.3, 0, 1, 0.25],
];

/** A stamp of his boot, `late` s in: stone and iron. */
const stamp = (late: number, vol: number): Voice[] => [
  [2, 120, -3, 0.001, 0.015, 0.14, 0, 1, 0, 1, vol, late],
  [3, 2600, -3, 0.001, 0.006, 0.06, 0, 0.45, 0, 1, vol * 0.7, late],
  [2, 870, -0.3, 0.001, 0.004, 0.12, 0, 1, 0, 1, vol * 0.22, late],
];

/**
 * BOSS_RUN: his charge told (CHARGE_WIND, 0.8 s): three stamps, each sooner and heavier, no ring of
 * the blade, and an engine's snarl leaping up as he goes. Told apart from BOSS_WIND by its beat.
 */
export const STAMPS: Voice[] = [
  ...stamp(0, 0.7),
  ...stamp(0.32, 0.85),
  ...stamp(0.56, 1),
  [1, 74, 2.4, 0.3, 0.32, 0.1, 0.03, 0.22, 0, 1, 0.45, 0.1],
  [0, 111, 2.4, 0.3, 0.32, 0.1, 0.03, 0.12, 0, 1, 0.3, 0.1],
];

/**
 * How what comes in numbers is played: of those of one moment the `near` nearest the ear, and no more
 * than `most` of a kind sounding together, a nearer one fading the farthest out; each its own speed
 * within `drift`, so that a volley is no chord.
 */
export interface Few {
  near: number;
  most: number;
  drift: number;
}

/** The storm's bolts, told or fallen, 12 at once at most. */
export const VOLLEY: Few = { near: 3, most: 4, drift: 0.07 };
