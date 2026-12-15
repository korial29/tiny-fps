import type { Voice } from '../synth';

/**
 * LAYERS from PLASMA_TAIL on: the plasma pistol cooling after a series (the user, 2026-12-15,
 * after a reference video analysed: a 0.6 s tail once a burst stops). A hum at 130 Hz and its
 * fifth sinking and wobbling, a coil whine at 1.5 kHz falling, a faint crackle over them; it
 * swells in 30 ms so that it never cuts across the last shot, and dies away by 0.6 s.
 */
export const PLASMA: Voice[][] = [
  [
    [2, 130, -0.4, 0.03, 0.08, 0.5, 0.06, 1, 0, 1, 0.4],
    [2, 250, -0.6, 0.03, 0.05, 0.45, 0.08, 1, 0, 1, 0.22],
    [0, 820, -0.8, 0.03, 0.02, 0.4, 0.05, 0.08, 0, 1, 0.12],
    [2, 1500, -0.5, 0.04, 0.05, 0.45, 0.01, 1, 0, 1, 0.06],
    [3, 3300, -1, 0.02, 0.1, 0.35, 0, 0.3, 0, 1, 0.08],
  ],
];
