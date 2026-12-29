// The ship's landing in numbers (docs/CAVES.md, The way out; the user, 2026-12-29: he sees it land just as he arrives), for
// arrival.ts and for its sound (sfx/caves/ship.ts). Seconds since the call; metres from its berth, radians added to its
// berth's heading. It comes over the jungle in the east, its nose to him, brakes over the clearing's far end, swings its stern
// round to him as it sinks, and drops the last of it on its feet.
import { LAND } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Key } from '../cast/track';

/** What the three share, by the host's count: its feet touch, its ramp starts down, the ramp's lip is on the ground. */
export const LANDS = {
  touch: LAND.TOUCH / TICK_HZ,
  ramp: LAND.RAMP / TICK_HZ,
  open: LAND.OPEN / TICK_HZ,
  /** From here on it stands as if it had always been there. */
  done: LAND.LONG / TICK_HZ,
} as const;

/** The ramp: 0 shut, 1 its lip on the ground. Its catch lets go, it falls, it bounces once. */
export const RAMP_FALLS: readonly Key[] = [
  [LANDS.ramp, 0],
  [5.32, 0.09],
  [5.86, 0.95],
  [LANDS.open - 0.04, 1],
  [6.1, 0.965],
  [6.24, 1],
];

/** The legs' time to unfold, each by its ship's temper (dropship/legs.ts Temper): all locked well before they touch. */
export const LEGS_OUT = [LANDS.touch - 2.45, LANDS.touch - 0.42] as const;
/** From when to when its feet, off their stops, push down after the ground. */
export const LEGS_BEAR = [LANDS.touch - 0.1, LANDS.touch + 0.14] as const;

/** How one comes down: what its Manner (flight.data.ts) does not have already. */
export interface Arrival {
  /** Where it is: x, y, z. It starts so far off that it is a speck. Past the touch, its legs give and push back. */
  way: readonly Key[];
  heading: readonly Key[];
  /** How it meets the ground: roll and pitch, one side first. */
  lets: readonly Key[];
  /** Its rock on its legs once down: roll and pitch, how fast it dies, how many a second. */
  rock: { roll: number; pitch: number; dies: number; rate: number };
  /** How far it leans into its swing round, radians. */
  swing: number;
}

/** By the own class's racks (render/props.ts RackSet), as its sound's pitch is. */
export const ARRIVES: Readonly<Record<'gear' | 'hunter' | 'ninja', Arrival>> = {
  /** The Terrans': by the book, one correction, down. */
  gear: {
    way: [
      [-0.5, 700, 262, 130],
      [0, 330, 130, 60],
      [0.5, 124, 58, 21.5],
      [1, 65, 39, 9],
      [1.6, 33, 28.5, 0.6],
      [2.2, 14.5, 20.5, -4.8],
      [2.8, 3.4, 12, -5],
      [3.4, -1.1, 5.2, -2],
      [3.8, -0.75, 2.9, 0.25],
      [4.15, 0.1, 1.45, 0.15],
      [LANDS.touch, 0, 0, 0],
      [4.64, 0, -0.12, 0],
      [4.86, 0, 0.035, 0],
      [5.1, 0, -0.012, 0],
      [5.35, 0, 0, 0],
    ],
    heading: [
      [1.1, -3.4],
      [1.7, -3.1],
      [2.2, -2.5],
      [2.7, -1.6],
      [3.2, -0.6],
      [3.65, 0.07],
      [4, 0.045],
      [4.4, 0],
    ],
    lets: [
      [3.9, 0, 0],
      [4.42, 0.036, 0.022],
      [4.62, -0.014, 0.008],
      [4.9, 0, 0],
    ],
    rock: { roll: 0.013, pitch: 0.011, dies: 3.2, rate: 1.35 },
    swing: 0.11,
  },
  /** The Krigare's: too heavy for its engines, it sinks too fast, catches itself, and falls the last metre. */
  hunter: {
    way: [
      [-0.5, 700, 258, 105],
      [0, 335, 129, 48],
      [0.5, 130, 60, 17],
      [1, 70, 41, 6.8],
      [1.6, 37, 30.5, -0.8],
      [2.2, 17.5, 21.5, -6],
      [2.8, 5, 10.8, -6.2],
      [3.3, -0.9, 4, -3],
      [3.7, -1.5, 3.1, -0.5],
      [4.1, -0.35, 2.15, 0.25],
      [LANDS.touch, 0, 0, 0],
      [4.68, 0, -0.16, 0],
      [4.98, 0, 0.03, 0],
      [5.28, 0, -0.022, 0],
      [5.6, 0, 0, 0],
    ],
    heading: [
      [1.1, -3.35],
      [1.8, -2.98],
      [2.35, -2.25],
      [2.85, -1.36],
      [3.4, -0.45],
      [3.9, 0.09],
      [4.2, 0.05],
      [4.48, 0],
    ],
    lets: [
      [3.85, 0, 0],
      [4.4, -0.034, 0.032],
      [4.68, 0.02, 0.012],
      [5.05, 0, 0],
    ],
    rock: { roll: 0.02, pitch: 0.017, dies: 2.5, rate: 1.05 },
    swing: 0.09,
  },
  /** The Hyoko's: a leaf, round late and all at once, past its place and back. */
  ninja: {
    way: [
      [-0.5, 700, 266, 155],
      [0, 325, 131, 72],
      [0.5, 118, 57, 26],
      [1, 59, 37.5, 11],
      [1.6, 27, 27, 0.2],
      [2.2, 9, 18, -6],
      [2.75, 0.4, 10.6, -5.4],
      [3.25, -1.9, 5.2, -2.2],
      [3.7, -1.2, 3.2, 0.4],
      [4.1, 0.05, 1.6, 0.35],
      [LANDS.touch, 0, 0, 0],
      [4.6, 0, -0.115, 0],
      [4.76, 0, 0.03, 0],
      [4.95, 0, 0, 0],
    ],
    heading: [
      [1.3, -3.45],
      [1.9, -3.08],
      [2.3, -2.4],
      [2.7, -1.42],
      [3.1, -0.4],
      [3.45, 0.15],
      [3.85, -0.05],
      [4.3, 0],
    ],
    lets: [
      [4, 0, 0],
      [4.4, 0.03, -0.022],
      [4.6, -0.022, 0.012],
      [4.82, 0, 0],
    ],
    rock: { roll: 0.009, pitch: 0.008, dies: 4, rate: 1.8 },
    swing: 0.16,
  },
};

/** How low it still leans into its way in full, and how low as little as `least` of it: near the ground it is held level, metres. */
export const LEVELS = { full: 11, low: 2, least: 0.3 } as const;
/** Its lean comes of its way over so long round the moment, seconds. */
export const SMOOTH = [-0.14, 0, 0.14] as const;
/** Its nose down as it comes, radians, till it brakes: from when to when. */
export const CRUISE = { nose: 0.09, from: 0.75, to: 1.55 } as const;
/** Its hover's unrest: it comes with the slowness, and the ground ends it. */
export const HOVER = { from: 1.3, to: 2.7, ends: 4.25 } as const;
/** Its rotors: the share of full power it hangs on, held until the first, idle by the second. */
export const POWER = { share: 0.8, till: 4.4, idle: 7.4 } as const;
/** Its wind on the ground: from when, till when; how long its power takes to leave it. */
export const BLOWS = { from: 1.9, till: 6.2, falls: 4.5, off: 6.3 } as const;
/** The snapshots' count is followed so fast (share of the gap a second), taken at once when further off than this (s). */
export const FOLLOW = { fast: 4, off: 0.3 } as const;
