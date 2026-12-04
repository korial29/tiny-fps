// The Hunter's wrist laser's shot. No DOM.
import type { Voice } from '../../sfx/synth';

/**
 * HUNTER_PULSE: a soft chirp falling from 1.5 kHz over a tick of air, 50 ms in all. It ends before the
 * next one, 67 ms later, and has no bass, so that a held trigger purrs rather than hammers.
 */
export const REPEATER: Voice[][] = [
  [
    [2, 1500, -14, 0.002, 0.004, 0.04, 0, 1, 0, 1, 0.4],
    [0, 760, -10, 0.002, 0, 0.03, 0, 0.18, 0, 1, 0.16],
    [3, 5200, -6, 0.001, 0, 0.014, 0, 0.35, 0, 1, 0.16],
  ],
];
