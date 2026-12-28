// The night infiltration heard (docs/INFILTRATION.md, lot 5; the user, 2026-12-28: at night, in the
// calm, and no music, "to strengthen the feeling of discretion"). Every number of it: the night's
// sounds, the guards' steps and states, the silent kill. Distances in metres, times in seconds.
import type { Blow } from '../katana/forge';
import { SOUND } from '../sounds';
import type { Voice } from '../synth';
import type { Cry } from '../voices';

/** The wind: seconds of its loop, the band it keeps (Hz), and the peak of its samples. */
export const WIND = { secs: 7, from: 110, to: 520, peak: 0.5 };
/**
 * Its gusts, played over the loop so that nothing comes round: the volume between `low` and `high`,
 * the speed `rate` about 1, `level` 33 dB under the world's sounds (at its strongest 6 dBA under a guard's walk
 * at 15 m), by sines of periods (s) that share no multiple.
 */
export const GUST = {
  low: 0.25,
  high: 1,
  level: 10 ** (-33 / 20),
  periods: [23.7, 14.3, 37.1],
  rate: 0.09,
};

/** The far sounds: seconds before the first, then between two, at least and as much more at most. */
export const FIRST = [10, 15];
export const BETWEEN = [22, 38];
/**
 * How far off they are, how high, how their pitch strays, and the dB of each: about the own
 * walk's loudness where it is heard (A-weighted). */
export const AWAY = { near: 38, span: 22, up: 7, stray: 0.08 };
export const FAR: readonly (readonly [id: number, db: number])[] = [
  [SOUND.NIGHT_OWL, 0],
  [SOUND.NIGHT_DOG, -1],
  [SOUND.NIGHT_GATE, 3],
];

/** The walls' answer to a far sound: seconds late and the share of it, and how dull it all is (one-pole, 0 to 1). */
export const ECHO: readonly (readonly [number, number])[] = [
  [0.09, 0.32],
  [0.17, 0.24],
  [0.29, 0.17],
  [0.46, 0.1],
];
export const DULL = 0.3;

/** An owl: a long hoot, a silence, then one that trembles. */
export const OWL: Voice[] = [
  [2, 395, -0.12, 0.07, 0.3, 0.28, 0.004, 1, 0, 1, 0.5],
  [2, 372, 0, 0.03, 0.05, 0.09, 0, 1, 0, 1, 0.22, 1.35],
  [2, 402, -0.08, 0.09, 0.55, 0.45, 0.022, 1, 0, 1, 0.5, 1.6],
  // The breath in it.
  [3, 1500, 0, 0.07, 0.3, 0.25, 0, 0.06, 0, 1, 0.25],
  [3, 1500, 0, 0.09, 0.5, 0.45, 0, 0.06, 0, 1, 0.25, 1.6],
];

/** A dog's bark, and when he barks (s), at what pitch and strength: twice, then once more. */
export const BARK: Cry = {
  len: 0.19,
  hz: [260, 430, 380, 190],
  up: 0.03,
  hold: 0.07,
  vib: [9, 0.02],
  shim: 0.5,
  rasp: 0.6,
  breath: [0.6, 0.7],
  F: [
    [640, 480, 150, 1],
    [1250, 950, 200, 0.7],
    [2400, 2000, 300, 0.25],
    [3500, 3200, 400, 0.1],
  ],
  choke: 0,
  fade: 0.12,
  vol: 0.6,
  seed: 71,
};
export const BARKS: readonly (readonly [number, number, number])[] = [
  [0, 1, 1],
  [0.36, 0.95, 0.8],
  [1.3, 1.04, 0.6],
];

/** A gate that the wind moves: its hinge sticks and slips, higher then lower, and its latch taps. */
export const GATE: Voice[] = [
  [1, 190, 0.75, 0.12, 0.35, 0.25, 0.09, 0.12, 0, 1, 0.5],
  [1, 511, 0.6, 0.16, 0.3, 0.25, 0.07, 0.16, 0, 1, 0.22, 0.02],
  [1, 270, -0.5, 0.1, 0.3, 0.4, 0.08, 0.1, 0, 1, 0.4, 0.95],
  [2, 143, -1, 0.001, 0.01, 0.12, 0, 1, 0, 1, 0.4, 1.75],
  [2, 877, -0.1, 0.001, 0, 0.16, 0, 1, 0, 1, 0.08, 1.75],
];

/** A guard who wonders: "hm?", his mouth shut, rising. */
export const HM: Cry = {
  len: 0.36,
  hz: [100, 114, 118, 146],
  up: 0.06,
  hold: 0.14,
  vib: [5, 0.01],
  shim: 0.15,
  rasp: 0.08,
  breath: [0.08, 0.12],
  F: [
    [270, 250, 70, 1],
    [1050, 980, 130, 0.2],
    [2150, 2100, 200, 0.08],
    [3200, 3100, 300, 0.03],
  ],
  choke: 0,
  swell: 0.05,
  fade: 0.14,
  vol: 0.6,
  seed: 72,
};
/** Before it, as his doubt begins: a breath drawn in through the nose, and held. */
export const SNIFF: Blow = {
  air: [
    [800, 1700, 2300, 1.6, 0, 0.2, 0.12, 1.1, 0.25],
    [2600, 3600, 4200, 2, 0.02, 0.17, 0.1, 0.4, 0.3],
  ],
  steel: [],
};

/** The alarm: a hand-cranked siren, its turns, each `turn` s from `low` to `high` Hz and back, the last dying in `tail` s. */
export const SIREN = { turns: 3, turn: 1.2, low: 290, high: 610, tail: 0.5, vol: 0.55 };
/** The calm back: the alarm's breaker thrown off somewhere, its hum running down. */
export const EASE: Voice[] = [
  [3, 2600, -1, 0.001, 0.004, 0.05, 0, 0.3, 0, 1, 0.5],
  [2, 118, -1.5, 0.001, 0.02, 0.16, 0, 1, 0, 1, 0.7],
  [1, 98, -0.55, 0.02, 0.15, 1.1, 0.004, 0.05, 0, 1, 0.6, 0.04],
  [2, 196, -0.55, 0.02, 0.1, 0.9, 0.004, 1, 0, 1, 0.12, 0.04],
];

/** The silent kill: an arm closing round him, cloth on cloth. */
export const CLOTH: Blow = {
  air: [
    [500, 1100, 700, 0.9, 0, 0.05, 0.16, 0.9, 0.75],
    [1800, 2900, 1700, 1.1, 0.03, 0.05, 0.13, 0.5, 0.8],
    [600, 900, 500, 0.9, 0.19, 0.06, 0.18, 0.7, 0.7],
  ],
  steel: [],
};
/** His breath stopped under a hand: hardly a voice. */
export const STIFLE: Cry = {
  len: 0.26,
  hz: [125, 140, 118, 85],
  up: 0.02,
  hold: 0.07,
  vib: [8, 0.03],
  shim: 0.4,
  rasp: 0.3,
  breath: [1.6, 1.4],
  F: [
    [310, 260, 110, 1],
    [900, 780, 200, 0.4],
    [1900, 1700, 300, 0.15],
    [2900, 2700, 400, 0.05],
  ],
  choke: 0,
  swell: 0.03,
  fade: 0.16,
  vol: 0.5,
  seed: 73,
};
/** He is laid down: his clothes along the ground, his weight let go. */
export const LAID: Blow = {
  air: [
    [900, 700, 380, 0.8, 0, 0.1, 0.3, 0.7, 0.6],
    [260, 200, 130, 1, 0.2, 0.02, 0.16, 1.2, 0.2],
  ],
  steel: [[82, -1.2, 0.2, 0.008, 0.16, 0.5]],
};
/** Over its lock (0 its first tick, 1 its last): the sound, on whom (0 the player, 1 the guard), dB and pitch. */
export const HUSHED: readonly (readonly [number, number, 0 | 1, number, number])[] = [
  [0, SOUND.NIGHT_CLOTH, 1, -8, 1],
  [0.14, SOUND.NIGHT_STIFLE, 1, 0, 1],
  [0.5, SOUND.NIGHT_CLOTH, 1, -12, 0.82],
];
/** Seconds after the kill that he is laid down, and that the usual kill's sounds stay shut out. */
export const LAY = 0.45;
export const LAY_DB = 4;
export const SHUT = 1.9;
/** How near a sound is the kill's: across from either of the two. */
export const BY = 1.7;
/** The player has to have been behind the guard this near and this lately (s) for the kill to be a silent one. */
export const REACH = 4;
export const LATELY = 0.5;

/** A guard's own sounds as heard by distance (presence/index.ts): the inverse law would lose them at some 8 m. */
export const THROAT = [
  [2, 0],
  [8, -5],
  [16, -10],
  [28, -20],
  [40, -34],
] as const;

/** dB of the siren, a gun's shot heard at most, and of the calm back, well under it; of the breath under its "hm?". */
export const SIREN_DB = -5;
export const EASE_DB = -8;
export const SNIFF_DB = -3;

/** The doubt (SneakState.doubt) at which he draws a breath, at which he says "hm?", and under which he is quiet again. */
export const BREATH_AT = 0.12;
export const HM_AT = 0.5;
export const QUIET_AT = 0.04;
/** Seconds between two such sounds, whoever makes them, and between two "hm?" of one guard. */
export const HM_GAP = 1.2;
export const HM_AGAIN = 6;
/** Seconds after the calm is back that the siren is not cranked again: an alarm raised anew at once is seen, not heard. */
export const SIREN_AGAIN = 8;

/** m/s from which a guard runs to the ear (his round's walk is 1.9, his search 3.6: infiltration/data.ts). */
export const RUNS = 4.4;
/**
 * The guards' steps, over the own (0 dB at a sprint, -4.4 walking), by distance: the player hears a
 * round before he sees it, a walk at 15 m a little under his own walk, then gone by 32 m so that the
 * eleven of them do not patter together.
 */
export const TREAD = {
  /** The heel of one who walks at ease: low, unhurried. */
  walk: {
    heard: [
      [2, 2],
      [8, -3],
      [15, -7],
      [23, -17],
      [32, -34],
    ],
    rate: 0.86,
  },
  /** One who runs: harder, higher, his gear knocking at each step (`gear`: dB under the step). */
  run: {
    heard: [
      [2, 6],
      [8, 3],
      [15, 0],
      [26, -10],
      [40, -32],
    ],
    rate: 1.1,
    gear: -12,
  },
} as const;
/** How far the two feet are apart in pitch. */
export const FEET = 0.05;
/** The kit of one who runs: a strap's buckle and the pouch behind it. */
export const GEAR: Blow = {
  air: [
    [2400, 3400, 2600, 3, 0.02, 0.004, 0.05, 0.8, 0.4],
    [420, 380, 260, 1.2, 0.03, 0.008, 0.07, 1, 0.3],
  ],
  steel: [
    [2870, 0, 0.02, 0.001, 0.06, 0.12, 30],
    [4130, 0, 0.045, 0.001, 0.04, 0.07, 42],
  ],
};
