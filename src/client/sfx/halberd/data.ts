// The halberd of the Dictator's guards heard (issue #1225): a laser weapon since 2026-12-30 (the user), its blades an arc of
// energy, rough and electric, never the pure hum of a film's sword (current.ts). Its shaft and its head are steel still, heard as
// they fall (katana/forge.ts). Then when and how loud they play. No voice, no growl.
import type { Blow } from '../katana/forge';
import type { Current, Curve } from './current';

/** The halberd's head struck: its inharmonic modes [hz, how long, how loud], under the katana's (1730 up). */
const HEAD = [
  [412, 0.16, 0.3],
  [731, 0.24, 0.26],
  [1180, 0.3, 0.24],
  [1890, 0.34, 0.18],
  [2960, 0.28, 0.12],
  [4470, 0.18, 0.08],
];
/** The head's ring: pitched `k` times, `late`, `vol` as loud and `long` as long. */
const head = (k: number, late: number, vol: number, long: number): Blow['steel'] =>
  HEAD.map(([hz, fall, v], i) => [hz * k, 0, late, 0.001, fall * long, v * vol, 5 + 4 * i]);
/** Up as it arcs in `on` s, `v` strong, then down to nothing at `end`. */
const burst = (v: number, end: number, on = 0.0008): Curve => [
  [0, 0],
  [on, v],
  [end * 0.3, v * 0.45],
  [end * 0.6, v * 0.14],
  [end, 0],
];
const held = (v: number): Curve => [[0, v]];

/** The peak every sound of the arc is brought to: how loud each plays is levels.ts's. */
export const PEAK = 0.95;

/**
 * On guard: the emitter idles, a low rough current that stumbles, a spark now and then. `secs` long and as much as `seam` more,
 * its end joined to its start (render.ts).
 */
export const IDLE = { secs: 3, seam: 0.4, peak: 0.42 };
const idle = (v: number): Curve => [
  [0, v],
  [IDLE.secs + IDLE.seam, v],
];
export const HUM: Current = {
  buzz: [
    { hz: held(58), band: held(330), q: 0.9, vol: idle(0.7), rough: 0.16, body: 0.7 },
    { hz: held(83), band: held(1150), q: 1.6, vol: idle(0.16), rough: 0.45 },
  ],
  sparks: [{ rate: held(7), band: held(2900), q: 2.2, vol: idle(0.45) }],
  drive: 0.8,
};

/**
 * The wind-ups, told from behind: which attack comes is heard in the first tenth of a second.
 * The thrust's: a hard spark at once, then the current drawn up the blade, higher and tighter up to the strike.
 */
export const WIND_THRUST: Current = {
  buzz: [
    {
      hz: [
        [0, 210],
        [0.1, 290],
        [0.48, 1250],
      ],
      band: [
        [0, 1500],
        [0.1, 1900],
        [0.48, 5200],
      ],
      q: 1.7,
      vol: [
        [0, 0],
        [0.004, 0.85],
        [0.09, 0.6],
        [0.42, 1],
        [0.465, 0.9],
        [0.48, 0],
      ],
      rough: 0.14,
      body: 0.12,
    },
  ],
  sparks: [
    { rate: held(2600), band: held(4200), q: 1.2, vol: burst(1, 0.06) },
    {
      rate: [
        [0, 40],
        [0.48, 700],
      ],
      band: [
        [0, 2600],
        [0.48, 7000],
      ],
      q: 2,
      vol: [
        [0, 0.2],
        [0.46, 0.55],
        [0.48, 0],
      ],
    },
  ],
  drive: 1.4,
};
/** The swing's: wide and low, the blade fed in three heaves, lower and lower, as a transformer under load. */
export const WIND_SWING: Current = {
  buzz: [
    {
      hz: [
        [0, 86],
        [0.38, 49],
      ],
      band: [
        [0, 760],
        [0.38, 420],
      ],
      q: 0.8,
      vol: [
        [0, 0],
        [0.004, 1],
        [0.08, 0.5],
        [0.11, 0.95],
        [0.19, 0.45],
        [0.23, 0.9],
        [0.31, 0.4],
        [0.38, 0],
      ],
      rough: 0.3,
      body: 0.45,
    },
  ],
  sparks: [{ rate: held(500), band: held(900), q: 1, vol: burst(0.35, 0.09) }],
  blow: {
    stray: 0.03,
    air: [
      [620, 480, 250, 1.1, 0, 0.012, 0.36, 2.4, 0.9],
      [1500, 1100, 600, 1.4, 0, 0.05, 0.3, 0.9, 1],
    ],
    steel: [[62, -0.5, 0, 0.004, 0.34, 0.5]],
  },
  drive: 1.3,
  glue: 0.25,
};

/** The thrust: let go at the strike in one dry crack, its pitch falling through the floor. */
export const THRUST: Current = {
  buzz: [
    {
      hz: [
        [0.05, 1300],
        [0.066, 1400],
        [0.15, 90],
      ],
      band: [
        [0.05, 5000],
        [0.066, 4200],
        [0.16, 600],
      ],
      q: 1.1,
      vol: [
        [0, 0],
        [0.05, 0.25],
        [0.064, 0.3],
        [0.066, 1],
        [0.09, 0.6],
        [0.17, 0],
      ],
      rough: 0.3,
      body: 0.3,
    },
  ],
  sparks: [
    {
      rate: held(3200),
      band: [
        [0.066, 5200],
        [0.2, 3000],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.064, 0.1],
        [0.066, 1],
        [0.085, 0.4],
        [0.2, 0],
      ],
    },
  ],
  blow: { air: [], steel: [[190, -9, 0.066, 0.001, 0.1, 0.9]] },
  drive: 1.4,
  glue: 0.6,
};
/** The swing: the arc torn wide open by the air, at its top as it crosses. */
export const SWING: Current = {
  buzz: [
    {
      hz: [
        [0, 92],
        [0.117, 148],
        [0.4, 61],
      ],
      band: [
        [0, 420],
        [0.117, 1900],
        [0.4, 380],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.06, 0.4],
        [0.117, 1],
        [0.2, 0.5],
        [0.4, 0],
      ],
      rough: 0.4,
      body: 0.3,
    },
  ],
  sparks: [
    {
      rate: held(420),
      band: held(2600),
      q: 1.5,
      vol: [
        [0, 0],
        [0.117, 0.5],
        [0.4, 0],
      ],
    },
  ],
  blow: { stray: 0.04, air: [[240, 1000, 300, 1, 0, 0.115, 0.28, 2.4, 0.8]], steel: [] },
  drive: 1.4,
};
/** The swing's sound goes over from one side to the other between these seconds of it: half of it is played on each (index.ts). */
export const CROSSES = [0.05, 0.19] as const;

/** On the player: the snap of the arc as it finds him, the thump of it in his body, then what it burns, sizzling. */
export const HIT: Current = {
  buzz: [
    {
      hz: [
        [0, 340],
        [0.05, 120],
        [0.2, 74],
      ],
      band: [
        [0, 3000],
        [0.08, 800],
      ],
      q: 0.9,
      vol: burst(0.9, 0.2),
      rough: 0.4,
      body: 0.35,
    },
  ],
  sparks: [
    { rate: held(4000), band: held(4800), q: 0.7, vol: burst(1, 0.05, 0.0004) },
    {
      rate: [
        [0, 2600],
        [0.4, 160],
      ],
      band: [
        [0, 5200],
        [0.4, 3600],
      ],
      q: 1.3,
      vol: [
        [0, 0],
        [0.03, 0.3],
        [0.08, 0.6],
        [0.2, 0.3],
        [0.42, 0],
      ],
    },
  ],
  blow: { air: [], steel: [[118, -3, 0, 0.002, 0.16, 0.9]] },
  drive: 1.4,
  glue: 0.5,
};

/** Stopped on the katana's guard: the arc grinds on the steel, choked; its two bites `gap` s apart, the blade's ring `k` high. */
const blocked = (gap: number, k: number): Current => ({
  buzz: [
    {
      hz: held(132 * k),
      band: [
        [0, 2400],
        [0.2, 1300],
      ],
      q: 1.1,
      vol: [
        [0, 0],
        [0.0008, 1],
        [gap, 0.4],
        [gap + 0.002, 0.9],
        [0.12, 0.3],
        [0.2, 0],
      ],
      rough: 0.45,
      body: 0.25,
    },
  ],
  sparks: [{ rate: held(1500), band: held(4600), q: 1.2, vol: burst(0.8, 0.19) }],
  blow: {
    stray: 0.04,
    air: [],
    steel: [[138, -2, 0, 0.002, 0.11, 0.6], ...head(1.5 * k, 0, 0.8, 0.4)],
  },
  drive: 2.2,
});
export const BLOCK_A = blocked(0.026, 1.06);
export const BLOCK_B = blocked(0.041, 0.94);
/**
 * Beaten aside: a discharge, a shower of sparks thrown up and falling, and the katana ringing clean and long over it: the
 * high partials of its own parry (katana/data.ts PARRIED), so that it is known for one.
 */
export const PARRIED: Current = {
  buzz: [
    {
      hz: [
        [0, 900],
        [0.09, 110],
        [0.3, 46],
      ],
      band: [
        [0, 4200],
        [0.12, 900],
        [0.3, 300],
      ],
      q: 1,
      vol: burst(1, 0.3, 0.0005),
      rough: 0.35,
      body: 0.3,
    },
  ],
  sparks: [
    { rate: held(5000), band: held(6200), q: 0.7, vol: burst(1, 0.07, 0.0004) },
    {
      rate: [
        [0, 1500],
        [0.2, 700],
        [0.75, 40],
      ],
      band: [
        [0, 4200],
        [0.12, 7600],
        [0.75, 5000],
      ],
      q: 2.6,
      vol: [
        [0, 0],
        [0.04, 0.5],
        [0.15, 0.55],
        [0.75, 0],
      ],
    },
  ],
  blow: {
    air: [],
    steel: [
      [150, -3, 0, 0.002, 0.14, 0.8],
      [2460, 0, 0, 0.0006, 0.6, 0.12, 4],
      [3280, 0, 0, 0.0006, 0.75, 0.14, 5],
      [4920, 0, 0.002, 0.0006, 0.94, 0.26, 4],
      [7430, 0, 0.004, 0.0008, 0.8, 0.15, 7],
      [10260, 0, 0.004, 0.0008, 0.5, 0.06, 11],
    ],
  },
  drive: 3.4,
};
/** Let go of by a dead guard: the current runs down, catches twice on its way, and goes out in a last spark. */
export const OFF: Current = {
  buzz: [
    {
      hz: [
        [0, 230],
        [0.25, 120],
        [0.6, 58],
        [0.95, 21],
      ],
      band: [
        [0, 2300],
        [0.3, 900],
        [0.95, 160],
      ],
      q: 1,
      vol: [
        [0, 0],
        [0.004, 1],
        [0.2, 0.8],
        [0.26, 0.2],
        [0.3, 0.75],
        [0.48, 0.55],
        [0.53, 0.12],
        [0.57, 0.5],
        [0.95, 0],
      ],
      rough: 0.35,
      body: 0.4,
    },
  ],
  sparks: [
    {
      rate: [
        [0, 500],
        [0.95, 14],
      ],
      band: held(3400),
      q: 1.8,
      vol: [
        [0, 0],
        [0.004, 0.5],
        [0.95, 0.12],
        [0.98, 0],
      ],
    },
  ],
  drive: 3,
};

/** Fallen from a dead guard's hands: the shaft's foot on the ground, wood under an iron cap; then the head, flat. */
export const BUTT: Blow = {
  stray: 0.05,
  air: [
    [1300, 1100, 600, 1.1, 0, 0.0008, 0.04, 2],
    [3400, 3000, 2000, 1, 0, 0.0008, 0.015, 0.8],
  ],
  steel: [
    [287, -0.5, 0, 0.001, 0.07, 0.42],
    [523, -0.4, 0, 0.001, 0.055, 0.3],
    [1610, 0, 0, 0.001, 0.09, 0.08, 13],
  ],
};
export const FALL: Blow = {
  stray: 0.05,
  air: [
    [4200, 3700, 1900, 0.8, 0, 0.0008, 0.035, 2],
    [1100, 900, 450, 1, 0, 0.001, 0.07, 1.7],
    [5200, 4600, 3600, 1.4, 0.04, 0.004, 0.09, 0.5, 0.9],
  ],
  steel: [...head(1, 0, 1.15, 1.3), [126, -1.5, 0, 0.002, 0.1, 0.6]],
};

/** Ticks before it strikes that each attack's air is heard: its loudest is then the strike itself. */
export const LEAD = { thrust: 4, swing: 7 };
/** The share of a wind-up past which its cue is no longer worth giving: he was out of sight, or the page away. */
export const LATE = 0.4;
/** How far each play strays in pitch, so that guards who strike together never sound as one (a share). */
export const STRAY = 0.05;
/** Metres up him that his halberd is heard from; how far to each side of him its blade starts and ends a swing. */
export const TALL = 1.3;
export const SPAN = 2.2;
/**
 * The hum of the guards on their guard, one for them all: whole within `near` m of one, nothing past `far`; it is where they are,
 * the nearest counting most. `level` the most of it (Loop.set()).
 */
export const NEAR = { near: 1.2, far: 5.5, level: 1 };
/** dB of a blow on him who plays, over its level (levels.ts LOUD). */
export const DB = { own: 0 };
/**
 * A blow on him comes with the newest snapshot, his guard is drawn some 0.1 s behind (INTERP_DELAY): the ticks round the strike
 * as drawn between which a wound of his is that blow's, and how much further than its reach (metres). It is heard at the
 * strike as drawn.
 */
export const BLAMED = { before: 16, after: 6, slack: 1 };
/** The fall: the speed (m/s) an end comes down at that is heard whole, the least heard, and the knocks of each end. */
export const DROPPED = { whole: 4.5, least: 0.9, knocks: 2 };
