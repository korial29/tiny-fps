// The Jarl's fight heard (docs/JARL.md "Heard", 2026-12-25): each sound's voices (synth.ts Voice), the
// cries of his throat (voices.ts Cry), and how they are played (fight.ts). Synthesised as the
// Dictator's (../blows/data.ts): no recording, no line, no crowd. Every tell is its own kind of
// sound, so that it is known without looking: iron dragged (the sweep), air beaten faster and faster (the
// throw), a stamp then a rising growl (the leap), dry knuckles then a breath (the hand), a ring of
// steel (a cut), a snarl over scratched ground (the pounce), a moan that climbs (the howl).
import { THROW } from '../../../../shared/boss/jarl/data';
import { SOUND } from '../../sounds';
import type { Voice } from '../../synth';
import { HIS } from '../../voices';
import type { Cry } from '../../voices';

/** Turns a second of the axe in flight: its edge and its butt beat the air once each a turn. */
export const TURNS = 2.5;

/**
 * His stride, two steps, in metres at so many m/s, as his model walks (its GAIT.strides): a foot
 * comes down each half of it.
 */
export const STRIDES = [
  [0, 0.8],
  [1.5, 1.8],
  [5.4, 3.5],
] as const;

/** Metres short of its range the axe turned back: a wall or the ground sent it, not its own way's end. */
export const SHORT = 1.5;
/** Metres round his hand the axe was last seen in: he caught it. */
export const CAUGHT = 3;
/** How loud the axe in flight is `d` metres off: at its level within 3 m, 12 dB down 12 m off. */
export const flightAt = (d: number): number => Math.min(1, 3 / Math.max(d, 1e-3));
/** The axe's speed (and so its pitch) on its way out, and back. */
export const FLIGHT = [1, 1.12] as const;
/** The speed of each of the flurry's four cuts, told and swung: up, the last the highest. */
export const CUTS = [0.92, 1, 1.09, 1.22] as const;
/** Seconds into his RISE the haft breaks over his thigh, then the mask goes: his model's moments (its RISING, snapped and ripped). */
const [SNAP, RIP] = [0.94, 1.4];

/** Iron struck, `late` s in, at `hz`: a hard click and two partials that do not agree. */
const iron = (late: number, hz: number, vol: number, ring = 0.3): Voice[] => [
  [3, hz * 9, -4, 0.001, 0.004, 0.05, 0, 0.6, 0, 1, vol, late],
  [2, hz, -0.05, 0.001, 0.006, ring, 0.003, 1, 0, 1, vol * 0.5, late],
  [2, hz * 2.76, -0.03, 0.001, 0.004, ring * 0.6, 0.004, 1, 0, 1, vol * 0.3, late],
];
/** Air parted by a heavy thing, `late` s in, over `secs`: it swells from `hz`, then dives past. */
const air = (late: number, secs: number, hz: number, vol: number): Voice[] => [
  [3, hz, 1.6, secs * 0.55, 0.01, secs * 0.4, 0, 0.35, 0, 1, vol, late],
  [3, hz * 2.4, -2, secs * 0.6, 0.005, secs * 0.35, 0, 0.25, 0, 1, vol * 0.7, late],
];
/** A blow in the low end, `late` s in. */
const thud = (late: number, hz: number, vol: number, secs = 0.2): Voice[] => [
  [2, hz, -2.6, 0.001, 0.02, secs, 0, 1, 0, 1, vol, late],
  [3, hz * 12, -3, 0.001, 0.01, secs * 0.5, 0, 0.25, 0, 1, vol * 0.8, late],
];
/** Wood or bone that gives, `late` s in: three cracks run together. */
const crack = (late: number, hz: number, vol: number): Voice[] =>
  [0, 0.018, 0.05].flatMap((t, i): Voice[] => [
    [3, hz * (1 - 0.2 * i), -5, 0.001, 0.004, 0.05, 0, 0.8, 0, 1, vol * (1 - 0.2 * i), late + t],
    [0, hz / 14, -3, 0.001, 0.003, 0.04, 0, 0.3, 0, 1, vol * 0.4, late + t],
  ]);

/** The voices of each sound, by its SOUND id; his cries are laid over them. */
export const VOICES: Readonly<Record<number, Voice[]>> = {
  /** Under the roar: the chest, and the sand it stirs. */
  [SOUND.JARL_ROAR]: [
    [1, 46, 0.25, 0.12, 0.9, 0.75, 0.05, 0.12, 0, 1, 0.3],
    [3, 260, 0.3, 0.2, 0.8, 0.8, 0.1, 0.2, 0, 1, 0.35],
  ],
  /** A step of 200 kg on sand: a low blow, the grit pressed out, the trophies at his belt knocking. */
  [SOUND.JARL_STEP]: [
    [2, 78, -2.2, 0.002, 0.03, 0.17, 0, 1, 0, 1, 0.8],
    [3, 1500, -2, 0.008, 0.03, 0.13, 0, 0.2, 0, 1, 0.5, 0.01],
    [0, 640, -0.6, 0.001, 0.003, 0.03, 0, 0.35, 0, 1, 0.14, 0.09],
    [0, 810, -0.6, 0.001, 0.003, 0.03, 0, 0.35, 0, 1, 0.1, 0.13],
  ],
  /** SWEEP.wind, 0.7 s: the axe's head dragged back over the sand, a scrape that climbs, then its edge rings as it leaves the ground. */
  [SOUND.JARL_SWEEP_WIND]: [
    [3, 1700, 0.9, 0.02, 0.44, 0.12, 0.35, 0.3, 0, 1, 0.75],
    [0, 212, 0.5, 0.03, 0.42, 0.1, 0.03, 0.14, 0, 1, 0.3],
    [1, 58, 0.8, 0.1, 0.45, 0.13, 0.04, 0.2, 0, 1, 0.42],
    ...iron(0.5, 830, 0.42, 0.2),
  ],
  /** Its blow falls 0.1 s into the act: a great weight of air, no ring. */
  [SOUND.JARL_SWEEP]: [
    ...air(0, 0.3, 700, 1.4),
    [2, 105, -1.4, 0.07, 0.03, 0.24, 0, 1, 0, 1, 0.75],
    [3, 330, -1, 0.06, 0.05, 0.25, 0, 0.3, 0, 1, 0.7],
  ],
  /** THROW.wind, 0.8 s: swung round over his head, four beats of air, each sooner and higher. */
  [SOUND.JARL_THROW_WIND]: [
    ...[0, 0.27, 0.48, 0.63].flatMap((t, i) =>
      air(t, 0.24 - 0.025 * i, 620 * 1.28 ** i, 1 + 0.1 * i),
    ),
    ...[0.12, 0.38, 0.58, 0.72].map((t, i): Voice => [
      2,
      150 * 1.22 ** i,
      -0.8,
      0.02,
      0.01,
      0.08,
      0,
      1,
      0,
      1,
      0.5,
      t,
    ]),
  ],
  /** Let go: his arm's whip, the haft humming off. */
  [SOUND.JARL_HURL]: [
    [3, 2600, -3, 0.002, 0.02, 0.16, 0, 0.45, 0, 1, 1],
    [2, 190, -1.8, 0.002, 0.03, 0.22, 0, 1, 0, 1, 0.7],
    [1, 330, -1.2, 0.01, 0.04, 0.3, 0.16, 0.14, 0, 1, 0.4, 0.03],
  ],
  /** In flight, a loop of 2 s (2.1 before seam()): a beat of air each half turn, the edge's heavier than the butt's, a thin whine over them. */
  [SOUND.JARL_AXE]: [
    ...Array.from({ length: 11 }, (_, i): Voice[] => {
      const [t, edge] = [i / (2 * TURNS), i % 2 ? 0.55 : 1];
      return [
        [3, 1150 * (0.8 + 0.2 * edge), 1.5, 0.07, 0.01, 0.1, 0, 0.35, 0, 1, edge, t],
        [2, 172, -0.8, 0.06, 0.01, 0.09, 0, 1, 0, 1, 0.42 * edge, t],
      ];
    }).flat(),
    [1, 440, 0, 0.001, 2.098, 0.001, 0.03, 0.05, 0, 1, 0.16],
  ],
  /** A wall or a boulder sends it back: the hardest iron of the fight, the stone chipped. */
  [SOUND.JARL_CLANG]: [
    ...iron(0, 520, 1, 0.75),
    ...iron(0.045, 690, 0.4, 0.4),
    ...thud(0, 130, 0.8),
    [3, 5200, -2, 0.004, 0.02, 0.3, 0, 0.3, 0, 1, 0.35, 0.03],
  ],
  /** Back in his fist: leather on wood, a short dull knock of the head, nothing that rings on. */
  [SOUND.JARL_CATCH]: [
    [3, 1900, -3, 0.001, 0.012, 0.07, 0, 0.5, 0, 1, 1],
    [2, 210, -2.4, 0.001, 0.015, 0.12, 0, 1, 0, 1, 0.9],
    [2, 610, -0.2, 0.001, 0.004, 0.09, 0, 1, 0, 1, 0.25, 0.02],
  ],
  /** LEAP.wind, 0.8 s: a stamp, the ground trembling faster and faster under the growl. */
  [SOUND.JARL_LEAP_WIND]: [
    ...thud(0, 88, 1, 0.24),
    ...[0.26, 0.38, 0.48, 0.56, 0.63, 0.69, 0.74].map((t, i): Voice => [
      2,
      74 + 9 * i,
      -1.6,
      0.002,
      0.008,
      0.07,
      0,
      1,
      0,
      1,
      0.42 + 0.05 * i,
      t,
    ]),
  ],
  /** He comes down: the ground's own blow, longer and lower than anything else of his, then sand falling. */
  [SOUND.JARL_LAND]: [
    [2, 96, -2.4, 0.001, 0.06, 0.55, 0, 1, 0, 1, 1.1],
    [2, 41, -0.4, 0.003, 0.1, 0.7, 0, 1, 0, 1, 0.8],
    [3, 2400, -3.5, 0.001, 0.02, 0.2, 0, 0.45, 0, 1, 1],
    [3, 5200, -1.2, 0.09, 0.1, 0.6, 0, 0.18, 0, 1, 0.5, 0.06],
  ],
  /** GRAB.wind, 0.7 s: his fingers opened, five knuckles cracked dry and close, then a breath drawn in through the teeth. */
  [SOUND.JARL_GRAB_WIND]: [
    ...[0.01, 0.075, 0.13, 0.205, 0.25].flatMap((t, i): Voice[] => [
      [3, 6800 + 700 * i, -5, 0.001, 0.003, 0.028, 0, 0.8, 0, 1, 1, t],
      [0, 960 + 130 * i, -3, 0.001, 0.002, 0.024, 0, 0.45, 0, 1, 0.5, t],
    ]),
    [3, 3000, 1.9, 0.3, 0.03, 0.05, 0, 0.3, 0, 1, 0.95, 0.31],
    [3, 9000, 0.6, 0.33, 0.01, 0.04, 0, 0.5, 0, 1, 0.3, 0.31],
  ],
  /** The hand shuts on armour. */
  [SOUND.JARL_GRIP]: [
    ...thud(0, 150, 1, 0.13),
    ...crack(0.012, 3200, 0.55),
    [0, 240, -1.2, 0.01, 0.05, 0.22, 0.02, 0.18, 0, 1, 0.35, 0.05],
  ],
  /** He opens it: the red's feet find the floor, and air comes back. */
  [SOUND.JARL_FREE]: [
    ...thud(0.02, 120, 0.7, 0.1),
    [3, 2200, 1.2, 0.17, 0.02, 0.1, 0, 0.32, 0, 1, 0.8, 0.1],
    [3, 2600, -1.4, 0.06, 0.03, 0.2, 0, 0.26, 0, 1, 0.55, 0.4],
  ],
  /** He throws him: a body through the air, then on the sand. */
  [SOUND.JARL_FLING]: [
    ...air(0, 0.42, 420, 1.2),
    [2, 170, -0.9, 0.06, 0.05, 0.25, 0, 1, 0, 1, 0.5],
    ...thud(0.62, 92, 0.9, 0.18),
    [3, 1700, -1.5, 0.01, 0.03, 0.2, 0, 0.2, 0, 1, 0.5, 0.63],
  ],
  /** In his RISE: the haft over his thigh, then the mask torn off and thrown down. */
  [SOUND.JARL_BREAK]: [
    [1, 52, 0.7, 0.7, 0.12, 0.12, 0.06, 0.16, 0, 1, 0.4],
    ...crack(SNAP, 5200, 1.1),
    ...thud(SNAP, 135, 0.95),
    ...iron(SNAP + 0.03, 430, 0.5, 0.35),
    ...crack(RIP, 7400, 0.8),
    ...iron(RIP + 0.02, 1240, 0.45, 0.25),
  ],
  /** A cut told, in the 0.6 s before it: an arm goes up and the claws ring open, thin steel sliding up. */
  [SOUND.JARL_CUT_WIND]: [
    ...[2150, 2480, 2930].map((hz, i): Voice => [
      2,
      hz,
      0.55,
      0.2,
      0.04,
      0.13,
      0.01,
      1,
      0,
      1,
      0.3,
      0.12 + 0.03 * i,
    ]),
    [3, 7600, 0.8, 0.26, 0.02, 0.06, 0, 0.55, 0, 1, 0.42, 0.14],
  ],
  /** It falls: three edges, one after the other, short and dry. */
  [SOUND.JARL_CUT]: [
    ...[0, 0.022, 0.044].map((t, i): Voice => [
      3,
      5200 - 900 * i,
      -3.2,
      0.006,
      0.012,
      0.1,
      0,
      0.5,
      0,
      1,
      0.8,
      t,
    ]),
    [2, 240, -2.4, 0.004, 0.02, 0.12, 0, 1, 0, 1, 0.6],
  ],
  /** It landed, and feeds his bar: two swallows, low then higher, the one wet sound of the fight. */
  [SOUND.JARL_FEED]: [
    [2, 175, 2.6, 0.01, 0.05, 0.09, 0, 1, 0, 1, 0.9, 0.05],
    [2, 262, 2.6, 0.01, 0.05, 0.12, 0, 1, 0, 1, 0.9, 0.23],
    [1, 98, 1.2, 0.05, 0.12, 0.25, 0.08, 0.2, 0, 1, 0.45, 0.05],
  ],
  /** Out of breath: three heaves, out hard and in short, each slower and lower: strike. */
  [SOUND.JARL_PANT]: [0, 0.56, 1.18].flatMap((t, i): Voice[] => [
    [3, 1250 - 150 * i, -1.3, 0.04, 0.06, 0.24, 0, 0.3, 0, 1, 1.1 - 0.12 * i, t],
    [1, 92 - 9 * i, -0.9, 0.03, 0.05, 0.2, 0.09, 0.16, 0, 1, 0.5, t],
    [3, 1900 - 150 * i, 1, 0.12, 0.01, 0.05, 0, 0.25, 0, 1, 0.5, t + 0.36],
  ]),
  /** POUNCE.wind, 0.6 s: his claws scratch the ground twice under the snarl. */
  [SOUND.JARL_POUNCE]: [0, 0.17].flatMap((t): Voice[] => [
    [3, 4200, -2.2, 0.008, 0.03, 0.1, 0.4, 0.4, 0, 1, 0.8, t],
    [2, 118, -2.2, 0.002, 0.01, 0.1, 0, 1, 0, 1, 0.5, t],
  ]),
  /** HOWL.wind, 0.8 s: the breath he draws under his moan. */
  [SOUND.JARL_HOWL_WIND]: [[3, 900, 1.5, 0.4, 0.06, 0.3, 0, 0.24, 0, 1, 0.5]],
  /** Under the howl: the air that carries it. */
  [SOUND.JARL_HOWL]: [
    [2, 73, -0.2, 0.02, 0.4, 0.9, 0.02, 1, 0, 1, 0.45],
    [3, 1500, -0.8, 0.03, 0.2, 0.9, 0, 0.14, 0, 1, 0.4],
  ],
};

/** His throat: twice as long as a man's, torn. */
const THROAT: Cry = {
  ...HIS,
  rasp: 0.85,
  shim: 0.5,
  breath: [0.35, 0.6],
  F: [
    [430, 300, 110, 1],
    [860, 690, 130, 0.75],
    [1750, 1500, 200, 0.4],
    [2600, 2300, 300, 0.2],
  ],
};

/** His cries by sound, each over its voices. */
export const HIS_CRIES: Readonly<Record<number, Cry>> = {
  /** Up from the chest, held, then let fall: 1.8 of ROAR's 2 s. */
  [SOUND.JARL_ROAR]: {
    ...THROAT,
    ...{ len: 1.8, hz: [68, 172, 138, 52], up: 0.3, hold: 0.95, vib: [9, 0.05] },
    ...{ breath: [0.18, 0.5], fade: 0.8, vol: 0.95, seed: 201 },
    F: THROAT.F.map(([a, b, w, g]) => [a * 1.45, b, w, g]),
  },
  [SOUND.JARL_LEAP_WIND]: {
    ...THROAT,
    ...{ len: 0.8, hz: [44, 62, 96, 100], up: 0.3, hold: 0.74, vib: [16, 0.05] },
    ...{ fade: 0.12, vol: 0.6, seed: 202 },
  },
  /** Higher, the mask gone: the mouth is open. */
  [SOUND.JARL_POUNCE]: {
    ...THROAT,
    ...{ len: 0.6, hz: [105, 150, 235, 240], up: 0.18, hold: 0.52, vib: [23, 0.08] },
    ...{ fade: 0.1, vol: 0.75, seed: 203 },
    F: THROAT.F.map(([a, b, w, g]) => [a * 1.6, b * 1.9, w, g]),
  },
  /** A clear moan that climbs an octave: what the howl will be. */
  [SOUND.JARL_HOWL_WIND]: {
    ...THROAT,
    ...{ len: 0.8, hz: [98, 110, 205, 210], up: 0.2, hold: 0.74, vib: [5, 0.01] },
    ...{ rasp: 0.15, shim: 0.12, fade: 0.1, vol: 0.55, seed: 204 },
  },
  /** A wolf's, from a giant: thrown up, held wavering, falling away over HOWL.ticks and after. */
  [SOUND.JARL_HOWL]: {
    ...THROAT,
    ...{ len: 1.5, hz: [205, 392, 370, 215], up: 0.16, hold: 0.8, vib: [5.5, 0.03] },
    ...{ rasp: 0.35, shim: 0.25, breath: [0.2, 0.4], fade: 0.7, vol: 0.9, seed: 205 },
    F: [
      [520, 380, 120, 1],
      [980, 800, 140, 0.6],
      [2300, 2100, 220, 0.25],
      [3200, 3000, 300, 0.12],
    ],
  },
};

/** Metres the axe goes at most before it turns back by itself. */
export const REACH = THROW.range - SHORT;
