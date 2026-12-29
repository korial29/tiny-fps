// The caves heard (docs/CAVES.md, the user, 2026-12-28), in numbers: how each sound is made (render.ts reads them), then
// when and how loud it is played (index.ts, scenes.ts, ship.ts). Synthesised, our own, no recording.
import { CUES } from '../../caves/ship/flight.data';
import type { LeapCry } from '../cry/data';
import type { Blow } from '../katana/forge';
import type { Voice } from '../synth';
import { HIS } from '../voices';
import type { Cry } from '../voices';

/** The rock's answer to a sound: seconds to die away, its share of the sound, and how dull it is (a one-pole's share, 1 bright). */
export interface Room {
  secs: number;
  wet: number;
  dull: number;
}
/** Near him in a passage; in a big hall; from the chasm's far side, where the hall is louder than what is in it. */
export const NEAR: Room = { secs: 0.7, wet: 0.22, dull: 0.5 };
export const HALL: Room = { secs: 1.7, wet: 0.5, dull: 0.42 };
export const CHASM: Room = { secs: 2.1, wet: 0.75, dull: 0.36 };
/** Behind his own feet (the user, 2026-12-29: louder, with a reverb): in a passage, and in a big hall. */
export const STEPS_NEAR: Room = { secs: 1, wet: 0.42, dull: 0.55 };
export const STEPS_HALL: Room = { secs: 1.5, wet: 0.6, dull: 0.48 };
/** What 25 m of air and rock take off a sound's edge (a one-pole's share). */
export const AFAR = 0.42;

/**
 * CAVES_WARN: it lets go, right over him. Loud at once, or the half second it has is gone: a hiss with an edge that no
 * gun has, up at 6 kHz and torn, a throat's growl rising under it, and its hind claws scraping loose.
 */
export const WARN: { hiss: Blow; throat: Voice[] } = {
  hiss: {
    air: [
      [4600, 6800, 5200, 1.1, 0, 0.015, 0.6, 3.4, 0.55],
      [2300, 3400, 2600, 1.6, 0, 0.02, 0.5, 2.2, 0.8],
      [9000, 7000, 5000, 1, 0.002, 0.004, 0.09, 1.6],
    ],
    steel: [],
  },
  throat: [
    [1, 180, 1.3, 0.02, 0.2, 0.22, 0.12, 0.2, 0, 1, 0.42],
    [1, 1250, 0.8, 0.12, 0.12, 0.18, 0.09, 0.35, 0, 1, 0.2],
    [0, 3600, 0, 0.001, 0, 0.006, 0, 0.5, 0, 1, 0.3, 0.02],
    [0, 3100, 0, 0.001, 0, 0.006, 0, 0.5, 0, 1, 0.26, 0.055],
  ],
};

/** One claw set on the rock, `late` s in: a dry tick, and its scrape. */
const claw = (late: number, vol: number, hz: number): Voice[] => [
  [0, hz, 0, 0.001, 0, 0.007, 0, 0.5, 0, 1, 0.3 * vol, late],
  [3, 9000, -2, 0.001, 0, 0.012, 0, 0.7, 0, 1, 0.7 * vol, late],
  [3, 4200, -3, 0.004, 0.01, 0.07, 0.3, 0.32, 0, 1, 0.5 * vol, late + 0.008],
];
/** CAVES_CLAWS: two strides of a heavy body on four feet, never even. */
export const CLAWS: Voice[] = [
  claw(0, 1, 3500),
  claw(0.045, 0.6, 2900),
  claw(0.17, 0.75, 3900),
  claw(0.29, 0.9, 3200),
  claw(0.315, 0.5, 4100),
  claw(0.47, 0.6, 3000),
].flat();

/** CAVES_GRIT: what the claws loosen, on the floor by him: pebbles that bounce, then sand: [late, hz, volume]. */
export const PEBBLES: [number, number, number][] = [
  [0, 1500, 1],
  [0.09, 2300, 0.5],
  [0.16, 1650, 0.45],
  [0.21, 1900, 0.8],
  [0.33, 2600, 0.35],
  [0.37, 1750, 0.3],
  [0.52, 2100, 0.5],
  [0.6, 2900, 0.22],
];
export const GRIT: Voice[] = [
  ...PEBBLES.flatMap(([late, hz, vol]): Voice[] => [
    [2, hz, -2, 0.001, 0, 0.022, 0, 1, 0, 1, 0.45 * vol, late],
    [3, 8000, 0, 0.001, 0, 0.012, 0, 0.6, 0, 1, 0.4 * vol, late],
  ]),
  [3, 12000, 0, 0.12, 0.2, 0.55, 0.5, 0.35, 0, 1, 0.14, 0.05],
];

/** CAVES_RATTLE: it looks at him: a throat that clicks slower and slower over a breath, 0.9 s. */
export const RATTLE: LeapCry = {
  drive: 1.8,
  vol: 0.85,
  parts: [
    {
      at: 0,
      len: 0.92,
      up: 0.08,
      off: 0.25,
      vol: 3,
      wave: 'noise',
      band: {
        hz: [
          [0, 900],
          [0.5, 640],
          [1, 480],
        ],
        q: 4,
      },
      teeth: {
        hz: [
          [0, 34],
          [0.6, 23],
          [1, 13],
        ],
        dry: 6,
        floor: 0.05,
      },
    },
    {
      at: 0,
      len: 0.9,
      up: 0.15,
      off: 0.3,
      vol: 0.5,
      wave: 'saw',
      torn: 0.12,
      hz: [
        [0, 74],
        [1, 52],
      ],
      band: { hz: [[0, 330]], q: 1 },
    },
    {
      at: 0.1,
      len: 0.8,
      up: 0.3,
      off: 0.4,
      vol: 0.16,
      wave: 'noise',
      band: { hz: [[0, 3800]], q: 0.8 },
    },
  ],
};

/** CAVES_DRIP on stone, CAVES_PLINK in a pool: a drop's own rising note, the second with the bubble it takes down. */
export const DRIP: Voice[] = [
  [2, 1500, 9, 0.001, 0, 0.045, 0, 1, 0, 1, 0.7],
  [3, 7000, 0, 0.001, 0, 0.006, 0, 0.6, 0, 1, 0.3],
];
export const PLINK: Voice[] = [
  [2, 620, 5, 0.002, 0.005, 0.1, 0, 1, 0, 1, 0.75],
  [2, 980, 7, 0.002, 0, 0.055, 0, 1, 0, 1, 0.4, 0.085],
];

/** The loops, seconds, their peak, and their bands of noise: [Hz, sharpness, share]; the swells of each a whole number a loop. */
export interface Bed {
  secs: number;
  peak: number;
  bands: readonly (readonly [hz: number, q: number, share: number, swells: number])[];
}
/** CAVES_WIND: over the shafts' mouths, as over a bottle's: two hollow notes that come and go. */
export const WIND: Bed = {
  secs: 9,
  peak: 0.5,
  bands: [
    [165, 4, 1, 2],
    [262, 7, 0.55, 3],
    [520, 2.5, 0.22, 1],
  ],
};
/** CAVES_STREAM: water over stones: a hush, and bubbles in it (BUBBLES a second). */
export const STREAM: Bed = {
  secs: 5,
  peak: 0.5,
  bands: [
    [420, 0.8, 0.5, 2],
    [1500, 0.7, 0.4, 3],
  ],
};
export const BUBBLES = 26;
/** CAVES_FALL: seven metres of it into a pool. */
export const FALL: Bed = {
  secs: 4,
  peak: 0.6,
  bands: [
    [190, 0.6, 1, 1],
    [900, 0.5, 0.8, 2],
    [3600, 0.6, 0.5, 3],
  ],
};

/** A bird's phrase: [late, Hz at its start, at its middle, at its end, seconds, volume] a whistled note. */
export type Whistle = readonly [number, number, number, number, number, number];
/** CAVES_BIRD: a slow call, up then down; CAVES_CHIRP: a small one's quick trill. */
export const BIRD: readonly Whistle[] = [
  [0, 2300, 2750, 2700, 0.16, 0.7],
  [0.23, 2700, 3250, 3150, 0.13, 0.9],
  [0.42, 3150, 2600, 2150, 0.3, 1],
  [0.86, 2350, 2500, 2100, 0.2, 0.5],
];
export const CHIRP: readonly Whistle[] = Array.from({ length: 7 }, (_, i): Whistle => [
  0.075 * i + (i > 4 ? 0.09 : 0),
  4300 - 90 * i,
  5000 - 60 * i,
  3900 - 70 * i,
  0.05,
  0.55 + 0.45 * Math.sin((Math.PI * (i + 1)) / 8),
]);

/** CAVES_YELL: it has his leg: a short "hah!", surprise more than pain. */
export const YELL: Cry = {
  ...HIS,
  len: 0.5,
  hz: [190, 345, 315, 190],
  hold: 0.17,
  rasp: 0.4,
  seed: 309,
};
/**
 * CAVES_SCREAM: the long one, as it gets to his face: thrown up to 430 Hz and held there, torn, catching as it squeezes; from
 * `shut` s on it goes through the body on his mouth (a low-pass closing in `over` s to `k`), then his breath is gone.
 */
export const SCREAM: Cry = {
  ...HIS,
  len: 2.25,
  hz: [250, 430, 465, 215],
  up: 0.13,
  hold: 1.2,
  vib: [6.3, 0.035],
  shim: 0.55,
  rasp: 0.55,
  breath: [0.25, 0.9],
  F: [
    [860, 380, 130, 1],
    [1320, 720, 150, 0.75],
    [2650, 2300, 220, 0.4],
    [3600, 3200, 320, 0.2],
  ],
  choke: 2.02,
  catch: [8, 0.5],
  air: 2,
  vol: 0.9,
  seed: 310,
};
/** `back`: how much of the level lost is given back: he screams harder into it. */
export const MUFFLE = { shut: 0.55, over: 0.3, k: 0.05, back: 4.5 };

/** The hall behind the scream: less than behind a shot, or it would answer in his open voice once he is shut in. */
export const SCREAMED: Room = { ...CHASM, secs: 1.7, wet: 0.34 };

/** CAVES_THUD: his knees, then his body: a dull weight on stone, his webbing and its buckles. */
export const THUD: Voice[] = [
  [2, 78, -2.5, 0.002, 0.02, 0.2, 0, 1, 0, 1, 1],
  [3, 700, -2, 0.002, 0.01, 0.14, 0, 0.2, 0, 1, 0.8],
  [3, 5000, 0, 0.001, 0, 0.03, 0, 0.5, 0, 1, 0.22, 0.01],
  [2, 2350, 0, 0.001, 0, 0.05, 0, 1, 0, 1, 0.1, 0.05],
];

/** CAVES_GURGLE: what gets up in him breathes: wet, low, no voice of his left. */
export const GURGLE: LeapCry = {
  drive: 1.7,
  vol: 0.85,
  parts: [
    {
      at: 0,
      len: 1.5,
      up: 0.35,
      off: 0.5,
      vol: 2.4,
      wave: 'noise',
      band: {
        hz: [
          [0, 340],
          [0.4, 620],
          [0.7, 460],
          [1, 300],
        ],
        q: 5,
      },
      teeth: {
        hz: [
          [0, 9],
          [0.4, 19],
          [0.75, 14],
          [1, 7],
        ],
        dry: 3.5,
        floor: 0.08,
      },
    },
    {
      at: 0.15,
      len: 1.3,
      up: 0.3,
      off: 0.5,
      vol: 0.9,
      wave: 'saw',
      torn: 0.22,
      hz: [
        [0, 58],
        [0.45, 92],
        [1, 47],
      ],
      band: {
        hz: [
          [0, 380],
          [0.5, 640],
          [1, 320],
        ],
        q: 1.6,
      },
    },
    {
      at: 0.2,
      len: 1.2,
      up: 0.5,
      off: 0.5,
      vol: 0.22,
      wave: 'noise',
      band: { hz: [[0, 1900]], q: 1 },
    },
  ],
};

/** CAVES_CLATTER: his rifle over the lip and down the chasm, each blow further: [late, Hz, volume]. */
export const CLANKS: [number, number, number][] = [
  [0, 1080, 1],
  [0.1, 1420, 0.45],
  [0.78, 960, 0.6],
  [0.98, 1250, 0.35],
  [1.13, 1510, 0.2],
];
export const CLATTER: Voice[] = CLANKS.flatMap(([late, hz, vol]): Voice[] => [
  [3, 6000, -1, 0.001, 0.002, 0.04, 0, 0.6, 0, 1, 0.7 * vol, late],
  [2, hz, 0, 0.001, 0, 0.16, 0, 1, 0, 1, 0.3 * vol, late],
  [2, hz * 2.37, 0, 0.001, 0, 0.09, 0, 1, 0, 1, 0.2 * vol, late],
  [2, 130, -2, 0.001, 0.005, 0.08, 0, 1, 0, 1, 0.5 * vol, late],
]);

/**
 * The ship, heavy and grave: a military helicopter's throb, nothing that whines (the user, 2026-12-29, for the turbines'
 * whine and the rotors' flutter before it).
 *
 * CAVES_ENGINE: `secs` s to loop, a whole number of the rotor's turns: its `blades`, `chop` slaps a second. Each slap is the
 * blow of air (`blow`: from the first Hz down to the second as fast as `drop` s, gone in `dies`), its edge, what small speakers
 * have of it (`edge`: [Hz, seconds it lasts, share]), and the other rotor's, `flam` s behind, `other` of it. No two blades
 * slap alike (`uneven`: [share, seconds late]). Under them the wash they beat, and far under the turbine.
 */
export const ENGINE = {
  secs: 4,
  chop: 11,
  blades: 4,
  blow: { from: 125, to: 62, drop: 0.022, dies: 0.03 },
  edge: [
    [235, 0.017, 0.5],
    [370, 0.011, 0.32],
  ] as const,
  crack: { hz: 420, q: 0.8, dies: 0.014, share: 0.8 },
  flam: 0.013,
  other: 0.55,
  uneven: [
    [1, 0],
    [0.84, 0.0018],
    [0.94, -0.0012],
    [0.78, 0.001],
  ] as const,
  wash: [
    [95, 0.8, 0.8],
    [260, 0.7, 0.35],
  ] as const,
  /** Its hum, whole turns a loop, and its breath: [Hz, share]. */
  turbine: [
    [118, 0.05],
    [177, 0.035],
    [295, 0.012],
  ] as const,
  /** Into the soft clip: what gives the low blow its harmonics. */
  drive: 1.5,
  peak: 0.8,
};

/** Seconds from the ramp's start to its blow shut, as the scene shuts it. */
export const SHUT = CUES.shut - CUES.ramp;
/** CAVES_RAMP: the jacks' motor straining, low, then the ramp home in its frame, all its weight, and its locks. */
export const RAMP: Voice[] = [
  [1, 58, 0.25, 0.06, 0.5, 0.15, 0.02, 0.1, 0, 1, 0.55],
  [1, 87, 0.25, 0.08, 0.46, 0.16, 0.01, 0.07, 0, 1, 0.35],
  [3, 900, 0, 0.1, 0.44, 0.2, 0.2, 0.15, 0, 1, 0.25],
  [2, 58, -1.4, 0.001, 0.05, 0.4, 0, 1, 0, 1, 1, SHUT],
  [3, 1500, -2, 0.001, 0.01, 0.12, 0, 0.35, 0, 1, 0.8, SHUT],
  [1, 131, 0, 0.001, 0.01, 0.3, 0, 0.2, 0, 1, 0.3, SHUT],
  [3, 2600, 0, 0.001, 0.006, 0.04, 0, 0.4, 0, 1, 0.45, SHUT + 0.13],
  [3, 2100, 0, 0.001, 0.006, 0.04, 0, 0.4, 0, 1, 0.4, SHUT + 0.2],
];
/** Seconds from a skid's touch to the other's. */
const SKIDS = 0.17;
/** CAVES_LAND: its weight on the ground: one skid, then the other harder, the legs that give, the gravel under them. */
export const LAND: Voice[] = [
  [2, 66, -1.6, 0.003, 0.03, 0.3, 0, 1, 0, 1, 0.6],
  [3, 520, -1, 0.004, 0.03, 0.22, 0.1, 0.2, 0, 1, 0.5],
  [2, 54, -1.2, 0.003, 0.05, 0.5, 0, 1, 0, 1, 1, SKIDS],
  [2, 172, -1, 0.002, 0.01, 0.13, 0, 1, 0, 1, 0.4, SKIDS],
  [3, 640, -1, 0.004, 0.05, 0.42, 0.1, 0.22, 0, 1, 0.8, SKIDS],
  // The legs give, and hold.
  [1, 104, -0.55, 0.05, 0.1, 0.34, 0.03, 0.09, 0, 1, 0.42, SKIDS + 0.05],
  [1, 157, -0.4, 0.06, 0.08, 0.24, 0.04, 0.09, 0, 1, 0.2, SKIDS + 0.12],
];
/**
 * CAVES_SPIN: the turbines take the load, 1.6 s up to full power, and hold as it leaves the ground: a growl from `from` to
 * `to` Hz, its partials each less by `fall`, and the air it draws, `air` times as high.
 */
export const SPIN = {
  secs: 3,
  up: 1.6,
  off: 0.9,
  from: 58,
  to: 92,
  partials: 6,
  fall: 1.3,
  air: { times: 4, q: 1.2, share: 0.7 },
  peak: 0.6,
};
/**
 * CAVES_LIFT: the air it pushes down, from its skids off the ground to over the trees, 4 s: [seconds, how open the roar's band
 * is (Hz), its level], eased between them; the last is far off, a rumble.
 */
export const LIFT: readonly (readonly [number, number, number])[] = [
  [0, 70, 0],
  [0.35, 130, 0.8],
  [0.9, 230, 1],
  [1.8, 260, 0.95],
  [2.6, 170, 0.6],
  [3.4, 110, 0.25],
  [4.2, 80, 0],
];
