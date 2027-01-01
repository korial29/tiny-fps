// The red energy of the Jarl's axe and claws (docs/JARL.md "Heard"; the user, 2027-01-01: "his axe in red laser like the
// Dictator's guards"): the halberd's own currents (halberd/data.ts), slower for an axe twice as heavy, quicker for a claw.
import { SNAPPED } from '../../../jarl/data/pace';
import type { Current } from '../../halberd/current';
import { BLOCK_B, HIT, OFF, SWING, THRUST, WIND_THRUST } from '../../halberd/data';
import { SOUND } from '../../sounds';
import { TURNS } from './turns';

/** A current in a sound: seconds into it (one under 0 has begun before), its speed and so its pitch, its level. */
export type Arc = readonly [what: Current, at: number, speed: number, vol: number];

/** Seconds into the halberd's swing and its thrust that each is at its loudest. */
const [CROSSED, LET_GO] = [0.117, 0.066];
/** The swing at its loudest `at` seconds in; the thrust let go there. */
const torn = (at: number, speed: number, vol: number): Arc => [
  SWING,
  at - CROSSED / speed,
  speed,
  vol,
];
const snap = (at: number, speed: number, vol: number): Arc => [
  THRUST,
  at - LET_GO / speed,
  speed,
  vol,
];

/** The edge dragged over the sand: it spits, more and more, and bites as it leaves the ground. */
const DRAGGED: Current = {
  sparks: [
    {
      rate: [
        [0, 130],
        [0.5, 900],
      ],
      band: [
        [0, 2300],
        [0.5, 4300],
      ],
      q: 1.4,
      vol: [
        [0, 0],
        [0.03, 0.5],
        [0.48, 1],
        [0.52, 0],
      ],
    },
  ],
  drive: 1.2,
};

/** The arcs of each sound, by its SOUND id, over its voices (data.ts). */
export const ARCS: Readonly<Record<number, readonly Arc[]>> = {
  [SOUND.JARL_SWEEP_WIND]: [[DRAGGED, 0, 1, 0.34], snap(0.53, 0.8, 0.4)],
  [SOUND.JARL_SWEEP]: [torn(0.13, 0.8, 0.85)],
  // Each beat of air tears a little of the arc with it.
  [SOUND.JARL_THROW_WIND]: [0.13, 0.39, 0.58, 0.72].map((t, i) =>
    torn(t, 1.5 + 0.22 * i, 0.3 + 0.03 * i),
  ),
  [SOUND.JARL_HURL]: [torn(0.06, 1.35, 0.6)],
  // Its edge, then its butt, each half turn.
  [SOUND.JARL_AXE]: Array.from({ length: 11 }, (_, i) =>
    torn(i / (2 * TURNS) + 0.075, 1.9, i % 2 ? 0.2 : 0.5),
  ),
  [SOUND.JARL_CLANG]: [
    [BLOCK_B, 0, 0.72, 0.8],
    [HIT, 0.01, 0.85, 0.45],
  ],
  [SOUND.JARL_CATCH]: [snap(0.015, 1.2, 0.3)],
  [SOUND.JARL_HIT]: [[HIT, 0, 0.82, 1]],
  // The haft gives: the energy runs down, catches twice, and goes out.
  [SOUND.JARL_BREAK]: [
    [BLOCK_B, SNAPPED, 0.8, 0.55],
    [OFF, SNAPPED + 0.02, 0.98, 0.75],
  ],
  // Drawn up three blades, one after the other.
  [SOUND.JARL_CUT_WIND]: [
    [WIND_THRUST, 0.05, 1.02, 0.62],
    [WIND_THRUST, 0.16, 1.18, 0.4],
  ],
  [SOUND.JARL_CUT]: [snap(0.008, 1.7, 0.75), snap(0.032, 1.95, 0.6), snap(0.056, 2.2, 0.5)],
  [SOUND.JARL_POUNCE]: [snap(0.01, 1.9, 0.3), snap(0.18, 2.1, 0.34)],
};
