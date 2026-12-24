// The landing's mounted laser gun heard (the user, 2026-12-24: "the sound is not punchy enough"; a
// vehicle's blaster before): each sound's voices (synth.ts Voice).
import type { Voice } from '../synth';

/** MOUNTED_SHOT: one bolt, 12 a second (GUN_RATE), one over the end of the last. */
export const SHOT: Voice[] = [
  [3, 6000, -6, 0.001, 0.004, 0.03, 0, 0.7, 0, 1, 0.6],
  [2, 130, -7, 0.001, 0.02, 0.12, 0, 1, 0, 1, 1],
  [0, 900, -14, 0.001, 0.008, 0.07, 0, 0.35, 0, 1, 0.45],
];

/** MOUNTED_TAIL: the boom rolling off over the beach as a burst ends. */
export const TAIL: Voice[] = [
  [3, 700, -1.5, 0.002, 0.05, 0.75, 0, 0.12, 0, 1, 0.9],
  [2, 60, -1, 0.002, 0.05, 0.5, 0, 1, 0, 1, 0.6],
];
