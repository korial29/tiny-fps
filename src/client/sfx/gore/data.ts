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

/**
 * The stomp's sweep (glory/stomp/): an armoured boot hooks one shin and, 45 ms on, the other: a dull
 * bony knock each, then cloth and plate scraping past as his feet leave the ground. Dry and over in
 * 0.2 s: his fall has its own thuds, 17 ticks on.
 */
export const SWEEP: Blow = {
  air: [
    [2600, 2000, 800, 1.2, 0, 0.0008, 0.016, 2],
    [1250, 1000, 420, 1.3, 0, 0.001, 0.06, 4.2],
    [1000, 820, 380, 1.4, 0.045, 0.0015, 0.05, 2.6],
    // The cloth, and the plate's edge over it.
    [1500, 2100, 1300, 1.5, 0.02, 0.03, 0.13, 2, 0.85],
    [3100, 3700, 2700, 3, 0.03, 0.02, 0.1, 1.2, 0.95],
  ],
  steel: [
    [112, -2, 0, 0.002, 0.18, 0.9],
    [340, -2.5, 0, 0.001, 0.05, 0.55],
    [790, -1.5, 0, 0.001, 0.022, 0.3],
    [390, -2.5, 0.045, 0.0015, 0.04, 0.35],
  ],
};

/**
 * The sole on his head (glory/stomp/, the tick it lands): a heavy boot's flat blow, the bone under it
 * creaking but whole. It stands alone for as long as the host keeps the kill, and CRUSH ends it.
 */
export const BOOT: Blow = {
  air: [
    [2600, 2100, 800, 1, 0, 0.0008, 0.018, 2.2],
    [950, 700, 280, 1.1, 0, 0.0015, 0.12, 5],
    ...crunch([0.013, 1300, 1.6], [0.024, 1700, 1.8]),
  ],
  steel: [
    [88, -1.2, 0, 0.002, 0.34, 1],
    [190, -2.5, 0, 0.001, 0.1, 0.55],
  ],
};

/**
 * The skull giving under the sole, on the kill, 2 ticks after BOOT: one broad crack, the bone going
 * to pieces unevenly, the boot's weight through it to the floor, and the wet of it spreading on the
 * hard ground. No steel in it: what tells it from BONE, with the weight.
 */
export const CRUSH: Blow = {
  air: [
    [2700, 2200, 600, 0.8, 0, 0.0008, 0.05, 4.2],
    [1100, 820, 320, 1.1, 0, 0.001, 0.12, 5],
    ...crunch(
      [0.009, 2100, 3.4],
      [0.021, 1500, 3.8],
      [0.028, 2700, 2.6],
      [0.046, 1800, 3],
      [0.071, 2300, 2],
    ),
    [620, 460, 210, 1, 0.012, 0.02, 0.55, 9, 0.8],
    [1300, 1800, 850, 1.3, 0.03, 0.035, 0.42, 2.4, 0.95],
    // What lands round the boot.
    ...crunch([0.21, 1300, 1.3], [0.268, 950, 1.1], [0.352, 1150, 0.8]),
  ],
  steel: [
    [68, -0.7, 0, 0.003, 0.62, 1.15],
    [140, -2, 0, 0.001, 0.22, 0.6],
  ],
};
