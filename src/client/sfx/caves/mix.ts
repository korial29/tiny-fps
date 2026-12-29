// When and how loud the caves' sounds and music are played (index.ts, scenes.ts, ship.ts, player.ts): seconds, metres, dB.
import { CUES } from '../../caves/ship/flight.data';
import { SOUND } from '../sounds';

/** How loud a sound is heard by distance: [metres, dB under its level], as Presence.heard (presence/data.ts). */
export type Heard = readonly (readonly [number, number])[];

/** The music's layers: the calm, the ambush over it, the clearing. */
export type Tune = 'calm' | 'fight' | 'day';
/** Each layer's level on the music's bus, and the time constants it comes in and leaves by. */
export const MIX: Readonly<Record<Tune, { gain: number; rise: number; fall: number }>> = {
  calm: { gain: 0.6, rise: 1.6, fall: 1.2 },
  fight: { gain: 1, rise: 0.12, fall: 1.4 },
  day: { gain: 0.8, rise: 1.2, fall: 1 },
};
/** The calm under the ambush, and under a scene; and how it keeps silent: so long heard, then so long not, seconds. */
export const CALM = { fight: 0.5, scene: 0.2, heard: 56, still: 34 };
/**
 * An ambush is on while one of the brood moves at `speed` m/s or more within `near` m of him, a floor's height over or under
 * him counting `tall` times as much; it is over `hold` s after the last. Those that wait still in their lairs start none.
 */
export const FIGHT = { near: 26, tall: 2, speed: 0.8, hold: 4 };

/** The warning: over the fight whatever the hall's height it comes from, gone past where it can be for him. */
export const TOLD: Heard = [
  [2, 0],
  [8, -1.5],
  [16, -4],
  [30, -9],
  [60, -26],
];
/** The claws overhead, near alone; the scenes, played for him. */
export const OVERHEAD: Heard = [
  [2, 0],
  [8, -6],
  [16, -12],
  [28, -24],
];
export const PLAYED: Heard = [
  [2, 0],
  [30, -2],
  [60, -10],
  [90, -30],
];
/** Between two takes of claws, over all the brood that crosses the rock: so many seconds, and as many more at most; grit falls once in `grit`. */
export const CROSSING = { every: 0.9, more: 1.8, speed: 0.8, grit: 0.4, db: -1, sand: -3 };

/** The drops: the seconds between two, and as many more at most; how far round him they fall; the share in a pool; their level and pitch's stray. */
export const DROPS = { every: 1.6, more: 4.6, near: 3, span: 9, pool: 0.45, db: 2, stray: 0.22 };
/** The birds of the clearing, the same way, `up` over him. */
export const BIRDS = { every: 2.2, more: 6, near: 12, span: 14, up: 7, db: 4, stray: 0.12 };

/** Where he is under the sky: over `y` m up, more and more from `x0` to `x1` (the canyon, then the clearing). */
export const SKY = { y: 33, x0: -10, x1: 2 };
/**
 * The loops: each its level where it is loudest. The shafts' wind, over a little of it everywhere under the rock, up to `far` m from a
 * shaft; the insects, in the clearing; the stream over its bed and its fall, by the inverse law past `near` and gone at `far`,
 * a floor's height counting `tall` times (the nest is right over them, behind the rock).
 */
export const BEDS = {
  wind: { all: 0.12, most: 0.5, far: 26 },
  day: { wind: 0.16, insects: 0.4 },
  stream: { most: 0.5, near: 3, far: 34, tall: 1.7 },
  fall: { most: 0.4, near: 4, far: 44, tall: 1.7 },
};

/** A scene's cue: seconds from its start, the sound, whose place it is at, dB, its speed. */
export type Cue = readonly [at: number, id: number, who: number, db: number, rate: number];
/** In `ceiling`, one of the brood by its place in the cast's BROOD (cast/ceiling.data.ts). */
const [FIRST, BIG, STARER, FITS, FAR] = [0, 1, 2, 3, 4];
const claws = (at: number, who: number, db: number, rate: number): Cue => [
  at,
  SOUND.CAVES_CLAWS,
  who,
  db,
  rate,
];
export const CEILING: readonly Cue[] = [
  claws(0.05, FIRST, -2, 1.05),
  claws(0.3, STARER, -5, 1.2),
  claws(0.5, BIG, -3, 0.8),
  claws(0.72, FIRST, -1, 1.1),
  claws(1.0, FAR, -6, 1.25),
  claws(1.25, STARER, -3, 1.15),
  claws(1.5, FIRST, 1, 1),
  claws(1.62, BIG, -1, 0.82),
  // It passes on his left.
  claws(1.9, FIRST, 3, 1.05),
  [2.0, SOUND.XENO_HISS, FIRST, 8, 1.15],
  claws(2.15, FITS, -4, 1.3),
  claws(2.3, STARER, 0, 1.1),
  // Right over him: the heavy one, and what it loosens.
  claws(2.45, BIG, 2, 0.75),
  [2.75, SOUND.CAVES_GRIT, BIG, 4, 0.9],
  claws(2.85, BIG, 4, 0.7),
  // The one that looks: nothing else moves by then.
  [3.05, SOUND.CAVES_RATTLE, STARER, 7, 1],
  claws(3.45, FITS, -6, 1.2),
  claws(4.15, STARER, 1, 1.2),
  claws(4.35, FITS, -5, 1.15),
  claws(4.5, STARER, 0, 1.3),
];

/** `latched`: at the marine, or at the crawler as it comes. */
export const [MAN_AT, LEECH_AT] = [0, 1];
/** His shots' level (cast/latched.data.ts SHOTS), and the speed they stray by. */
export const RIFLE = { db: -1, stray: 0.04 };
/** The scene's other cues; those on a beat of the cast's take its time (scenes.ts). */
export const LATCHED = {
  leap: { db: -2, rate: 0.95 },
  yell: { late: 0.06, db: 4 },
  clatter: { late: 0.5, db: 1 },
  /** So long before it has his head: the scream is out as it closes on it. */
  scream: { early: 0.45, db: 7 },
  /** His knees, then all of him. */
  knees: { at: 5.7, db: 1, rate: 1.2 },
  fall: { late: 0, db: 4, rate: 0.9 },
  gurgle: { late: 0.1, db: 6, rate: 1 },
  /** Up, it breathes again, lower. */
  up: { late: 2.7, db: 7, rate: 0.85 },
};

/** The ship as it waits: full within `near` m, 6 dB less each time the distance doubles, nothing under the rock; its level. */
export const SHIP = { near: 11, level: 0.75, up: 2.5 };
/** Its pitch by class (ROLE's racks): the Terrans' turbines, the Krigare's heavier, the Hyoko's lighter. */
export const PITCH = { gear: 1, hunter: 0.84, ninja: 1.14 };
/** The scene `leave`, 5 s: when each phase's sound starts, its level. */
export const LEAVE = {
  ramp: { at: CUES.ramp, db: 2 },
  spin: { at: 0.1, db: 0 },
  lift: { at: CUES.light, db: 3 },
  /** The loop's level and speed: [seconds, level, speed]. */
  engine: [
    [0, 0.7, 1],
    [1.6, 1, 1.5],
    [2.8, 0.9, 1.6],
    [3.8, 0.45, 1.42],
    [5, 0, 1.25],
  ],
} as const;
/** The warning's level, over its bus. */
export const WARN_DB = 2;
