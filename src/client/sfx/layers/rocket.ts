import type { Voice } from '../synth';

/**
 * LAYERS from ROCKET_TURN on: the rocket launcher's (the user, 2026-12-04, after Unreal
 * Tournament's), procedural as the rest: heavy machinery loading, a whoosh, a deep explosion.
 */
export const ROCKET: Voice[][] = [
  // ROCKET_TURN: the drum turning by a sixth: a servo's short whirr over a ratchet's ticks.
  [
    [1, 92, 1.6, 0.02, 0.1, 0.09, 0.02, 0.16, 0, 1, 0.9],
    [2, 310, 1.1, 0.02, 0.1, 0.08, 0.03, 1, 0, 1, 0.16],
    [0, 900, -2, 0.001, 0, 0.018, 0, 0.4, 0, 1, 0.22, 0.04],
    [0, 940, -2, 0.001, 0, 0.018, 0, 0.4, 0, 1, 0.22, 0.1],
    [0, 980, -2, 0.001, 0, 0.018, 0, 0.4, 0, 1, 0.24, 0.16],
  ],
  // ROCKET_LOAD: a rocket rammed home: a heavy clunk with steel over it, then the catch behind it.
  [
    [2, 118, -2.2, 0.001, 0.015, 0.13, 0, 1, 0, 1, 0.95],
    [3, 1500, -2, 0.001, 0.008, 0.06, 0, 0.35, 0, 1, 0.7],
    [2, 640, -0.8, 0.001, 0, 0.09, 0, 1, 0, 1, 0.2],
    [2, 1710, -0.3, 0.001, 0, 0.11, 0, 1, 0, 1, 0.09],
    [0, 1300, -3, 0.001, 0.003, 0.025, 0, 0.4, 0, 1, 0.28, 0.07],
    [2, 190, -2, 0.001, 0.004, 0.06, 0, 1, 0, 1, 0.35, 0.07],
  ],
  // ROCKET_LAUNCH: the tube's hollow thump, then the motor: a roar of air swelling at once and
  // falling away as it leaves.
  [
    [2, 96, -2.4, 0.001, 0.03, 0.2, 0, 1, 0, 1, 0.9],
    [3, 2400, -2, 0.001, 0.01, 0.1, 0, 0.3, 0, 1, 0.5],
    [3, 5200, -1.7, 0.03, 0.09, 0.72, 0, 0.2, 0, 1, 1.25, 0.015],
    [3, 900, -0.8, 0.04, 0.1, 0.6, 0, 0.12, 0, 1, 1.3, 0.015],
    [1, 150, -0.9, 0.03, 0.06, 0.4, 0.05, 0.08, 0, 1, 0.7, 0.02],
  ],
  // ROCKET_BOUNCE: a grenade's steel on the floor: a tick and a short dull ring.
  [
    [3, 6000, 0, 0.001, 0, 0.018, 0, 0.5, 0, 1, 0.4],
    [2, 1180, -0.5, 0.001, 0, 0.11, 0, 1, 0, 1, 0.42],
    [2, 2750, -0.4, 0.001, 0, 0.07, 0, 1, 0, 1, 0.2],
    [2, 240, -2, 0.001, 0.003, 0.04, 0, 1, 0, 1, 0.4],
  ],
  // ROCKET_BLAST: a crack, a boom diving into the sub-bass, and a long roll of low noise.
  [
    [3, 3000, -3, 0.001, 0.02, 0.2, 0, 0.4, 0, 1, 0.75],
    [2, 88, -1.7, 0.001, 0.07, 0.6, 0, 1, 0, 1, 1],
    [2, 41, -0.5, 0.003, 0.12, 0.85, 0, 1, 0, 1, 0.9],
    [3, 800, -1.3, 0.004, 0.12, 0.7, 0, 0.12, 0, 1, 1.2],
    [3, 260, -0.5, 0.01, 0.2, 1.1, 0, 0.05, 0, 1, 1.1],
  ],
];
