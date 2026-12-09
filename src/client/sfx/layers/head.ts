import type { Voice } from '../synth';

/**
 * LAYERS from HEAD_HIT on: the own shot on a foe's head (the user, 2026-12-09), told by the host's
 * {t: 'head'}. It plays with the snapshot's HIT, so it keeps clear of HIT's 1.7 kHz: higher, with a
 * jump up, and under 0.2 s.
 */
export const HEAD: Voice[][] = [
  // HEAD_HIT: a hard click, a ping at 2.4 kHz that jumps a fifth up (to 3.6 kHz) after 45 ms, an
  // inharmonic partial over it, and a small dull knock under it: the skull's.
  [
    [3, 12000, 0, 0.001, 0, 0.012, 0, 0.8, 0, 1, 0.45],
    [2, 2400, 0, 0.001, 0, 0.17, 0, 1, 0.045, 1.5, 0.5],
    [2, 6150, 0, 0.001, 0, 0.06, 0, 1, 0.045, 1.5, 0.15],
    [2, 260, -3, 0.001, 0.004, 0.05, 0, 1, 0, 1, 0.4],
  ],
];
