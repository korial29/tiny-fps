// When and how loud the caves' sounds are played (index.ts, scenes.ts, ship.ts): seconds, metres, dB.
import { CAMERA } from '../../caves/cast/escape.data';
import { LANDS } from '../../caves/ship/arrival.data';
import { CUES } from '../../caves/ship/flight.data';
import { SOUND } from '../sounds';
import { SHUT } from './data';

/** How loud a sound is heard by distance: [metres, dB under its level], as Presence.heard (presence/data.ts). */
export type Heard = readonly (readonly [number, number])[];

/**
 * An ambush is on while one of the brood moves at `speed` m/s or more within `near` m of him, a floor's height over or under
 * him counting `tall` times as much; it is over `hold` s after the last: no small sound of the rock meanwhile (beds.ts). Those that wait still in their lairs start none.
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
/**
 * His own feet over their level on any other map (the user, 2026-12-29: louder, with a reverb), dB: under the rock, and in the
 * clearing, where nothing answers them. A hall `tall` m high or more, up to `edge` of its radius, answers as a big one.
 */
export const FEET = { rock: 8, open: 5, tall: 6.5, edge: 1.1 };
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

/** `threat`: the guards by their place in the room's order (cast/threat.ts PLACES), their chief first. */
export const CHIEF = 0;
/**
 * The chief's halberd as its butt strikes the ground; then each man coming on guard, by the lift and the fall of his point: his
 * plates as he lifts it, a foot set and the plates it shakes as it stops. No two alike (`stray`, of the pitch).
 */
export const STAMPED = { butt: { db: 9, rate: 0.92 }, plates: { late: 0.04, db: 3, rate: 1.1 } };
export const GUARDED = {
  lift: { late: 0.06, db: 1, rate: 1.2 },
  foot: { early: 0.09, db: 5, rate: 0.85 },
  stop: { late: 0.02, db: 4, rate: 1.05 },
  stray: 0.09,
};
/**
 * The chief's words (voice/guard/): once his face fills the screen, over 0.4 s before the scene is. `tall` m over his feet; the
 * level (the user, 2026-12-30: "not loud enough") has him 4 dB over the Terran mentor in the briefings, 6 dB at 1 to 4 kHz, where
 * words are told apart: the first take was as loud as this in the chest alone, and 1 dB under the mentor there.
 */
export const THREATENS = { at: 3.7, tall: 1.7, db: 15 };

/**
 * `escape` (escape.ts): his last words, as loud as his threat, `tall` m over his feet: his face as he kneels, where the camera has it; and his
 * vanishing, dB over its level (levels.ts).
 */
export const ESCAPES = { line: { tall: CAMERA.face.up, db: THREATENS.db }, vanish: 0 };

/** The ship's rotors: full within `near` m, 6 dB less each time the distance doubles, nothing under the rock; their level. */
export const SHIP = { near: 11, level: 0.6, up: 2.5 };
/** Its throb's pace and pitch by class (ROLE's racks): 11 slaps a second the Terrans', 10 the Krigare's, heavier, 12 the Hyoko's. */
export const PITCH = { gear: 1, hunter: 0.91, ninja: 1.09 };
/** The ramp's speed as it is heard to fall, under its leaving's; how long before LANDS.open it is home. */
const [LOWERED, HOME] = [0.78, 0.06];
/**
 * It comes down out of the sky (the user, 2026-12-29), in seconds since the last guard went down, heard from where it is seen
 * (arrival.data.ts ARRIVES), `far` metres off at most: silent before, up over `rise` s. Every time here is the landing's own
 * (LANDS), whatever it takes: the user, 2026-12-30, had it slowed.
 * `power`: [seconds, times SHIP.level, speed]: a rotor carries further than the inverse law has it, bites as it holds the ship
 * off the ground, and is a little fast while it comes at him; then it idles. `gusts` is the share its load wanders by, on two
 * periods (s) that share no beat with its loop's 4 s: a long descent never sounds the same twice. Its feet touch at
 * `touch.at`. The ramp's catch lets go as it starts down, and `ramp`, its strain and its weight home, is timed by that last:
 * however long it takes to fall, it is heard to land as it is seen to (HOME s before it may be walked).
 */
export const COMES = {
  far: 165,
  rise: 1,
  power: [
    [0, 3.8, 1.06],
    [0.22 * LANDS.touch, 3.9, 1.06],
    [0.44 * LANDS.touch, 2.9, 1.06],
    [0.67 * LANDS.touch, 2.3, 1.04],
    [LANDS.touch - 0.5, 2.5, 1.02],
    [LANDS.touch - 0.2, 2.1, 1.02],
    [LANDS.touch + 0.2, 1.3, 1],
    [LANDS.open + 0.2, 1, 1],
  ],
  gusts: { share: 0.1, over: [2.7, 1.13] },
  touch: { at: LANDS.touch, db: 3 },
  catch: { at: LANDS.ramp, db: 14, rate: 0.55 },
  ramp: { at: LANDS.open - HOME - SHUT / LOWERED, db: -2, rate: LOWERED },
} as const;
/** The scene `leave`, 5 s: when each phase's sound starts, its level. */
export const LEAVE = {
  ramp: { at: CUES.ramp, db: 2 },
  spin: { at: 0.1, db: 0 },
  lift: { at: CUES.light, db: 2 },
  /** The loop's level and speed: [seconds, level, speed]. The slaps stay a heavy rotor's, 14 a second at most. */
  engine: [
    [0, 0.55, 1],
    [1.6, 0.9, 1.12],
    [2.8, 0.85, 1.15],
    [3.8, 0.42, 1.08],
    [5, 0, 1.02],
  ],
} as const;
/** The warning's level, over its bus. */
export const WARN_DB = 2;
