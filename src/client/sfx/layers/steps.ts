import type { Voice } from '../synth';

/**
 * LAYERS from STEP_METAL on: the footsteps on each surface but stone, which keeps STEP (the user,
 * 2026-12-09: footsteps that sound different on each surface), and the extra layer of a big drop.
 * Short and quiet as STEP: tap() plays them on every footfall.
 */
export const STEPS: Voice[][] = [
  // STEP_METAL: a boot on a plate: the thump, a tick, and the plate ringing in three inharmonic partials.
  [
    [2, 120, -3, 0.001, 0.004, 0.05, 0, 1, 0, 1, 0.55],
    [3, 9000, -1, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.35],
    [2, 940, -0.2, 0.001, 0, 0.17, 0, 1, 0, 1, 0.16],
    [2, 2330, -0.1, 0.001, 0, 0.12, 0, 1, 0, 1, 0.09],
    [2, 3710, 0, 0.001, 0, 0.07, 0, 1, 0, 1, 0.05],
  ],
  // STEP_WOOD: a hollow knock (a plank over air: two box resonances) and a soft creak behind it.
  [
    [2, 190, -1.5, 0.001, 0.006, 0.08, 0, 1, 0, 1, 0.6],
    [2, 410, -1, 0.001, 0, 0.05, 0, 1, 0, 1, 0.22],
    [3, 3000, -1, 0.001, 0, 0.025, 0, 0.3, 0, 1, 0.3],
    [1, 260, 0.6, 0.02, 0.03, 0.07, 0.06, 0.12, 0, 1, 0.16, 0.03],
  ],
  // STEP_GLASS: a hard bright tick over a light thump: the heel on a pane, no give.
  [
    [3, 15000, 0, 0.001, 0, 0.012, 0, 0.7, 0, 1, 0.4],
    [2, 3400, -0.3, 0.001, 0, 0.045, 0, 1, 0, 1, 0.13],
    [2, 5230, -0.2, 0.001, 0, 0.03, 0, 1, 0, 1, 0.08],
    [2, 150, -3, 0.001, 0.003, 0.04, 0, 1, 0, 1, 0.4],
  ],
  // STEP_SOFT: cloth or leather underfoot: a muffled thump, the noise low-passed to a pat.
  [
    [2, 110, -2, 0.002, 0.008, 0.06, 0, 1, 0, 1, 0.55],
    [3, 2000, -0.5, 0.004, 0.01, 0.05, 0, 0.08, 0, 1, 0.5],
  ],
  // STEP_SAND: a soft crunch (noise held at a grain's rate) and the grains shuffled off the toe.
  [
    [2, 100, -2, 0.002, 0.008, 0.05, 0, 1, 0, 1, 0.35],
    [3, 1800, -0.5, 0.008, 0.02, 0.08, 0, 0.5, 0, 1, 0.45],
    [3, 7000, 0, 0.02, 0, 0.08, 0, 0.2, 0, 1, 0.3, 0.04],
  ],
  // STEP_DUST: the regolith, heard through the helmet: a dry crunch, muffled, over a dull thump.
  [
    [2, 90, -2, 0.002, 0.008, 0.06, 0, 1, 0, 1, 0.45],
    [3, 1200, -0.6, 0.004, 0.015, 0.07, 0, 0.3, 0, 1, 0.4],
    [3, 4000, -1, 0.002, 0, 0.03, 0, 0.1, 0, 1, 0.3],
  ],
  // LAND_HEAVY: under LAND after a big drop: a deep body thud and its rumble, the kit rattling,
  // the knees taking it, and a short grunt of breath pushed out.
  [
    [2, 58, -1.5, 0.002, 0.03, 0.33, 0, 1, 0, 1, 0.9],
    [3, 400, -1, 0.004, 0.04, 0.3, 0, 0.06, 0, 1, 1],
    [3, 9000, 0, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.3, 0.04],
    [2, 1900, -0.3, 0.001, 0, 0.07, 0, 1, 0, 1, 0.08, 0.05],
    [3, 9000, 0, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.25, 0.09],
    [3, 8000, 0, 0.001, 0, 0.018, 0, 0.5, 0, 1, 0.2, 0.13],
    [3, 2500, -0.5, 0.002, 0.01, 0.04, 0, 0.2, 0, 1, 0.3, 0.03],
    [1, 140, -0.8, 0.02, 0.05, 0.15, 0.05, 0.08, 0, 1, 0.5, 0.08],
    [3, 3000, 0, 0.02, 0.03, 0.15, 0, 0.1, 0, 1, 0.35, 0.08],
  ],
];
