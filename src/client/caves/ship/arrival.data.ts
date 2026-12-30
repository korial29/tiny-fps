// The ship's landing in numbers (docs/CAVES.md, The way out; the user, 2026-12-29: he sees it land just as he arrives;
// 2026-12-30: slower), for arrival.ts and for its sound (sfx/caves/ship.ts). Seconds since the call; metres from its berth, radians added to its
// berth's heading. It comes over the jungle in the east, its nose to him, brakes nose up all the way
// over the trees, swings its stern round to him as it hangs over its place, and sinks the last of it onto its feet.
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

/** Keys written in seconds from its touch, before it and after, on the landing's own clock. */
const to = (keys: readonly Key[]): readonly Key[] =>
  keys.map(([at, ...v]): Key => [LANDS.touch + at, ...v]);

/** How long the ramp takes, seconds. */
const LOWERS = LANDS.open - LANDS.ramp;
/** The ramp: 0 shut, 1 its lip on the ground, in shares of its time. Its catch lets go, its weight takes it, its rams hold it, it bounces once. */
export const RAMP_FALLS: readonly Key[] = [
  [0, 0],
  [0.17, 0.035],
  [0.4, 0.21],
  [0.64, 0.55],
  [0.84, 0.87],
  [0.96, 1],
  [1.04, 0.972],
  [1.14, 1],
  [1.2, 0.992],
  [1.28, 1],
].map(([at, k]): Key => [LANDS.ramp + LOWERS * at, k]);

/** The legs' time to unfold, each by its ship's temper (dropship/legs.ts Temper): all locked well before they touch. */
export const LEGS_OUT = [LANDS.touch - 4, LANDS.touch - 0.8] as const;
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
    way: to([
      [-9.8, 398, 185, 72.5],
      [-9, 329, 155.5, 59.8],
      [-8.2, 258.6, 125.6, 46.8],
      [-7.4, 189.4, 96.5, 34.1],
      [-6.6, 126.9, 69, 22.1],
      [-5.9, 81.3, 49.5, 12.7],
      [-5.3, 50.6, 36.5, 5.4],
      [-4.7, 27.9, 26.6, -1.1],
      [-4.2, 15.2, 20.7, -3.9],
      [-3.7, 6.8, 15.5, -5.2],
      [-3.2, 2.7, 11.4, -5.1],
      [-2.7, 1.2, 8, -4.3],
      [-2.2, -0.5, 5.8, -2.6],
      [-1.7, -1, 4.4, -1],
      [-1.2, -0.55, 3.2, 0],
      [-0.75, -0.05, 2, 0.28],
      [-0.35, 0.12, 0.85, 0.12],
      [0, 0, 0, 0],
      [0.16, 0, -0.13, 0],
      [0.42, 0, 0.035, 0],
      [0.74, 0, -0.014, 0],
      [1.1, 0, 0, 0],
    ]),
    heading: to([
      [-9.8, -3.4],
      [-7.9, -3.47],
      [-6.7, -3.39],
      [-5.5, -3.43],
      [-4.65, -3.12],
      [-3.95, -2.5],
      [-3.2, -1.62],
      [-2.5, -0.74],
      [-1.85, -0.11],
      [-1.4, 0.085],
      [-1, -0.03],
      [-0.65, 0.015],
      [-0.3, 0],
    ]),
    lets: to([
      [-0.9, 0, 0],
      [-0.1, 0.036, 0.022],
      [0.15, -0.014, 0.008],
      [0.55, 0, 0],
    ]),
    rock: { roll: 0.014, pitch: 0.012, dies: 2.3, rate: 1.2 },
    swing: 0.13,
  },
  /** The Krigare's: too heavy for its engines, it sinks too fast, catches itself, hangs there, and falls the last metre. */
  hunter: {
    way: to([
      [-9.8, 396, 179.9, 57.1],
      [-9, 326.9, 151.4, 46.8],
      [-8.2, 258, 123.2, 36.5],
      [-7.4, 189.8, 95.6, 26.3],
      [-6.6, 127.1, 69.1, 16.5],
      [-5.9, 81.2, 49.8, 8.9],
      [-5.3, 50.2, 37.1, 2.4],
      [-4.7, 27.6, 27.2, -3.8],
      [-4.2, 14.8, 21, -5.6],
      [-3.7, 7, 15.2, -6.4],
      [-3.2, 3.3, 9.8, -6.2],
      [-2.75, 1.4, 5.9, -5.4],
      [-2.35, -0.2, 3.8, -3.7],
      [-1.9, -1.2, 3, -1.9],
      [-1.4, -1.15, 2.65, -0.6],
      [-0.9, -0.4, 2.2, 0.1],
      [-0.5, -0.05, 1.5, 0.25],
      [0, 0, 0, 0],
      [0.2, 0, -0.16, 0],
      [0.54, 0, 0.032, 0],
      [0.92, 0, -0.024, 0],
      [1.35, 0, 0, 0],
    ]),
    heading: to([
      [-9.8, -3.42],
      [-7.6, -3.33],
      [-6.1, -3.41],
      [-5.4, -3.37],
      [-4.45, -3.04],
      [-3.7, -2.4],
      [-2.95, -1.5],
      [-2.25, -0.58],
      [-1.6, 0.03],
      [-1.2, 0.11],
      [-0.75, -0.02],
      [-0.3, 0],
    ]),
    lets: to([
      [-0.95, 0, 0],
      [-0.12, -0.034, 0.032],
      [0.22, 0.02, 0.012],
      [0.75, 0, 0],
    ]),
    rock: { roll: 0.021, pitch: 0.018, dies: 1.8, rate: 0.9 },
    swing: 0.14,
  },
  /** The Hyoko's: a leaf, round late and all at once, past its place and back. */
  ninja: {
    way: to([
      [-9.8, 405, 192, 89.6],
      [-9, 331.4, 160, 73.4],
      [-8.2, 257.8, 128, 57.3],
      [-7.4, 186, 97.1, 41.6],
      [-6.6, 122.1, 68.3, 27],
      [-5.9, 76.2, 48.3, 15.7],
      [-5.3, 45.7, 35.4, 6.8],
      [-4.7, 24.1, 25.7, -1.1],
      [-4.2, 12.6, 20.4, -4.9],
      [-3.7, 4.4, 15.5, -6],
      [-3.2, 1.1, 11.6, -5.7],
      [-2.7, -0.9, 8.8, -4.4],
      [-2.2, -2.1, 6.6, -2.2],
      [-1.7, -1.4, 5, -0.3],
      [-1.2, 0.1, 3.6, 0.7],
      [-0.75, 0.45, 2.2, 0.5],
      [-0.35, 0.12, 0.9, 0.12],
      [0, 0, 0, 0],
      [0.13, 0, -0.115, 0],
      [0.32, 0, 0.03, 0],
      [0.55, 0, -0.01, 0],
      [0.8, 0, 0, 0],
    ]),
    heading: to([
      [-9.8, -3.38],
      [-8.1, -3.49],
      [-7, -3.36],
      [-5.8, -3.48],
      [-4.9, -3.43],
      [-3.75, -3.14],
      [-3.25, -2.52],
      [-2.8, -1.62],
      [-2.35, -0.62],
      [-1.95, 0.06],
      [-1.6, 0.2],
      [-1.15, -0.07],
      [-0.7, 0.025],
      [-0.3, 0],
    ]),
    lets: to([
      [-0.75, 0, 0],
      [-0.1, 0.03, -0.022],
      [0.13, -0.022, 0.012],
      [0.42, 0, 0],
    ]),
    rock: { roll: 0.01, pitch: 0.009, dies: 3, rate: 1.55 },
    swing: 0.17,
  },
};

/** How low it still leans into its way in full, and how low as little as `least` of it: near the ground it is held level, metres. */
export const LEVELS = { full: 11, low: 2, least: 0.3 } as const;
/** Its lean comes of its way over so long round the moment, seconds. */
export const SMOOTH = [-0.14, 0, 0.14] as const;
/** Its nose down as it comes, radians, till it brakes: from when to when. */
export const CRUISE = { nose: 0.09, from: LANDS.touch - 7.6, to: LANDS.touch - 5.9 } as const;
/** Its hover's unrest: it comes with the slowness, and the ground ends it. */
export const HOVER = {
  from: LANDS.touch - 4.6,
  to: LANDS.touch - 2.4,
  ends: LANDS.touch - 0.35,
} as const;
/** Its hull shakes by its engines till so long after its touch, seconds. */
export const SHAKES = 1.9;
/** Its rotors: the share of full power it hangs on, held until the first, idle by the second. */
export const POWER = { share: 0.8, till: LANDS.touch - 0.1, idle: LANDS.touch + 4.6 } as const;
/** Its wind on the ground: from when, till when; how long its power takes to leave it. It holds him off till the ramp is down. */
export const BLOWS = {
  from: LANDS.touch - 4.2,
  till: LANDS.open + 0.4,
  falls: LANDS.touch - 0.3,
  off: LANDS.open + 0.6,
} as const;
/** The snapshots' count is followed so fast (share of the gap a second), taken at once when further off than this (s). */
export const FOLLOW = { fast: 4, off: 0.3 } as const;
