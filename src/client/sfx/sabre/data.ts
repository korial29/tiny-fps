// The marine's sabre and shield of light heard (the user, 2026-12-31), as numbers. His taste for blades: serious, sharp, thin; never a
// whoosh with an electric buzz over it. So each move is one line of light: its air, its fine sparks and its thread of current go
// up and down together, in one narrow band, high over the guards' halberd (halberd/data.ts), with none of its low arc; and no
// steel rings in it, which is the katana's. No hum that swings with the blade, no pure note that slides: a film's.
import { CUT } from '../../../shared/types';
import type { Current, Curve } from '../halberd/current';
import type { Blow } from '../katana/forge';

/** The peak every sound is brought to, under full scale: how loud each plays is levels.ts's. */
export const PEAK = 0.9;
/** How hard they run into the shaper (halberd/current.ts): next to clean, the halberd's grit was too much (the user, 2026-12-31). */
const CLEAN = 0.6;
/** What brings the body of a blow up under its first tick (halberd/current.ts `glue`), with no harmonic. */
const GLUE = 0.3;

const held = (v: number): Curve => [[0, v]];
/** From `at` up to `v` in `on` s, then dying away to nothing `fall` s later. */
const burst = (v: number, fall: number, at = 0, on = 0.0008): Curve => [
  [0, 0],
  [at, 0],
  [at + on, v],
  [at + on + fall * 0.25, v * 0.42],
  [at + on + fall * 0.55, v * 0.13],
  [at + on + fall, 0],
];

/** A line of light: where it is heard and how strong, as it goes; its thread of current `hz` times a second. */
interface Line {
  band: Curve;
  vol: Curve;
  hz: Curve;
  /** How narrow, the share of its thread, and how dense its sparks. */
  q: number;
  thread: number;
  rate: number;
}
const line = ({ band, vol, hz, q, thread, rate }: Line): Pick<Current, 'buzz' | 'sparks'> => ({
  buzz: [{ hz, band, q, vol: vol.map(([t, v]) => [t, v * thread]), rough: 0.07 }],
  sparks: [{ rate: held(rate), band, q, vol }],
});

/**
 * Drawn, on the draw's own clock (gladius/motion/data/passes.ts DRAWN): the hilt off the hip at 0.13 s, a small catch; the
 * blade out from 0.3 to 0.43 s, a crack of light then the line running up it; and it is there, a glint that fades.
 */
export const OUT: Current = {
  ...line({
    band: [
      [0.3, 2600],
      [0.43, 8200],
      [0.68, 7000],
    ],
    vol: [
      [0, 0],
      [0.298, 0],
      [0.301, 0.75],
      [0.325, 0.5],
      [0.42, 0.95],
      [0.45, 0.35],
      [0.68, 0],
    ],
    hz: [
      [0.3, 420],
      [0.43, 1150],
    ],
    q: 2.6,
    thread: 0.4,
    rate: 3600,
  }),
  blow: {
    air: [
      [3100, 2900, 2300, 1.6, 0.13, 0.0008, 0.022, 0.8],
      [7600, 7600, 5200, 0.9, 0.3, 0.0006, 0.022, 1.7],
      [3000, 8600, 9800, 4, 0.302, 0.12, 0.12, 1.3],
    ],
    steel: [
      [1240, -0.5, 0.13, 0.001, 0.03, 0.12],
      [5870, 0, 0.415, 0.012, 0.25, 0.07],
      [8790, 0, 0.42, 0.01, 0.18, 0.045],
    ],
  },
  drive: CLEAN,
};
/** Put away (STOWED): the line runs back down into the hilt from 0.05 to 0.15 s and is cut off; the hilt home on the hip at 0.38. */
export const AWAY: Current = {
  ...line({
    band: [
      [0.02, 8000],
      [0.05, 7600],
      [0.15, 2300],
    ],
    vol: [
      [0, 0],
      [0.02, 0.3],
      [0.05, 0.8],
      [0.14, 0.7],
      [0.156, 0],
    ],
    hz: [
      [0.05, 1050],
      [0.15, 380],
    ],
    q: 2.6,
    thread: 0.4,
    rate: 3000,
  }),
  blow: {
    air: [
      [8200, 7200, 2400, 4, 0.03, 0.03, 0.12, 1.1],
      [5200, 5000, 3000, 1, 0.152, 0.0006, 0.018, 1],
      [2700, 2500, 1700, 1.4, 0.38, 0.0008, 0.03, 0.75],
    ],
    steel: [[980, -0.6, 0.38, 0.001, 0.04, 0.14]],
  },
  drive: CLEAN,
};

/** A cut's line with its air in the same band: `peak` s in at its highest and strongest, over at `end`. */
const cut = (
  [from, at, to]: readonly [number, number, number],
  peak: number,
  end: number,
  hz: Curve,
  q: number,
): Current => ({
  ...line({
    band: [
      [0, from],
      [peak, at],
      [end, to],
    ],
    vol: [
      [0, 0],
      [peak * 0.5, 0.3],
      [peak, 1],
      [peak + (end - peak) * 0.22, 0.5],
      [peak + (end - peak) * 0.55, 0.14],
      [end, 0],
    ],
    hz,
    q,
    thread: 0.34,
    rate: 4200,
  }),
  blow: { stray: 0.04, air: [[from, at, to, q * 1.2, 0, peak, end - peak, 1.7]], steel: [] },
  drive: CLEAN,
});
/** Across and down: the widest, it opens up to its strike and falls away after it. */
export const SLASH = cut(
  [2600, 6500, 2900],
  0.045,
  0.29,
  [
    [0, 480],
    [0.045, 860],
    [0.29, 430],
  ],
  2.6,
);
/** Back up the other way: shorter, and it goes out high where the slash falls. */
export const RETURN = cut(
  [3400, 6900, 8600],
  0.042,
  0.22,
  [
    [0, 560],
    [0.042, 900],
    [0.22, 1180],
  ],
  3,
);
/** A needle: the shortest, the highest and the narrowest, let go at once. */
export const THRUST = cut(
  [5000, 8200, 6400],
  0.016,
  0.14,
  [
    [0, 1000],
    [0.016, 1500],
    [0.14, 1100],
  ],
  3.6,
);

/** In flesh: a snick, clean, then what it burns, a fine sizzle that dies; a small dull knock under it. */
export const FLESH: Current = {
  sparks: [
    { rate: held(5000), band: held(8200), q: 0.9, vol: burst(1, 0.03) },
    {
      rate: [
        [0.02, 2400],
        [0.26, 250],
      ],
      band: [
        [0.02, 6600],
        [0.26, 4300],
      ],
      q: 1.8,
      vol: burst(0.55, 0.23, 0.014, 0.012),
    },
  ],
  blow: {
    stray: 0.05,
    air: [
      [9400, 9400, 6500, 0.8, 0, 0.0008, 0.022, 2],
      [3900, 3300, 1500, 1.3, 0.01, 0.004, 0.08, 1.5, 0.5],
    ],
    steel: [[172, -3, 0.01, 0.003, 0.08, 0.42]],
  },
  drive: CLEAN,
  glue: GLUE,
};
/** On a wall: a hard tick, then the light scoring it, its sparks thrown off and falling one by one. */
export const WALL: Current = {
  buzz: [
    {
      hz: [
        [0, 760],
        [0.12, 520],
      ],
      band: [
        [0, 5600],
        [0.12, 3800],
      ],
      q: 2,
      vol: burst(0.4, 0.12),
      rough: 0.2,
    },
  ],
  sparks: [
    { rate: held(5200), band: held(5600), q: 0.9, vol: burst(1, 0.07) },
    {
      rate: [
        [0.03, 900],
        [0.38, 60],
      ],
      band: [
        [0.03, 7600],
        [0.38, 5200],
      ],
      q: 3.2,
      vol: burst(0.6, 0.34, 0.02, 0.02),
    },
  ],
  blow: {
    stray: 0.06,
    air: [
      [4200, 4000, 2600, 0.9, 0, 0.0006, 0.03, 2],
      [1700, 1600, 1100, 1.3, 0, 0.0008, 0.04, 0.9],
    ],
    steel: [[640, -0.8, 0, 0.0008, 0.05, 0.22]],
  },
  drive: CLEAN,
  glue: GLUE,
};

/**
 * The shield thrown open round the left arm, on the arm's own spring (gladius/motion/data/life.ts RISE and GROWS: it grows from
 * 0.05 to 0.145 s): the bracelet lets go, the circle spreads in quick fine steps closer and closer, and sets, round and glassy.
 */
const STEPS = [0.048, 0.07, 0.088, 0.103, 0.115, 0.125, 0.134];
const SET = 0.145;
export const OPEN: Current = {
  sparks: [
    {
      rate: held(3400),
      band: [
        [0.045, 2200],
        [SET, 5200],
        [0.33, 4600],
      ],
      q: 2,
      vol: [
        [0, 0],
        [0.045, 0.15],
        [SET - 0.005, 0.6],
        [SET + 0.03, 0.2],
        [0.33, 0],
      ],
    },
  ],
  blow: {
    air: [
      [2600, 2500, 1900, 1.4, 0, 0.0008, 0.022, 1.3],
      ...STEPS.map((t, i): Blow['air'][number] => {
        const hz = 2500 * 1.13 ** i;
        return [hz, hz, hz * 0.9, 3, t, 0.0008, 0.014, 0.7 + 0.1 * i];
      }),
      [5400, 5200, 4300, 1.2, SET, 0.0008, 0.03, 1.2],
    ],
    steel: [
      [880, -0.4, 0, 0.001, 0.035, 0.16],
      [1890, 0, SET, 0.002, 0.15, 0.13, 7],
      [3010, 0, SET, 0.002, 0.2, 0.1, 9],
      [4730, 0, SET, 0.002, 0.14, 0.06, 13],
    ],
  },
  drive: CLEAN,
};
/** Folded back (FALL: from 0.02 to 0.137 s): the same steps the other way, further and further apart, softer, and the bracelet shut. */
export const FOLD: Current = {
  sparks: [
    {
      rate: held(2600),
      band: [
        [0.02, 4800],
        [0.15, 1900],
      ],
      q: 2,
      vol: [
        [0, 0],
        [0.03, 0.45],
        [0.14, 0.2],
        [0.16, 0],
      ],
    },
  ],
  blow: {
    air: [
      ...[0.02, 0.03, 0.043, 0.06, 0.082, 0.108].map((t, i): Blow['air'][number] => {
        const hz = 5000 * 0.86 ** i;
        return [hz, hz, hz * 0.85, 3, t, 0.0008, 0.014, 1 - 0.09 * i];
      }),
      [2300, 2200, 1600, 1.4, 0.142, 0.0008, 0.026, 1.4],
    ],
    steel: [[760, -0.5, 0.142, 0.001, 0.04, 0.2]],
  },
  drive: CLEAN,
};

/** A cut stopped on the shield: a dense knock on a taut disc of light, choked by the arm behind it; its two takes `k` apart. */
const blocked = (k: number, gap: number): Current => ({
  sparks: [
    { rate: held(5200), band: held(4300 * k), q: 0.9, vol: burst(1, 0.06) },
    {
      rate: held(1300),
      band: [
        [gap, 5600],
        [0.2, 3600],
      ],
      q: 2.4,
      vol: burst(0.5, 0.17, gap),
    },
  ],
  blow: {
    stray: 0.04,
    air: [
      [4600, 4300, 2400, 0.9, 0, 0.0006, 0.035, 2.2],
      [1900, 1700, 1000, 1.2, 0, 0.0008, 0.06, 1.7],
      [3700, 3500, 2300, 1.1, gap, 0.0008, 0.03, 1.2],
    ],
    steel: [
      [236 * k, -2, 0, 0.001, 0.085, 0.42],
      [1010 * k, -0.3, 0, 0.0008, 0.09, 0.3, 11],
      [1690 * k, -0.2, 0, 0.0008, 0.1, 0.22, 17],
      [2740 * k, -0.1, 0, 0.0008, 0.08, 0.16, 23],
    ],
  },
  drive: CLEAN,
  glue: GLUE,
});
export const BLOCK_A = blocked(1, 0.014);
export const BLOCK_B = blocked(1.09, 0.021);

/**
 * A cut parried, punched aside: a needle of a tick, the foe's blade thrown off in a line that flies up, and the disc left
 * singing, high, thin and long. Its partials lie between the katana's own parry's (katana/data.ts PARRIED), and come in one after the
 * other upward: known from it, and as clear a reward.
 */
export const PARRY: Current = {
  ...line({
    band: [
      [0, 4200],
      [0.11, 11000],
    ],
    vol: [
      [0, 0],
      [0.004, 0.5],
      [0.05, 0.6],
      [0.14, 0],
    ],
    hz: [
      [0, 700],
      [0.11, 1700],
    ],
    q: 3,
    thread: 0.3,
    rate: 4200,
  }),
  blow: {
    air: [
      [10500, 10500, 8000, 0.8, 0, 0.0005, 0.024, 2.1],
      [2500, 2300, 1500, 1.2, 0, 0.0008, 0.04, 1.2],
    ],
    steel: [
      [310, -2.5, 0, 0.001, 0.07, 0.34],
      [2630, 0, 0, 0.0008, 0.42, 0.13, 3],
      [4010, 0, 0.012, 0.001, 0.9, 0.3, 4],
      [6120, 0, 0.026, 0.001, 0.92, 0.29, 5],
      [8840, 0, 0.038, 0.001, 0.8, 0.14, 9],
      [11900, 0, 0.038, 0.001, 0.3, 0.06, 13],
    ],
  },
  drive: CLEAN,
};

/** A shot stopped on the shield: drunk by it, a short flat spit and a tap, nothing after it: many may come one after the other. */
export const STOP: Current = {
  sparks: [
    {
      rate: held(5000),
      band: [
        [0, 5200],
        [0.1, 2400],
      ],
      q: 1.4,
      vol: burst(0.9, 0.1),
    },
  ],
  blow: {
    stray: 0.07,
    air: [
      [4800, 4200, 1900, 1.1, 0, 0.0006, 0.045, 2],
      [1500, 1400, 900, 1.4, 0, 0.0008, 0.05, 1],
    ],
    steel: [[1420, -1.2, 0, 0.0008, 0.06, 0.24, 19]],
  },
  drive: CLEAN,
  glue: GLUE,
};
/** A shot struck back: the same tap, hard and bright, and it leaves again in a dart going up, a thin glint after it. */
export const BACK: Current = {
  ...line({
    band: [
      [0, 3600],
      [0.075, 10500],
    ],
    vol: [
      [0, 0],
      [0.001, 0.75],
      [0.03, 0.7],
      [0.075, 0.35],
      [0.12, 0],
    ],
    hz: [
      [0, 800],
      [0.075, 1900],
    ],
    q: 2.8,
    thread: 0.35,
    rate: 4600,
  }),
  blow: {
    stray: 0.04,
    air: [
      [8200, 8200, 6000, 0.8, 0, 0.0006, 0.024, 2.4],
      [2600, 2400, 1700, 1.2, 0, 0.0008, 0.03, 1],
    ],
    steel: [
      [3390, 0, 0, 0.0008, 0.18, 0.15, 7],
      [5240, 0, 0.006, 0.0008, 0.3, 0.18, 9],
      [7980, 0, 0.012, 0.0008, 0.24, 0.12, 13],
    ],
  },
  drive: CLEAN,
};

/** The hum, for him who holds it alone: `secs` long and as much as `seam` more, its end joined to its start (render.ts). */
export const IDLE = { secs: 2.6, seam: 0.4, peak: 0.4 };
const even = (v: number): Curve => [
  [0, v],
  [IDLE.secs + IDLE.seam, v],
];
/** Hardly a hum: a fine fizz of light, and under it a thread of current, faint, with no low note to it. */
export const HUM: Current = {
  buzz: [{ hz: held(236), band: held(2100), q: 2.2, vol: even(0.3), rough: 0.12 }],
  sparks: [{ rate: held(420), band: held(6200), q: 2.4, vol: even(0.6) }],
  drive: CLEAN,
};

/** How each cut of the shared code sounds, by CUT: which of the three, its level (dB) and its rate. */
export const SWINGS = {
  [CUT.THRUST]: ['thrust', 0, 1],
  [CUT.LEFT]: ['back', 0, 1],
  [CUT.RIGHT]: ['slash', 0, 1],
  // From overhead, and the specials: the same lines with more behind them.
  [CUT.SLASH]: ['slash', 1, 0.92],
  [CUT.LUNGE]: ['thrust', 1.5, 0.86],
  [CUT.ARC_L]: ['back', 1.5, 0.84],
  [CUT.ARC_R]: ['slash', 1.5, 0.86],
  [CUT.LEAP]: ['slash', 1.5, 0.84],
} as const satisfies Record<number, readonly ['slash' | 'back' | 'thrust', number, number]>;
/** A heavy cut's, over those: louder (dB) and slower. */
export const HEAVY = { db: 1.5, rate: 0.84 };
/** A deep wound, by a heavy cut or a last one: the same. */
export const DEEP = { db: 1.5, rate: 0.86 };
/** How far a play strays in pitch, a share either side: no two alike. */
export const STRAY = 0.03;
/** dB of another's shield opening and folding: many may stand on guard at once. */
export const OTHERS = -3;
