// The Dreadnought's fight heard (docs/DREADNOUGHT.md "Heard", 2026-12-25): each sound's voices (synth.ts
// Voice) and how they are played (fight.ts). A machine: servos, pressure, iron, a few tones, never a
// word. Every tell is its own kind of sound, known with the eyes shut: a whirr that climbs (the gun), doors
// that clack then three pips (the missiles), a breath of pressure (the foot), a ship's horn (the charge), a
// ratchet (the fist), a pure whine that climbs two octaves (the laser), a bright alarm over steam (strike).
import { BEAM, GUN, WAKE } from '../../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../../shared/constants/core';
import { BLOWS, LAUNCH, TEARS } from '../../../dread/data/pace';
import { SOUND } from '../../sounds';
import type { Voice } from '../../synth';

/** Metres over its feet its sounds come from: its hull. */
export const HULL = 2.4;
/** Seconds before a missile strikes its whistle starts, at its mark. */
export const FALLS = 0.6;
/** Seconds between two hits heard on it: four men's guns are not a hail of them. */
export const APART = 0.07;
/** A hit by its PLATE: how loud over its level, how fast; the side's plates are thinner, so a little higher. */
export const HITS = [
  [SOUND.DREAD_DULL, 0.9],
  [SOUND.DREAD_DULL, 1.2],
  [SOUND.DREAD_BRIGHT, 1],
] as const;
/** The hits of the others, dB under the own player's. */
export const OTHERS = -7;
/**
 * The laser's hum: its speed (and so its pitch) with the beam just gone by, and about to come. It climbs as the
 * beam comes round and drops as it passes: down again, he may stand.
 */
export const TURNS = [0.75, 1.5] as const;
/** The hum's volume `d` metres off: at its level within 8 m, for it fills the yard. */
export const humAt = (d: number): number => Math.min(1, 8 / Math.max(d, 1e-3));

/** Iron struck, `late` s in, at `hz`: a click and two partials that do not agree, ringing `ring` s. */
const iron = (late: number, hz: number, vol: number, ring = 0.3): Voice[] => [
  [3, hz * 8, -4, 0.001, 0.004, 0.05, 0, 0.5, 0, 1, vol, late],
  [2, hz, -0.05, 0.001, 0.006, ring, 0.003, 1, 0, 1, vol * 0.5, late],
  [2, hz * 2.41, -0.03, 0.001, 0.004, ring * 0.6, 0.004, 1, 0, 1, vol * 0.3, late],
];
/** Tons put down, `late` s in. */
const thud = (late: number, hz: number, vol: number, secs = 0.25): Voice[] => [
  [2, hz, -2.2, 0.001, 0.03, secs, 0, 1, 0, 1, vol, late],
  [3, hz * 14, -3, 0.001, 0.01, secs * 0.6, 0, 0.25, 0, 1, vol * 0.8, late],
];
/** A blast, `late` s in: its crack, its body, its low end. */
const blast = (late: number, vol: number, secs = 0.6): Voice[] => [
  [3, 5200, -5, 0.001, 0.02, secs * 0.3, 0, 0.6, 0, 1, vol, late],
  [3, 900, -2.2, 0.002, 0.06, secs, 0, 0.3, 0, 1, vol, late],
  [2, 74, -1.6, 0.002, 0.06, secs * 0.8, 0, 1, 0, 1, vol * 0.9, late],
];
/** A servo that turns, `late` s in for `secs`, from `hz` sliding `slide` octaves a second. */
const servo = (late: number, secs: number, hz: number, slide: number, vol: number): Voice[] => [
  [0, hz, slide, 0.03, secs - 0.07, 0.04, 0.02, 0.16, 0, 1, vol, late],
  [1, hz * 2.02, slide, 0.03, secs - 0.07, 0.04, 0.03, 0.12, 0, 1, vol * 0.5, late],
];
/** Pressure let go: a hiss of `secs`, `late` s in. */
const steam = (late: number, secs: number, hz: number, vol: number): Voice[] => [
  [3, hz, -0.4, 0.02, secs * 0.35, secs * 0.65, 0, 0.6, 0, 1, vol, late],
];
/** Its only voice: a square tone, `late` s in. */
const pip = (late: number, hz: number, secs: number, vol: number): Voice => [
  ...([0, hz, 0, 0.004, secs, 0.03, 0, 0.55, 0, 1, vol] as const),
  late,
];

const secs = (ticks: number): number => ticks / TICK_HZ;
/** A burst's shots a second, and how long it lasts. */
const [CYCLE, BURST] = [11, secs(GUN.ticks)];
/** The laser's loop, seconds; its voices last a little longer either side (render.ts). */
export const LOOP = 1;

/** The voices of each sound, by its SOUND id. */
export const VOICES: Readonly<Record<number, Voice[]>> = {
  /** WAKE, 2 s: the reactor climbs, three servos find their place, pressure, a lock; two tones: it sees. */
  [SOUND.DREAD_WAKE]: [
    [1, 34, 0.6, 0.5, 0.8, 0.5, 0.02, 0.14, 0, 1, 0.75],
    ...servo(0.25, 0.35, 140, 1.2, 0.4),
    ...servo(0.62, 0.28, 210, -0.9, 0.36),
    ...servo(0.95, 0.4, 170, 1, 0.4),
    ...steam(0.5, 0.5, 5200, 0.35),
    ...thud(1.32, 82, 0.9, 0.2),
    ...iron(1.32, 340, 0.5, 0.3),
    pip(secs(WAKE) - 0.5, 392, 0.1, 0.3),
    pip(secs(WAKE) - 0.33, 294, 0.2, 0.3),
  ],
  /** ORDER: its fist hauled up, then two short blasts of a horn as its finger points, the second the longer (dread/acts/command.ts); the charge's is one long note. */
  [SOUND.DREAD_ORDER]: [
    ...servo(0.05, 0.3, 120, 1.4, 0.3),
    ...iron(0.38, 300, 0.35, 0.1),
    ...[
      [0.42, 0.07],
      [0.58, 0.24],
    ].flatMap(([t, long]): Voice[] => [
      [1, 147, 0, 0.02, long, 0.06, 0.004, 0.3, 0, 1, 0.55, t],
      [0, 220.5, 0, 0.025, long, 0.06, 0.004, 0.22, 0, 1, 0.34, t],
      [3, 900, 0, 0.02, long, 0.08, 0, 0.15, 0, 1, 0.22, t],
    ]),
  ],
  /** A foot: tens of tons, its plates knocking, the knee's servo after it. */
  [SOUND.DREAD_STEP]: [
    ...thud(0, 62, 1, 0.24),
    ...iron(0.012, 260, 0.4, 0.14),
    ...servo(0.13, 0.15, 190, 1.5, 0.1),
  ],
  /** CORE's bad leg: dragged over the slabs, then dropped, a joint that knocks twice. */
  [SOUND.DREAD_LIMP]: [
    [3, 1500, 0.6, 0.02, 0.09, 0.05, 0.3, 0.28, 0, 1, 0.55],
    ...thud(0.13, 74, 0.8, 0.16),
    ...iron(0.13, 410, 0.35, 0.1),
    ...iron(0.21, 520, 0.22, 0.08),
  ],
  /** SPIN, 1 s: the barrels run up, a whirr that climbs without a break, their catches closer and closer. */
  [SOUND.DREAD_SPIN]: [
    [1, 70, 2.2, 0.08, 0.82, 0.1, 0.01, 0.22, 0, 1, 0.55],
    [0, 141, 2.2, 0.1, 0.8, 0.1, 0.01, 0.2, 0, 1, 0.4],
    [3, 900, 2.4, 0.3, 0.6, 0.1, 0, 0.3, 0, 1, 0.45],
    ...[0, 0.2, 0.36, 0.49, 0.6, 0.69, 0.77, 0.84, 0.9, 0.95].map((t, i): Voice => [
      3,
      3000 + 200 * i,
      -4,
      0.001,
      0.003,
      0.02,
      0,
      0.5,
      0,
      1,
      0.6,
      t,
    ]),
  ],
  /** SPRAY, 3 s, the one sound of its whole burst: a growl of blows on the motor's note, which runs down after it. */
  [SOUND.DREAD_SPRAY]: [
    ...Array.from({ length: Math.round(CYCLE * BURST) }, (_, i): Voice[] => {
      // Uneven, as a machine that shakes: a fifth of a blow either way.
      const t = (i + 0.2 * Math.sin(i * 2.4)) / CYCLE + 0.02;
      const v = 0.9 + 0.1 * Math.sin(i * 1.7);
      return [
        [3, 2600, -5, 0.001, 0.008, 0.06, 0, 0.45, 0, 1, v, t],
        [2, 128, -3, 0.001, 0.012, 0.07, 0, 1, 0, 1, 0.8 * v, t],
      ];
    }).flat(),
    [1, 322, 0, 0.02, BURST, 0.05, 0.01, 0.12, 0, 1, 0.22],
    [1, 322, -2.4, 0.02, 0.05, 0.5, 0.01, 0.12, 0, 1, 0.3, BURST],
  ],
  /** MISSILES: both racks' doors, one after the other, then three quick pips: it has its marks. */
  [SOUND.DREAD_RACKS]: [
    ...[0, 0.09].flatMap((t, i): Voice[] => [
      ...iron(t, 610 + 130 * i, 0.9, 0.1),
      ...thud(t, 150, 0.6, 0.07),
    ]),
    ...[0.14, 0.2, 0.26].map(t => pip(t, 1568, 0.025, 0.5)),
  ],
  /** The six leave their tubes, one each LAUNCH.gap: a cough, then a hiss that climbs away. */
  [SOUND.DREAD_LAUNCH]: Array.from({ length: LAUNCH.n }, (_, k): Voice[] => {
    const t = k * LAUNCH.gap;
    return [
      [3, 1300 + 90 * k, 2.6, 0.012, 0.05, 0.3, 0, 0.4, 0, 1, 0.75, t],
      [2, 170, -3, 0.002, 0.02, 0.1, 0, 1, 0, 1, 0.7, t],
    ];
  }).flat(),
  /** One comes down on its mark: a thin whistle that falls. */
  [SOUND.DREAD_WHISTLE]: [
    [2, 2500, -2, 0.2, FALLS - 0.24, 0.04, 0.01, 1, 0, 1, 0.55],
    [3, 5200, -2, 0.3, FALLS - 0.34, 0.04, 0, 0.3, 0, 1, 0.35],
  ],
  [SOUND.DREAD_BLAST]: blast(0, 1, 0.5),
  /** STOMP_WIND, 0.8 s: pressure drawn in, louder and higher to the end, no tone in it; the leg groans once. */
  [SOUND.DREAD_STOMP_WIND]: [
    [3, 1500, 2, 0.62, 0.1, 0.06, 0, 0.35, 0, 1, 1],
    [3, 4000, 1.4, 0.66, 0.06, 0.06, 0, 0.6, 0, 1, 0.45],
    [1, 62, 0.5, 0.15, 0.4, 0.2, 0.1, 0.2, 0, 1, 0.4],
  ],
  [SOUND.DREAD_STOMP]: [
    ...thud(0, 88, 1.2, 0.45),
    ...iron(0.004, 190, 0.6, 0.35),
    [3, 4200, -1.6, 0.03, 0.05, 0.4, 0, 0.2, 0, 1, 0.4, 0.04],
  ],
  /** VENT: every valve blows, then steam to the end; over it, twice, three bright tones that climb: strike now. */
  [SOUND.DREAD_VENT]: [
    ...steam(0, 1.1, 7500, 0.75),
    [3, 3000, -0.15, 0.15, 1.7, 1.2, 0.05, 0.4, 0, 1, 0.26],
    ...thud(0, 120, 0.7, 0.15),
    ...[0.2, 0.75].flatMap(t =>
      [784, 1047, 1319].map((hz, i) => pip(t + 0.12 * i, hz, 0.09, 0.62)),
    ),
  ],
  /** Its legs give, and it lands on its fist 0.3 s later. */
  [SOUND.DREAD_KNEE]: [
    ...servo(0, 0.28, 330, -3.4, 0.4),
    ...thud(0.3, 80, 1.1, 0.4),
    ...iron(0.3, 235, 0.7, 0.45),
    ...iron(0.38, 390, 0.35, 0.2),
    ...steam(0.5, 0.5, 4200, 0.3),
  ],
  /** Its front plates, one after the other: metal that tears, then rings as it goes. */
  [SOUND.DREAD_TEAR]: TEARS.flatMap((t, i): Voice[] => [
    [1, 210 - 30 * i, 1.8, 0.01, 0.1, 0.06, 0.3, 0.4, 0, 1, 0.55, t],
    [3, 3400 - 500 * i, -1.5, 0.004, 0.09, 0.09, 0.4, 0.55, 0, 1, 0.75, t],
    ...iron(t + 0.1, 480 - 90 * i, 0.55, 0.5),
  ]),
  /** RISE, 2 s: its engine runs away, two heaves, and the reactor's tone climbs bare till the shock, 1.5 s in. */
  [SOUND.DREAD_RISE]: [
    [1, 40, 1.3, 0.3, 1.1, 0.4, 0.05, 0.2, 0, 1, 0.7],
    [2, 196, 1, 0.9, 0.5, 0.3, 0.015, 1, 0, 1, 0.4],
    ...servo(0.2, 0.45, 110, 1.4, 0.42),
    ...servo(0.8, 0.55, 130, 1.8, 0.45),
    ...iron(0.7, 300, 0.4, 0.2),
  ],
  /** RAM_WIND, 0.9 s: a ship's horn, two low notes held together, the loudest and longest note it has. */
  [SOUND.DREAD_HORN]: [
    [1, 98, 0, 0.05, 0.72, 0.13, 0.004, 0.3, 0, 1, 0.6],
    [1, 98.9, 0, 0.05, 0.72, 0.13, 0, 0.3, 0, 1, 0.5],
    [0, 147, 0, 0.07, 0.7, 0.13, 0.004, 0.25, 0, 1, 0.45],
    [3, 700, 0, 0.05, 0.7, 0.13, 0, 0.12, 0, 1, 0.2],
  ],
  /** RAM, cut as it ends: the engine flat out, the air before it. */
  [SOUND.DREAD_RAM]: [
    [1, 58, 0.35, 0.08, 2.1, 0.25, 0.09, 0.22, 0, 1, 0.75],
    [3, 480, 0.5, 0.2, 1.9, 0.3, 0.1, 0.3, 0, 1, 0.75],
  ],
  /** A wall stops it: its hull on concrete, everything loose in it, then its fall (its knee comes 0.6 s later). */
  [SOUND.DREAD_CRASH]: [
    ...blast(0, 0.8, 0.45),
    ...iron(0, 170, 1, 0.7),
    ...iron(0.05, 310, 0.6, 0.5),
    ...iron(0.13, 540, 0.35, 0.3),
    ...thud(0.62, 80, 1, 0.35),
    ...iron(0.62, 235, 0.5, 0.4),
  ],
  /** SLAM_WIND, 0.8 s: its fist goes up a ratchet, six teeth, each higher, none closer. */
  [SOUND.DREAD_RATCHET]: [
    ...Array.from({ length: 6 }, (_, i): Voice[] => [
      ...iron(0.12 * i, 300 * 1.19 ** i, 0.85, 0.07),
      [0, 75 * 1.19 ** i, 0, 0.004, 0.05, 0.03, 0, 0.2, 0, 1, 0.5, 0.12 * i],
    ]).flat(),
    ...servo(0.68, 0.12, 420, 1, 0.3),
  ],
  /** The fist, then its ring running out over the slabs, 1.9 s to its end: a roll that goes away. */
  [SOUND.DREAD_SLAM]: [
    ...thud(0, 70, 1.3, 0.5),
    ...iron(0.004, 150, 0.6, 0.4),
    [3, 520, -0.5, 0.12, 0.4, 1.2, 0.25, 0.2, 0, 1, 0.8, 0.04],
    [2, 48, -0.2, 0.1, 0.3, 0.9, 0.05, 1, 0, 1, 0.5, 0.04],
  ],
  /** BEAM_WIND, 1.2 s: one clean tone up two octaves, a beat in it that quickens, nothing else like it. */
  [SOUND.DREAD_CHARGE]: [
    [2, 262, 1.7, 0.25, secs(BEAM.wind) - 0.31, 0.06, 0, 1, 0, 1, 0.6],
    [2, 265, 1.76, 0.25, secs(BEAM.wind) - 0.31, 0.06, 0, 1, 0, 1, 0.5],
    [0, 131, 1.7, 0.5, secs(BEAM.wind) - 0.56, 0.06, 0, 0.12, 0, 1, 0.3],
  ],
  /** The beam, a loop: whole cycles of each tone in LOOP, over a crackle. */
  [SOUND.DREAD_HUM]: [
    [1, 110, 0, 0.001, LOOP + 0.098, 0.001, 0, 0.2, 0, 1, 0.6],
    [0, 220, 0, 0.001, LOOP + 0.098, 0.001, 0, 0.25, 0, 1, 0.25],
    [2, 444, 0, 0.001, LOOP + 0.098, 0.001, 0, 1, 0, 1, 0.25],
    [3, 6000, 0, 0.001, LOOP + 0.098, 0.001, 0, 0.3, 0, 1, 0.22],
  ],
  /** A hit its armour takes: a dead knock, low, nothing after it. Go round. */
  [SOUND.DREAD_DULL]: [
    [2, 210, -1.5, 0.001, 0.006, 0.07, 0, 1, 0, 1, 0.9],
    [3, 1100, -3, 0.001, 0.004, 0.035, 0, 0.3, 0, 1, 0.8],
  ],
  /** A hit on the reactor: glass and sparks, two high partials that ring. This is the place. */
  [SOUND.DREAD_BRIGHT]: [
    [2, 1976, 0, 0.001, 0.012, 0.2, 0, 1, 0, 1, 0.55],
    [2, 2960, 0, 0.001, 0.01, 0.15, 0, 1, 0, 1, 0.4],
    [3, 9000, -1, 0.001, 0.01, 0.08, 0, 0.8, 0, 1, 0.5],
  ],
  /** Dead: its fist gives, the reactor blows, two more blasts in it, and its turbine runs down to nothing. */
  [SOUND.DREAD_DEATH]: [
    ...servo(0, 0.45, 260, -1.6, 0.4),
    ...blast(BLOWS, 1.2, 0.9),
    ...blast(BLOWS + 0.42, 0.6, 0.4),
    ...thud(BLOWS + 0.46, 66, 1, 0.4),
    ...iron(BLOWS + 0.46, 210, 0.6, 0.6),
    ...blast(BLOWS + 0.95, 0.45, 0.35),
    [1, 420, -1.5, 0.1, 0.5, 1.7, 0.02, 0.2, 0, 1, 0.5, BLOWS + 0.2],
    [2, 392, -1.5, 0.1, 0.5, 1.7, 0.02, 1, 0, 1, 0.25, BLOWS + 0.2],
  ],
};
