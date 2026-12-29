// The ship's leaving in numbers (docs/CAVES.md "The way out"): its ramp, its engines, its way over the trees into the
// sun. Seconds into the scene `leave`; metres from where it stood, radians added to its berth's.
import type { Key } from '../cast/track';

/** The rotors' turns a second as it waits; a ship's own full power is its Manner's. */
export const SPIN = { idle: 1.7 } as const;
/** When each thing happens, the same for the three ships: what is heard is timed on it. */
export const CUES = {
  /** The ramp starts up behind him, and slams. */
  ramp: 0.6,
  shut: 1.3,
  /** Its first side lets go, then it is off the ground. */
  light: 1.55,
  off: 1.8,
  /** It swings round over the clearing, its engines a moment before it. */
  turn: 2.35,
  /** Its nose down, it gathers speed; over the trees; the end. */
  away: 3.2,
  over: 4,
  end: 5,
} as const;
/** The ramp: 1 its lip on the ground, 0 shut. */
export const RAMP_SHUTS: readonly Key[] = [
  [CUES.ramp, 1],
  [0.98, 0.52],
  [CUES.shut, 0],
];
/** The legs' time to fold once it is off the ground, each by its ship's temper (dropship/legs.ts Temper). */
export const LEGS_TUCK = [2.05, 3.9] as const;
/** The jolt through it as the ramp slams: radians, how fast it dies, how fast it shakes. */
export const SLAM = { by: 0.011, dies: 7, rate: 24 } as const;

/** How a ship flies: its weight. */
export interface Manner {
  /** Where it is: x, y, z from its berth. Its last keys are under the end screen. */
  way: readonly Key[];
  /** Its heading, radians. */
  heading: readonly Key[];
  /** Its rotors at full power: turns a second, and how long they take to it. */
  spin: { full: number; up: number };
  /** Its engines feel for the wind before it goes: forward, seconds into the scene. */
  check: readonly Key[];
  /** Which way it comes off the ground: roll and pitch, one side first. */
  lets: readonly Key[];
  /** Half the width and half the length of what it stands on: as it leans, its other side is still down. */
  stands: { x: number; z: number };
  /** Its hull after its engines: how late (s), how far it leans into a push ahead, for its speed, and into a turn (radians). */
  hull: { lag: number; nose: number; speed: number; bank: number };
  /** Its engines: how early (s), how far they tilt for a push ahead, and against each other for a turn. */
  pods: { lead: number; push: number; twist: number };
  /** How it hunts for its balance in the hover: radians, metres, turns of it a second; and where in it it starts. */
  hunt: { lean: number; drift: number; rate: number; seed: number };
  /** Its shake at full power, radians. */
  rumble: number;
  /** What it blows off the ground: how much of it, how fast (m/s). */
  wash: { much: number; fast: number };
}

/** The Terrans' transport: sure of itself, between the two. */
export const TERRAN_FLIES: Manner = {
  way: [
    [CUES.light, 0, 0, 0],
    [2.05, 0.15, 1.5, 0.1],
    [2.4, 0.5, 2.5, 0.5],
    [2.8, 0.7, 5.2, 1.9],
    [3.3, -2.2, 10.8, 5],
    [3.75, -8.6, 16.8, 7.6],
    [4.2, -18.5, 21.7, 9],
    [4.6, -30, 24.6, 9.7],
    [5, -43.5, 26.6, 11],
    [6, -84, 32, 24],
    [16, -560, 95, 200],
  ],
  heading: [
    [2.2, 0],
    [2.45, -0.12],
    [3, -1.12],
    [3.5, -2.2],
    [4, -2.72],
    [4.6, -2.86],
    [6, -2.8],
  ],
  spin: { full: 6.5, up: 1.5 },
  check: [
    [0.62, 0],
    [0.86, 0.24],
    [1.13, -0.13],
    [1.42, 0],
  ],
  lets: [
    [1.2, 0, 0],
    [1.52, 0.034, 0.012],
    [1.86, -0.028, 0.02],
    [2.25, 0, 0],
  ],
  stands: { x: 3.23, z: 2.57 },
  hull: { lag: 0.2, nose: 0.27, speed: 0.03, bank: 0.42 },
  pods: { lead: 0.16, push: 0.5, twist: 0.2 },
  hunt: { lean: 0.03, drift: 0.13, rate: 0.75, seed: 1.3 },
  rumble: 0.0028,
  wash: { much: 1, fast: 11 },
};
/** The Krigare's: it tears itself off the ground, sinks back on its engines, turns wide and late. */
export const KRIGARE_FLIES: Manner = {
  way: [
    [CUES.light, 0, 0, 0],
    [2.1, 0.05, 0.95, 0],
    [2.38, 0.2, 0.84, 0.15],
    [2.8, 0.75, 2.7, 1.2],
    [3.3, -0.2, 7.6, 4.4],
    [3.75, -5.4, 14, 8.1],
    [4.2, -14.6, 20, 10.4],
    [4.6, -25.5, 23.8, 10.9],
    [5, -38, 25.4, 11.2],
    [6, -74, 29.5, 21],
    [16, -480, 80, 170],
  ],
  heading: [
    [2.25, 0],
    [2.6, -0.14],
    [3.15, -1.02],
    [3.7, -2.14],
    [4.25, -2.78],
    [4.8, -2.95],
    [6, -2.8],
  ],
  spin: { full: 4.8, up: 1.9 },
  check: [
    [0.7, 0],
    [1, 0.17],
    [1.3, -0.12],
    [1.55, 0],
  ],
  lets: [
    [1.15, 0, 0],
    [1.55, -0.03, 0.05],
    [1.98, 0.035, 0.038],
    [2.5, 0, 0],
  ],
  stands: { x: 3.36, z: 2.48 },
  hull: { lag: 0.28, nose: 0.24, speed: 0.02, bank: 0.34 },
  pods: { lead: 0.14, push: 0.46, twist: 0.17 },
  hunt: { lean: 0.036, drift: 0.12, rate: 0.52, seed: 4.1 },
  rumble: 0.0055,
  wash: { much: 1.03, fast: 12.5 },
};
/** The Hyoko's: up like a leaf, past its height and back, round on itself and gone. */
export const HYOKO_FLIES: Manner = {
  way: [
    [CUES.light, 0, 0, 0],
    [1.95, 0.2, 2.3, 0.1],
    [2.3, 0.5, 2.95, 0.4],
    [2.7, 0.3, 5.4, 1.8],
    [3.2, -3.6, 11.6, 4.7],
    [3.65, -11, 18, 6.9],
    [4.1, -22, 22.6, 8.3],
    [4.55, -36, 25.8, 10],
    [5, -52, 28.6, 13.4],
    [6, -96, 35, 28],
    [16, -640, 110, 228],
  ],
  heading: [
    [2.15, 0],
    [2.38, -0.16],
    [2.85, -1.3],
    [3.3, -2.44],
    [3.75, -2.9],
    [4.3, -2.84],
    [6, -2.8],
  ],
  spin: { full: 8.2, up: 1.2 },
  check: [
    [0.55, 0],
    [0.74, 0.28],
    [0.95, -0.17],
    [1.14, 0.08],
    [1.36, 0],
  ],
  lets: [
    [1.3, 0, 0],
    [1.52, 0.028, -0.014],
    [1.76, -0.044, 0.026],
    [2.05, 0.012, 0],
    [2.3, 0, 0],
  ],
  stands: { x: 3.05, z: 2.59 },
  hull: { lag: 0.13, nose: 0.31, speed: 0.04, bank: 0.55 },
  pods: { lead: 0.17, push: 0.55, twist: 0.25 },
  hunt: { lean: 0.042, drift: 0.17, rate: 1.05, seed: 2.6 },
  rumble: 0.0018,
  wash: { much: 0.75, fast: 10 },
};

/** The camera, low in the grass off the ramp: its place, what it is on (over the ship's soles). It gives way a little as the ship goes over. */
export const WATCH: readonly Key[] = [
  [0, -11.8, 1, -6.3, 1.9],
  [1.5, -11.7, 1, -6.4, 2],
  [3.4, -12.2, 1.15, -6.9, 1.6],
  [5, -12.6, 1.3, -7.2, 1.2],
];
/** How late its hand is on the ship, seconds; how much of the ship's bank it takes; its unrest, radians and metres; its lens's degrees over the page's. */
export const HAND = {
  late: [0.06, 0.17, 0.3],
  bank: 0.12,
  turn: 0.007,
  at: 0.03,
  fov: -12,
} as const;
/** How the wash shakes it: radians at most, and metres of its height it is felt from. */
export const BUFFET = { by: 0.006, high: 13 } as const;
/** Past so many metres from the eye it is drawn no farther than `most`, smaller instead: the sky's dome is not far. */
export const FAR = { from: 55, most: 75 } as const;
