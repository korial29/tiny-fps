import type { Voice } from '../synth';

/** White noise: a new value each sample. */
const AIR = 44100;

/**
 * LAYERS from XENO_SWEEP on: the xeno's charged claws, a movement and nothing else (the user,
 * 2026-12-22: "a fast movement that splits the air", no weapon, no continuity): noise alone, no tone.
 */
export const CLAWS: Voice[][] = [
  // XENO_SWEEP: the arm raised as the charge starts, air stirred, then parted brighter as the hand
  // rises, and gone in 0.62 s: silent before the charge is full.
  [
    [3, AIR, 0, 0.2, 0, 0.3, 0, 0.07, 0, 1, 1.1],
    [3, AIR, 0, 0.2, 0, 0.28, 0, 0.2, 0, 1, 0.5, 0.1],
    [3, AIR, 0, 0.18, 0, 0.24, 0, 0.55, 0, 1, 0.17, 0.2],
  ],
  // XENO_WHOOSH: the charged blow's air, under CLAW's edge: split at once, its body closing behind.
  [
    [3, AIR, 0, 0.004, 0.01, 0.08, 0, 0.8, 0, 1, 0.3],
    [3, AIR, 0, 0.012, 0.03, 0.18, 0, 0.3, 0, 1, 0.8],
    [3, AIR, 0, 0.03, 0.04, 0.25, 0, 0.1, 0, 1, 1.2],
  ],
];
