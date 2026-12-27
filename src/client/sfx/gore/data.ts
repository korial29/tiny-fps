// The blades' glory kills heard (the user, 2026-12-27: temple, skewer and the trophy to come): steel
// through a body and out of it, wet, hard and short. Forged as the katana's own steel (katana/forge.ts),
// whose ring they keep: thin and dry, never a hum.
import type { Air, Blow } from '../katana/forge';

/** Bone giving way: dry grains at [seconds, hz, volume], each over in 12 ms, never evenly apart. */
const crunch = (...grains: [number, number, number][]): Air[] =>
  grains.map(([late, hz, vol]) => [hz, hz, hz * 0.6, 2.2, late, 0.0008, 0.012, vol]);

/**
 * Through a skull: the near side cracks, the bone grinds, and the far side gives 50 ms on, as the
 * points come out of it (glory/temple/data/beats.ts THROUGH, 3 ticks after STAB).
 */
export const BONE: Blow = {
  air: [
    [3600, 3000, 900, 0.8, 0, 0.0008, 0.04, 4.2],
    [1300, 1100, 480, 1.4, 0, 0.001, 0.07, 3.6],
    ...crunch([0.011, 2300, 3.4], [0.02, 3300, 2.6], [0.033, 1900, 3.6], [0.039, 2900, 2.6]),
    [4300, 3600, 1300, 0.9, 0.05, 0.0008, 0.04, 4],
    [1000, 780, 340, 1.3, 0.052, 0.008, 0.24, 3.4, 0.85],
    [6800, 8600, 7400, 5, 0.02, 0.03, 0.14, 0.8, 0.5],
  ],
  steel: [
    [430, -3, 0, 0.001, 0.05, 0.45],
    [150, -3, 0, 0.002, 0.13, 0.8],
    [6240, 0, 0.05, 0.001, 0.17, 0.07, 31],
    [9310, 0, 0.05, 0.001, 0.12, 0.045, 43],
  ],
};

/**
 * Through a trunk: the point breaks the skin, the flesh tears along the blade, a rib gives, and the
 * guard thumps home 65 ms on (glory/skewer/data/beats.ts: STAB, 4 ticks after the point is in).
 */
export const FLESH: Blow = {
  air: [
    [7500, 6500, 3000, 0.8, 0, 0.0008, 0.024, 2.4],
    [2400, 1900, 620, 1.1, 0.003, 0.008, 0.14, 4.6, 0.7],
    [900, 640, 260, 1.2, 0.015, 0.02, 0.26, 3.4, 0.85],
    ...crunch([0.027, 1700, 3.2], [0.041, 2500, 2.8]),
    [1700, 1100, 340, 1, 0.065, 0.0015, 0.09, 4.4],
    [5200, 7600, 6600, 5, 0.012, 0.04, 0.16, 0.8, 0.45],
  ],
  steel: [
    [135, -3, 0.002, 0.003, 0.08, 0.4],
    [98, -1.5, 0.065, 0.002, 0.18, 0.75],
    [5830, 0, 0.066, 0.001, 0.2, 0.06, 29],
  ],
};

/** The steel is out of him this far into DRAWN, seconds: 8 ticks (glory/skewer/data/beats.ts OFF to OUT). */
const FREE = 0.133;
/** Out of the flesh: it sucks at the blade, drags along it and lets go with a smack; the freed edge rings. */
export const DRAWN: Blow = {
  air: [
    [260, 1150, 480, 2.2, 0, 0.115, 0.06, 3.4, 0.75],
    [1500, 2700, 1600, 2.5, 0.01, 0.1, 0.05, 1.6, 0.9],
    [3000, 6200, 8600, 4, 0.02, 0.11, 0.05, 1.3, 0.5],
    [1600, 950, 340, 1.3, FREE - 0.004, 0.0015, 0.07, 2.4],
    // What runs off it.
    [900, 720, 460, 3, 0.215, 0.002, 0.03, 0.9],
    [1250, 980, 600, 3, 0.274, 0.002, 0.024, 0.6],
  ],
  steel: [
    [130, 2.5, 0.03, 0.09, 0.05, 0.35],
    [4610, 0, FREE, 0.0015, 0.36, 0.15, 8],
    [6930, 0, FREE, 0.0015, 0.32, 0.13, 13],
    [9710, 0, FREE, 0.0015, 0.2, 0.07, 21],
  ],
};

/** The foe shifting on the steel that holds him: a small wet squelch, low, hardly any edge in it. */
export const WRITHE: Blow = {
  air: [
    [380, 850, 420, 2.2, 0, 0.055, 0.1, 3.2, 0.85],
    [1500, 2300, 1300, 3, 0.02, 0.035, 0.07, 1.4, 0.9],
    [5200, 6000, 5500, 6, 0.035, 0.03, 0.05, 0.4, 0.6],
  ],
  steel: [[150, 1.5, 0, 0.05, 0.08, 0.2]],
};

/**
 * A neck cut through in one pass (the trophy): no crack and no weight ahead of it, the edge first, a
 * tick of gristle 22 ms in, then the wet of it and the blade gone on into the air.
 */
export const NECK: Blow = {
  air: [
    [8000, 11000, 5000, 1.2, 0, 0.004, 0.05, 2.6],
    [5600, 4400, 1100, 1.1, 0.005, 0.006, 0.1, 2.6, 0.4],
    ...crunch([0.022, 2500, 2]),
    [1300, 900, 330, 1.4, 0.03, 0.01, 0.17, 2, 0.8],
    [7000, 9500, 6000, 3, 0.05, 0.025, 0.2, 0.7],
  ],
  steel: [
    [140, -3, 0.02, 0.003, 0.09, 0.6],
    [5480, -0.2, 0.035, 0.004, 0.32, 0.08, 17],
    [8270, -0.2, 0.035, 0.004, 0.24, 0.055, 26],
  ],
};
