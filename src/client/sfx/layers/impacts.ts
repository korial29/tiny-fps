import type { Voice } from '../synth';

/**
 * LAYERS from IMPACT_STONE on: a shot bursting on the world, by the material it struck (the user,
 * 2026-12-09), played under the plasma ball's SPLASH or a flak pellet's ping. Short (under 0.25 s)
 * and a handful of voices each: a spread of eight pellets plays several at once.
 */
export const IMPACTS: Voice[][] = [
  // IMPACT_STONE: a dry crack (bright noise, gone in 30 ms), a dull knock of the wall under it, and
  // grit falling off: a coarse low-passed noise trailing a little behind.
  [
    [3, 7000, -1, 0.001, 0, 0.03, 0, 0.75, 0, 1, 0.55],
    [2, 150, -3, 0.001, 0.004, 0.06, 0, 1, 0, 1, 0.45],
    [3, 2400, -0.8, 0.004, 0.01, 0.13, 0, 0.3, 0, 1, 0.3, 0.015],
    [3, 5000, -1, 0.001, 0, 0.02, 0, 0.5, 0, 1, 0.25, 0.04],
  ],
  // IMPACT_METAL: a hard tick, a short thump, and the plate ringing in three inharmonic partials
  // (ratios 1 : 1.61 : 2.47) that fade at different rates, the highest first.
  [
    [3, 10000, 0, 0.001, 0, 0.015, 0, 0.6, 0, 1, 0.4],
    [2, 200, -3, 0.001, 0.003, 0.04, 0, 1, 0, 1, 0.35],
    [2, 1870, -0.15, 0.001, 0, 0.22, 0.004, 1, 0, 1, 0.2],
    [2, 3010, -0.1, 0.001, 0, 0.16, 0, 1, 0, 1, 0.13],
    [2, 4620, 0, 0.001, 0, 0.09, 0, 1, 0, 1, 0.08],
  ],
  // IMPACT_WOOD: a hollow knock: two box resonances, the lower sliding down a little, over a short
  // splintery click.
  [
    [2, 240, -1.5, 0.001, 0.005, 0.1, 0, 1, 0, 1, 0.6],
    [2, 560, -1, 0.001, 0, 0.06, 0, 1, 0, 1, 0.25],
    [3, 3000, -1, 0.001, 0, 0.03, 0, 0.35, 0, 1, 0.35],
  ],
  // IMPACT_GLASS: a short high tink: a hard click and two high partials ringing briefly, no thump.
  [
    [3, 15000, 0, 0.001, 0, 0.01, 0, 0.75, 0, 1, 0.4],
    [2, 4300, -0.2, 0.001, 0, 0.07, 0, 1, 0, 1, 0.2],
    [2, 6350, -0.1, 0.001, 0, 0.045, 0, 1, 0, 1, 0.12],
    [2, 2850, -0.3, 0.001, 0, 0.09, 0, 1, 0, 1, 0.07],
  ],
  // IMPACT_SOFT: cloth or leather taking it: a muffled thud, the noise low-passed to a pat.
  [
    [2, 105, -2, 0.002, 0.008, 0.07, 0, 1, 0, 1, 0.6],
    [3, 1600, -0.5, 0.003, 0.01, 0.06, 0, 0.07, 0, 1, 0.55],
  ],
  // IMPACT_SAND: a soft hiss-puff: a dull thump, a puff of noise thrown up and the grains hissing
  // back down behind it.
  [
    [2, 95, -2, 0.002, 0.006, 0.05, 0, 1, 0, 1, 0.35],
    [3, 3500, -0.6, 0.004, 0.01, 0.12, 0, 0.25, 0, 1, 0.5],
    [3, 8000, 0, 0.02, 0, 0.12, 0, 0.15, 0, 1, 0.3, 0.025],
  ],
];
