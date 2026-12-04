import type { Voice } from '../synth';

/** LAYERS from NINJA_SHURIKEN on: the ninja's own weapons (the user, 2026-11-30). */
export const NINJA: Voice[][] = [
  // NINJA_SHURIKEN: the flick of the wrist, then the star whirring off: a short bright swish and a
  // high whistle wavering with its spin.
  [
    [0, 1800, 0, 0.001, 0, 0.008, 0, 0.3, 0, 1, 0.12],
    [3, 7000, -2, 0.001, 0.01, 0.09, 0, 0.5, 0, 1, 0.4],
    [2, 2600, -0.8, 0.002, 0.02, 0.12, 0.6, 1, 0, 1, 0.12, 0.01],
  ],
  // NINJA_BOW: the string let go: its slap on the glove, the bow's deep twang ringing down and an
  // octave over it, and the arrow's rush of air.
  [
    [3, 1500, -1, 0.001, 0, 0.02, 0, 0.3, 0, 1, 0.3],
    [2, 110, -0.3, 0.001, 0.01, 0.25, 0.08, 1, 0, 1, 0.55],
    [1, 220, -0.4, 0.001, 0.005, 0.12, 0.05, 0.2, 0, 1, 0.25],
    [3, 5000, -2.5, 0.004, 0.02, 0.14, 0, 0.45, 0, 1, 0.3, 0.01],
  ],
  // NINJA_BOW_DRAW: the yumi drawn: the bamboo's slow creak rising with the pull, a rub of the
  // string on the glove.
  [
    [1, 80, 0.6, 0.15, 0.3, 0.2, 0.8, 0.08, 0, 1, 0.3],
    [3, 1200, 0.5, 0.1, 0.35, 0.2, 0.5, 0.1, 0, 1, 0.25],
  ],
  // NINJA_CHAIN: the kusarigama's chain thrown: the weight's swish sweeping down, the links running
  // out after it.
  [
    [3, 4800, -2.4, 0.004, 0.015, 0.16, 0, 0.45, 0, 1, 0.6],
    [2, 3100, -0.6, 0.001, 0.002, 0.03, 0, 1, 0, 1, 0.14, 0.02],
    [2, 2500, -0.6, 0.001, 0.002, 0.03, 0, 1, 0, 1, 0.14, 0.05],
    [2, 2900, -0.6, 0.001, 0.002, 0.03, 0, 1, 0, 1, 0.12, 0.075],
    [2, 2300, -0.6, 0.001, 0.002, 0.04, 0, 1, 0, 1, 0.1, 0.1],
  ],
  // NINJA_BOMB: a bomb thrown: the sleeve's soft swish as the arm whips over, then the fuse hissing
  // away with it, a few crackles in it.
  [
    [3, 1500, -1.4, 0.012, 0.03, 0.13, 0, 0.6, 0, 1, 0.5],
    [3, 6800, -0.25, 0.04, 0.14, 0.3, 0.15, 0.3, 0, 1, 0.2, 0.05],
    [3, 4200, -1, 0.001, 0, 0.02, 0, 0.4, 0, 1, 0.16, 0.11],
    [3, 5000, -1, 0.001, 0, 0.018, 0, 0.4, 0, 1, 0.13, 0.19],
    [3, 4500, -1, 0.001, 0, 0.016, 0, 0.4, 0, 1, 0.1, 0.25],
  ],
  // NINJA_SMOKE: the bomb breaks: a dull pop, a low thump, and the smoke's long hiss pouring out.
  [
    [3, 900, -1.5, 0.001, 0, 0.08, 0, 0.35, 0, 1, 0.7],
    [2, 90, -2, 0.001, 0.01, 0.12, 0, 1, 0, 1, 0.5],
    [3, 6000, -0.2, 0.05, 0.3, 0.55, 0.2, 0.25, 0, 1, 0.3, 0.05],
  ],
  // NINJA_HIT: steel biting into wood, stone or flesh: a dry tock, a short ring of the blade and a
  // low knock under it.
  [
    [3, 2400, -1, 0.001, 0, 0.03, 0, 0.4, 0, 1, 0.5],
    [2, 1900, -0.2, 0.001, 0.005, 0.18, 0.03, 1, 0, 1, 0.12],
    [2, 180, -1, 0.001, 0.005, 0.06, 0, 1, 0, 1, 0.35],
  ],
];
