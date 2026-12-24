// The landing's mounted laser gun heard (the user, 2026-12-24: "the sound is not punchy enough"; a
// vehicle's blaster before): each sound's voices (synth.ts Voice).
import type { Voice } from '../synth';

/**
 * MOUNTED_SHOT: one bolt of a heavy gun, 12 a second (GUN_RATE), almost gone as the next one leaves
 * so that each hits on its own: a hard click; a punch in the chest falling from 165 to 70 Hz; a
 * square and a saw falling through the low mids, the body that a laptop's speakers still give; a
 * blast of dull noise; and the laser, a bright dive over in 40 ms.
 */
export const SHOT: Voice[] = [
  [3, 9000, -10, 0.0005, 0.003, 0.012, 0, 0.8, 0, 1, 0.9],
  [2, 165, -11, 0.001, 0.025, 0.085, 0, 1, 0, 1, 1.3],
  [0, 340, -12, 0.001, 0.01, 0.07, 0, 0.22, 0, 1, 0.5],
  [1, 230, -8, 0.001, 0.012, 0.07, 0, 0.25, 0, 1, 0.4],
  [3, 1500, -12, 0.001, 0.008, 0.06, 0, 0.3, 0, 1, 0.7],
  [2, 3600, -40, 0.001, 0.004, 0.036, 0, 1, 0, 1, 0.55],
];

/**
 * MOUNTED_TAIL: the last bolt rolling off over the beach: a low boom and a roll of dull noise that
 * swell in a few hundredths of a second, with no crack, so that it is no shell's blast.
 */
export const TAIL: Voice[] = [
  [2, 72, -0.9, 0.015, 0.05, 0.55, 0, 1, 0, 1, 0.5],
  [3, 420, -1.2, 0.02, 0.06, 0.8, 0, 0.09, 0, 1, 1.1],
  [3, 1500, -1.5, 0.03, 0.04, 0.5, 0, 0.12, 0, 1, 0.3],
];
