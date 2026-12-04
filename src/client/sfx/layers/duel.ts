import type { Voice } from '../synth';

/** Struck steel: inharmonic partials over `hz`, ringing `ring` seconds from `late` on. */
const steel = (hz: number, ring: number, vol: number, late = 0): Voice[] =>
  [1, 1.47, 2.09, 2.76].map((k, i): Voice => [
    2,
    hz * k,
    -0.06,
    0.001,
    0,
    ring / (1 + 0.45 * i),
    0.02,
    1,
    0,
    1,
    vol / (1 + 0.5 * i),
    late,
  ]);

/** LAYERS from DUEL_CLASH on: a saber lock (duel/cues.ts). */
export const DUEL: Voice[][] = [
  // DUEL_CLASH: steel on steel, a hard knock under it, the edges biting and a crackle of the current.
  [
    ...steel(930, 0.75, 0.34),
    ...steel(1240, 0.5, 0.2, 0.012),
    [3, 8000, -3, 0.001, 0.006, 0.07, 0, 0.7, 0, 1, 0.8],
    [2, 165, -2.5, 0.001, 0.015, 0.13, 0, 1, 0, 1, 0.7],
    [0, 150, 0.5, 0.004, 0.05, 0.18, 0.4, 0.3, 0.02, 1.5, 0.18, 0.02],
  ],
  // DUEL_GRIND: one edge dragged along the other: a rough scrape that shudders, a thin whine, the current's buzz.
  [
    [3, 5200, 0.25, 0.09, 0.22, 0.2, 0.5, 0.4, 0, 1, 0.5],
    [3, 1500, 0.4, 0.07, 0.24, 0.2, 0.7, 0.3, 0, 1, 0.55],
    [2, 2350, 0.18, 0.1, 0.16, 0.22, 0.03, 1, 0, 1, 0.07],
    [1, 98, 0.1, 0.08, 0.2, 0.2, 0.3, 0.12, 0, 1, 0.4],
  ],
  // DUEL_HEAVE: a press: a short clash, the weight of the body behind it, a burst of sparks.
  [
    ...steel(1120, 0.16, 0.26),
    [2, 120, -2, 0.002, 0.02, 0.12, 0, 1, 0, 1, 0.75],
    [3, 3600, 2.5, 0.002, 0.015, 0.09, 0.4, 0.5, 0, 1, 0.5],
  ],
  // DUEL_BREAK: the guard gives way: the blade slides off with a rising ring, then the blow lands.
  [
    [3, 3200, 2.4, 0.004, 0.05, 0.1, 0, 0.5, 0, 1, 0.6],
    ...steel(1480, 0.6, 0.26, 0.05),
    [2, 95, -1.6, 0.001, 0.04, 0.32, 0, 1, 0, 1, 0.9, 0.07],
    [3, 1400, -3, 0.001, 0.02, 0.2, 0, 0.3, 0, 1, 0.8, 0.07],
  ],
  // DUEL_BURST: a tie: both blades let go at once: a boom, a crack, steel ringing and a rumble rolling off.
  [
    [2, 62, -1, 0.001, 0.06, 0.65, 0, 1, 0, 1, 0.95],
    [3, 6500, -4, 0.001, 0.02, 0.2, 0, 0.6, 0, 1, 0.9],
    [3, 700, -1, 0.004, 0.08, 0.55, 0.2, 0.14, 0, 1, 0.9],
    ...steel(760, 0.85, 0.24, 0.01),
    [0, 210, -1.5, 0.002, 0.06, 0.3, 0.5, 0.35, 0.03, 0.7, 0.2, 0.01],
  ],
];
