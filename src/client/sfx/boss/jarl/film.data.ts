// The Jarl's cinematic heard (docs/JARL.md "Heard"; the user, 2027-01-01): what is only heard in it, and each sound's moment,
// by the beats his acting and its camera go by (boss/intro/beats.ts). Airy, with silences: a fire, a breath in a mask, steel. No
// word. Its sting is music (songs.ts HUNT_IN).
import { BEATS as B } from '../../../boss/intro/beats';
import type { Current } from '../../halberd/current';
import type { Blow } from '../../katana/forge';
import { SOUND } from '../../sounds';
import { HIS } from '../../voices';
import type { Cry } from '../../voices';

/** His breath in the steel mask: air in a narrow place, in through it, out past it. */
const INHALE: Blow = {
  stray: 0.02,
  air: [
    [620, 1150, 1500, 1.5, 0, 0.46, 0.14, 1.5, 0.25],
    [2100, 3300, 3900, 1.6, 0.05, 0.43, 0.12, 0.42, 0.2],
  ],
  steel: [],
};
const EXHALE: Blow = {
  stray: 0.02,
  air: [
    [760, 640, 360, 1.5, 0, 0.2, 1.1, 1.7, 0.3],
    [300, 260, 170, 1.2, 0.02, 0.24, 0.95, 1, 0.2],
    [2600, 2300, 1500, 1.4, 0, 0.16, 0.7, 0.3, 0.15],
  ],
  steel: [],
};
/** A plate that catches another `late` s in: a dry tick, pitched `k`. */
const tick = (late: number, k: number, vol: number): Blow => ({
  air: [[3900 * k, 3300 * k, 2100 * k, 1.2, late, 0.0008, 0.03, 1.9 * vol]],
  steel: [
    [610 * k, -0.3, late, 0.001, 0.06, 0.22 * vol, 9],
    [1490 * k, 0, late, 0.001, 0.05, 0.16 * vol, 14],
    [2870 * k, 0, late + 0.002, 0.001, 0.035, 0.1 * vol, 19],
  ],
});
/** Plates that slide over each other for `secs`, then the ticks `all` of their edges. */
const slid = (secs: number, all: readonly Blow[]): Blow => ({
  stray: 0.04,
  air: [[1500, 2600, 1900, 1.8, 0, 0.4 * secs, 0.6 * secs, 0.55, 1], ...all.flatMap(b => b.air)],
  steel: all.flatMap(b => b.steel),
});

/** Those made of air and steel alone (katana/forge.ts). */
export const BLOWS: Readonly<Record<number, Blow>> = {
  [SOUND.JARL_INHALE]: INHALE,
  [SOUND.JARL_EXHALE]: EXHALE,
  [SOUND.JARL_PLATES_A]: slid(0.36, [
    tick(0.05, 1.1, 0.5),
    tick(0.17, 0.9, 0.8),
    tick(0.29, 1.25, 0.45),
  ]),
  [SOUND.JARL_PLATES_B]: slid(0.5, [
    tick(0.11, 0.8, 0.9),
    tick(0.15, 1.2, 0.4),
    tick(0.4, 0.95, 0.6),
  ]),
};

/** Seconds from the axe off his shoulder to his left hand shut on its haft. */
const SHUT = B.hefts[1] - B.hefts[0];
/**
 * The axe comes to hand: its current stirs as it is swung down, catches as the second hand shuts, and dies down at once. A swell,
 * never a hum that stays.
 */
export const HEFT: Current = {
  buzz: [
    {
      hz: [
        [0, 41],
        [SHUT, 92],
        [SHUT + 0.6, 50],
      ],
      band: [
        [0, 260],
        [SHUT, 1250],
        [SHUT + 0.6, 300],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.5 * SHUT, 0.3],
        [SHUT, 1],
        [SHUT + 0.12, 0.45],
        [SHUT + 0.6, 0],
      ],
      rough: 0.26,
      body: 0.5,
    },
  ],
  sparks: [
    {
      rate: [
        [0, 14],
        [SHUT, 420],
        [SHUT + 0.5, 12],
      ],
      band: [
        [0, 2600],
        [SHUT, 4200],
      ],
      q: 1.8,
      vol: [
        [0, 0.15],
        [SHUT, 0.6],
        [SHUT + 0.5, 0],
      ],
    },
  ],
  blow: {
    air: [[300, 720, 320, 1, 0.1, 0.5, 0.4, 1.5, 0.6], ...tick(SHUT, 0.72, 1).air],
    steel: [[104, -2, SHUT, 0.002, 0.14, 0.7], ...tick(SHUT, 0.72, 1).steel],
  },
  drive: 1.2,
  glue: 0.2,
};

/** His order: one bark out of the chest, thrown up, shut off; the mask's steel round it. */
const BARK: Cry = {
  ...HIS,
  ...{ len: 0.62, hz: [92, 176, 158, 74], up: 0.07, hold: 0.27, vib: [13, 0.02] },
  ...{ shim: 0.35, rasp: 0.55, breath: [0.3, 0.8], fade: 0.3, vol: 0.9, seed: 211 },
  F: [
    [640, 430, 120, 1],
    [1080, 820, 150, 0.7],
    [2150, 1900, 230, 0.35],
    [3100, 2800, 320, 0.15],
  ],
};
/** A guard's answer: shorter, tighter, a smaller chest. */
const ANSWER: Cry = {
  ...BARK,
  ...{ len: 0.34, hz: [128, 205, 190, 118], up: 0.04, hold: 0.13 },
  ...{ rasp: 0.7, fade: 0.2, vol: 0.8, seed: 212 },
  F: BARK.F.map(([a, b, w, g]) => [a * 1.12, b * 1.15, w * 1.1, g]),
};
export const FILM_CRIES: Readonly<Record<number, Cry>> = {
  [SOUND.JARL_BARK]: BARK,
  [SOUND.JARL_ANSWER]: ANSWER,
};

/** A sound at its moment (s), dB over its level, its speed; by a guard of his, the nth, when not by him. */
export type Cue = readonly [at: number, id: number, db: number, rate: number, guard?: number];

const { JARL_EXHALE, JARL_INHALE, JARL_PLATES_A, JARL_PLATES_B, JARL_STEP } = SOUND;
/** His order from the moment his arm is thrown out: his bark and his plates; then his men, one after another, as their heads turn. */
export const ORDERED: readonly Cue[] = [
  [0, SOUND.JARL_BARK, 0, 1],
  [0, JARL_PLATES_B, 0, 1.1],
  [0.52, SOUND.JARL_ANSWER, 0, 1, 0],
  [0.6, SOUND.JARL_ANSWER, -2, 0.9, 2],
  [0.66, SOUND.JARL_ANSWER, -1, 1.1, 1],
  [0.78, SOUND.JARL_ANSWER, -3, 0.96, 3],
];
/** How loud a tread is over a step of the fight's: the one thing heard then. */
const TREAD = 11;
/** All of it, in time. The breath he draws stops dead as he hears them. */
export const CUES: readonly Cue[] = (
  [
    [0.1, JARL_EXHALE, -3, 0.96],
    [B.hears - 0.6, JARL_INHALE, -2, 1],
    [B.glances[0], JARL_PLATES_A, -2, 0.94],
    [B.turns[0], JARL_PLATES_B, 0, 0.92],
    [B.turns[0] + 0.1, JARL_EXHALE, -1, 1],
    ...B.treads.map((at, i): Cue => [at, JARL_STEP, TREAD + (i % 2), i % 2 ? 0.92 : 1.03]),
    [B.hefts[0], SOUND.JARL_HEFT, 0, 1],
    [B.looks[0] - 0.05, JARL_EXHALE, 0, 0.93],
    [B.winds - 0.05, JARL_PLATES_A, 0, 1.05],
    // Drawn for the order.
    [B.throws - 0.66, JARL_INHALE, 1, 0.94],
    ...ORDERED.map(([at, ...cue]): Cue => [B.throws + at, ...cue]),
  ] as Cue[]
).sort((a, b) => a[0] - b[0]);

/** A cue this late (s) is not played: the page was away. */
export const LATE = 0.25;
/** The fire: slowed to a great one's size; its level `near` m off or nearer, falling past it; seconds it takes to go once the cinematic has ended by itself. */
export const FIRE = { rate: 0.42, near: 9, up: 2.2, goes: 2.5 };
/** Metres round him his guards stand within. */
export const ROUND = 9;
