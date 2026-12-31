// The landing's storm heard (the user, 2026-12-31: "rain and thunder, a storm, and undulation of the sea"): every number of it.
// Noise alone: no tone, no whistle, nothing that rings (the user, 2026-12-31, on the rockfall). Seconds, metres, Hz, dB.

/**
 * The loops' lengths: no two share a multiple a player would hear, so that the four together never come round. Their ends join
 * over `join`.
 */
export const LOOP = { rain: 9, roof: 7, sea: 19, wind: 13, join: 0.5, peak: 0.8 };

/** Drops thrown one by one: how many a second, how long each lasts, between which Hz it is dulled, how much of the whole. */
export interface Drops {
  many: number;
  dies: readonly [short: number, long: number];
  hz: readonly [low: number, high: number];
  share: number;
}
/** Steady noise under them: between which Hz, how much of the whole. */
export interface Hiss {
  hz: readonly [low: number, high: number];
  share: number;
}
/**
 * Heavy rain in the open: a soft hiss, kept over 2 kHz, where a footstep on the sand and a shell's whistle have next to nothing,
 * and drops that pat the wet sand.
 */
export const RAIN: { hiss: Hiss; drops: Drops } = {
  hiss: { hz: [2600, 6000], share: 1 },
  drops: { many: 420, dies: [0.0012, 0.004], hz: [900, 3600], share: 1.1 },
};
/** The same heard from under concrete and earth, or from under the water: a low drumming, no hiss. */
export const ROOF: { hiss: Hiss; drops: Drops } = {
  hiss: { hz: [70, 320], share: 1 },
  drops: { many: 110, dies: [0.006, 0.02], hz: [120, 520], share: 1.2 },
};

/**
 * The swell: a rumble that never stops, and `waves` breaking on the beach, uneven, each [seconds into the loop, strength]. One
 * heaves up over `rise`, falls in a dull crash that dies in `crash`, then draws back down the sand as a wash that dies in `wash`.
 */
export const SEA = {
  waves: [
    [1.2, 1],
    [5.1, 0.55],
    [8.4, 0.8],
    [11.2, 0.4],
    [14.6, 0.95],
    [17.3, 0.5],
  ] as readonly (readonly [at: number, vol: number])[],
  rise: 1.7,
  crash: 0.75,
  wash: 1.9,
  rumble: { hz: [45, 190], share: 0.8 },
  heave: { hz: [60, 420], share: 1.5 },
  fall: { hz: [130, 1100], share: 1.5 },
  foam: { hz: [900, 3200], share: 0.32 },
};

/** The wind: two soft bands whose Hz wander by `sway` of theirs, too wide to have a pitch. */
export const WIND = { low: 150, high: 430, sway: 0.35, wide: 0.55, share: 0.35 };

/**
 * A thunder, as it is made in the air (Few's model): the channel is a broken line `high` m tall that leans by up to `leans` rad,
 * then runs `along` the cloud, in steps of `step` m. Each step is a push of air of `push` seconds that reaches the ear after its
 * own distance over the speed of sound, stronger seen from its side: the claps and the rolls are the line's bends. Air dulls it
 * over `hz` at the first sound, `later` after `secs`. `answers` come back from the cliffs and the clouds, up to `late` s after,
 * duller. The whole lasts `secs`, coming up over `rise` and dying away over `spent`.
 */
export interface Roll {
  away: number;
  high: number;
  along: number;
  leans: number;
  step: number;
  push: number;
  hz: number;
  later: number;
  answers: number;
  late: number;
  rise: number;
  spent: number;
  secs: number;
  seeds: readonly number[];
}
export const NEAR: Roll = {
  away: 500,
  high: 1900,
  along: 1500,
  leans: 0.9,
  step: 4,
  push: 0.007,
  hz: 900,
  later: 170,
  answers: 9,
  late: 2.4,
  rise: 0.03,
  spent: 3.2,
  secs: 7,
  seeds: [401, 402],
};
export const FAR: Roll = {
  away: 2700,
  high: 2200,
  along: 3000,
  leans: 1.1,
  step: 5,
  push: 0.008,
  hz: 480,
  later: 190,
  answers: 14,
  late: 4,
  rise: 1.1,
  spent: 4.5,
  secs: 9,
  seeds: [403, 404, 405],
};
/**
 * The crack of a near one, over its roll: `claps` in `over` seconds, the first the strongest, each noise that tears for
 * `dies` s, dulled over `hz`: no closer than 350 m, so never as sharp as a shot.
 */
export const CRACK = {
  claps: 8,
  over: 0.75,
  dies: [0.03, 0.13],
  attack: 0.004,
  hz: [700, 1900],
  low: 110,
  secs: 1.6,
  seeds: [398, 399, 400],
};
/** The peak of every thunder's samples. */
export const THUNDER_PEAK = 0.8;
/** How far a thunder's quiet parts are brought up to its loud ones (glue.ts): it rolls, rather than knocks. */
export const GLUE = 0.25;
/** A clap is rounded off past so many times the roll's own strength: heavy, not a knock. */
export const HEAVY = 3.2;

/**
 * How loud, over the world's bus (audio.ts LEVELS): each loop where it is loudest. The sea's is at the waterline and out on the
 * water, half of it `half` m up the beach, `least` of it everywhere.
 */
export const MIX = {
  rain: 0.1,
  roof: 0.16,
  wind: 0.08,
  sea: { most: 0.5, least: 0.14, half: 28 },
};
/** The gusts: how far they take the wind and the rain down, and the sines' periods (s), which share no multiple. */
export const GUST = { wind: 0.65, rain: 0.25, periods: [17.3, 7.9, 29.7] };
/**
 * What is left of each under a roof and under the water. The roof's drumming comes up as the rest goes; the water keeps a
 * murmur of it.
 */
export const INDOORS = { rain: 0.12, wind: 0.3, sea: 0.45, thunder: -3, crack: -12 };
export const UNDER = { rain: 0, wind: 0, sea: 0.3, roof: 0.6, thunder: -9 };
/**
 * Cover: rays straight up from the eye and `aside` m round it, one a frame, each up to `up` m. It is a roof from `some` of
 * them to `all`, and comes and goes over `ease` s: a door is walked through, not switched.
 */
export const COVER = { aside: 1.1, up: 12, some: 0.3, all: 0.95, ease: 0.25 };

/**
 * A thunder's level by its strike's power (0 far to 1 near), dB: its roll's, and its crack's, which is not heard under `from`.
 * Its speed, and so how low and how long it is, goes from `slow` to `fast` with the power, `stray` either way by its seed.
 */
export const THUNDER = {
  roll: [-5, 0],
  crack: { from: 0.25, db: [-18, -7] },
  near: 0.4,
  slow: 0.85,
  fast: 1,
  stray: 0.07,
};
/** Seconds late a thunder may still be played: later, the tab was away, and it is let go. */
export const LATE = 0.5;
/** A loop's volume is set again once it has moved by so much of itself. */
export const MOVED = 0.02;

/**
 * A shell in the water: the boom, smothered (`shove` the water's one give, `give` s); the column that rushes up; its mass back
 * down; the spray that rains on the deck after. Each comes `from` a time, up over `rise`, and dies in `dies` s.
 */
export const BURST = {
  secs: 3,
  boom: { from: 0, rise: 0.006, dies: 0.32, hz: [48, 340], share: 2, shove: 0.35, give: 0.011 },
  column: { from: 0.03, rise: 0.16, dies: 0.34, hz: [280, 1500], share: 0.75 },
  falls: { from: 0.85, rise: 0.2, dies: 0.28, hz: [160, 1100], share: 0.5 },
  spray: {
    from: 0.8,
    rise: 0.45,
    dies: 0.7,
    drops: { many: 700, dies: [0.0015, 0.006], hz: [700, 3000], share: 0.35 } as Drops,
  },
  glue: 0.35,
  peak: 0.85,
  seeds: [406, 407, 408],
};
/** The hull knocked: its thud, then its plates' groan over `groan.over`, `slips` a second, each dying in `dies` s. */
export const KNOCK = {
  secs: 1.3,
  thud: {
    from: 0,
    rise: 0.003,
    dies: 0.13,
    hz: [55, 260] as const,
    shove: 0.3,
    give: 0.009,
  },
  groan: {
    from: 0.14,
    slips: 34,
    dies: 0.013,
    hz: [110, 480] as const,
    share: 2.2,
    over: { from: 0.14, rise: 0.15, dies: 0.22 },
  },
  peak: 0.8,
  seeds: [409, 410],
};
