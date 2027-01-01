// Kazehime's fight heard (docs/KAZEHIME.md "Heard", 2026-12-26): each sound's voices (synth.ts Voice), her own
// voice over some (voices.ts Cry: a breath or a sung tone, never a word), and how they are played (fight.ts).
// Air, small bells, wood and skin. Every tell is its own kind of sound, known with the eyes shut: a low drum
// and a wide sweep that sinks (a flat blade: jump), a clack of wood and a thin ring that climbs (an upright one:
// step aside), a fan that opens (feathers), a gong that spins up (the wheel), leaves that rise on the side the gust
// comes from, a hawk's cry (her dive).
import { CRESCENTS, DIVE, DRAFT, GUST, SUMMON, WHEEL } from '../../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../../shared/constants/core';
import { SOUND } from '../../sounds';
import type { Voice } from '../../synth';
import type { Cry } from '../../voices';

/** Metres over her feet her sounds come from: her breast. */
export const BREAST = 1.9;
/** Metres from the ear a gust is heard rising, on the side it comes from; it is the same everywhere. */
export const UPWIND = 6;
/** Seconds between two hits heard on her. */
export const APART = 0.09;
/** Between two notes of a shrine that is struck: a rifle's shots would hammer them ten a second (a bot match, 2026-12-26). */
export const TOLLS = 0.2;
/** What is dB under what the own player does: a hit from the floor, whoever's (no snapshot says whose); another's from the air. */
export const [GROUNDED, OTHERS] = [-4, -5];
/** Within that many metres of her a red up in the air may have struck her with a blade. */
export const REACH = 3.5;
/**
 * The shrines' notes, a speed (so a pitch) by how many are broken already: her scale's first, fourth and fifth.
 * A blow on one sounds the note its end will have, so that the ear counts what is left.
 */
export const NOTES = [1, 4 / 3, 3 / 2] as const;
/** The two updrafts' notes, a fourth apart: heard together, they agree. */
export const PAIR = [1, 4 / 3] as const;
/**
 * The storm's volume by metres past the edge of the eye (under 0: inside it): a breath in the middle, that
 * neither tires nor hides a tell; a warning at the edge; a roar outside.
 */
export const STORM = [
  [-6, 0.07],
  [-2, 0.12],
  [0, 0.34],
  [0.6, 0.8],
  [5, 1],
] as const;
/** Its speed, inside and outside: it howls higher. */
export const HOWLS = [0.85, 1.2] as const;
/** What a loop's volume is `d` metres past the edge. */
export const stormAt = (d: number): number => {
  const k = STORM.findIndex(([m]) => d < m);
  if (k <= 0) {
    return STORM[k ? STORM.length - 1 : 0][1];
  }
  const [[a, va], [b, vb]] = [STORM[k - 1], STORM[k]];
  return va + ((vb - va) * (d - a)) / (b - a);
};

const secs = (ticks: number): number => ticks / TICK_HZ;
/** From a blade's tell to its throw. */
const THROW = secs(CRESCENTS.wind);

/** A small bronze bell, `late` s in, its partials the bowl's of a temple (1, 2.71, 5.2), ringing `ring` s. */
const bell = (late: number, hz: number, vol: number, ring = 0.8): Voice[] => [
  [2, hz, 0, 0.002, 0.01, ring, 0.002, 1, 0, 1, vol, late],
  [2, hz * 2.71, 0, 0.001, 0.006, ring * 0.55, 0.002, 1, 0, 1, vol * 0.4, late],
  [2, hz * 5.2, 0, 0.001, 0.004, ring * 0.25, 0, 1, 0, 1, vol * 0.22, late],
];
/** Air, `late` s in: up in `a`, held `s`, gone in `d`; `hz` its colour, sliding. */
const air = (
  late: number,
  [a, s, d]: readonly [number, number, number],
  hz: number,
  slide: number,
  vol: number,
  lp = 0.4,
): Voice => [3, hz, slide, a, s, d, 0, lp, 0, 1, vol, late];
/** A great drum struck low. */
const drum = (late: number, hz: number, vol: number, ring = 0.4): Voice[] => [
  [2, hz, -1.4, 0.002, 0.03, ring, 0, 1, 0, 1, vol, late],
  [3, 700, -3, 0.001, 0.008, 0.06, 0, 0.3, 0, 1, vol * 0.5, late],
];
/** Two blocks of hard wood clapped, as before a play. */
const clack = (late: number, hz: number, vol: number): Voice[] => [
  [2, hz, -0.4, 0.001, 0.004, 0.06, 0, 1, 0, 1, vol, late],
  [2, hz * 1.53, -0.4, 0.001, 0.003, 0.04, 0, 1, 0, 1, vol * 0.6, late],
  [3, 7000, -3, 0.001, 0.003, 0.02, 0, 0.6, 0, 1, vol * 0.5, late],
];
/** A flute of bamboo: a tone with its breath, bent up into its note. */
const flute = (late: number, hz: number, long: number, vol: number): Voice[] => [
  [2, hz, 0, 0.04, long, 0.14, 0.006, 1, 0, 1, vol, late],
  [2, hz * 2, 0, 0.06, long * 0.7, 0.12, 0.006, 1, 0, 1, vol * 0.22, late],
  [3, hz * 5, 0, 0.02, long * 0.5, 0.12, 0, 0.3, 0, 1, vol * 0.24, late],
];
/** Porcelain that cracks. */
const crack = (late: number, vol: number): Voice[] => [
  [3, 8200, -2, 0.001, 0.006, 0.05, 0, 0.9, 0, 1, vol, late],
  [2, 2640, -0.1, 0.001, 0.004, 0.1, 0, 1, 0, 1, vol * 0.5, late],
  [2, 3910, -0.1, 0.001, 0.003, 0.07, 0, 1, 0, 1, vol * 0.35, late],
];
/** A rising wave of three tones over and over: strike now. */
const climbs = (at: readonly number[], vol: number): Voice[] =>
  at.flatMap(t => [988, 1319, 1480].flatMap((hz, i) => bell(t + 0.11 * i, hz, vol, 0.3)));

/** The storm's loop, seconds, before its ends are joined (voices.ts seam()). */
export const LOOP = 2.4;

/** The voices of each sound, by its SOUND id. */
export const VOICES: Readonly<Record<number, Voice[]>> = {
  /** ORDER: her fan gathers a breath, and lets it go at them as it sweeps (kaze/acts/command.ts); one far charm after it. */
  [SOUND.KAZE_ORDER]: [
    air(0.02, [0.34, 0.02, 0.1], 900, 1.3, 0.35, 0.3),
    air(0.38, [0.13, 0.05, 0.55], 1900, -1.5, 1, 0.3),
    air(0.42, [0.14, 0.04, 0.4], 5200, -1.2, 0.3, 0.4),
    ...bell(0.62, 1480, 0.1, 0.5),
  ],
  /** SUMMON, 2.5 s: a bowl struck, the wind drawn in, three charms that ring, then she opens on a second bowl. */
  [SOUND.KAZE_SUMMON]: [
    ...bell(0, 247, 0.6, 1.6),
    air(0.1, [1.5, 0.15, 0.7], 900, 0.9, 0.55, 0.3),
    ...[0.6, 0.85, 1.05].flatMap((t, i) => bell(t, [1319, 988, 1480][i], 0.14, 0.4)),
    ...bell(1.75, 370, 0.5, 0.7),
    ...drum(1.75, 62, 0.8, 0.6),
  ],
  /** A flat blade told, then thrown: a drum, and all of it sinks, wide and low. Jump. */
  [SOUND.KAZE_FLAT]: [
    ...drum(0, 98, 0.95, 0.35),
    [0, 330, -1.5, 0.05, THROW - 0.15, 0.1, 0, 0.09, 0, 1, 0.8],
    air(0.02, [0.12, THROW - 0.22, 0.12], 900, -1.3, 0.7, 0.2),
    air(THROW - 0.04, [0.04, 0.06, 0.35], 1100, -2, 1, 0.3),
    ...drum(THROW - 0.02, 74, 0.5, 0.25),
  ],
  /** An upright one: two blocks of wood, and a thin edge of steel that climbs. Step aside. */
  [SOUND.KAZE_EDGE]: [
    ...clack(0, 1250, 0.85),
    ...clack(0.12, 1400, 0.6),
    [2, 1100, 1.5, 0.1, THROW - 0.2, 0.1, 0.004, 1, 0, 1, 0.42],
    [2, 1656, 1.5, 0.14, THROW - 0.24, 0.1, 0.004, 1, 0, 1, 0.3],
    air(THROW - 0.04, [0.02, 0.05, 0.28], 9000, -0.8, 0.85, 0.85),
    [2, 3300, -0.3, 0.002, 0.03, 0.3, 0.002, 1, 0, 1, 0.3, THROW - 0.02],
  ],
  /** FEATHERS: a fan's ribs open one after the other, quicker and higher; then five thin breaths leave at once. */
  [SOUND.KAZE_FEATHERS]: [
    ...[0, 0.11, 0.21, 0.3, 0.38, 0.45, 0.51, 0.56, 0.6].flatMap((t, i): Voice[] => [
      [2, 620 * 1.09 ** i, 0, 0.001, 0.006, 0.05, 0, 1, 0, 1, 0.75, t],
      [3, 3600, -3, 0.001, 0.006, 0.035, 0, 0.5, 0, 1, 0.7, t],
    ]),
    ...Array.from({ length: 5 }, (_, i): Voice[] => [
      [2, 1900 + 170 * i, -1.1, 0.02, 0.05, 0.26, 0.02, 1, 0, 1, 0.2, THROW + 0.018 * i],
      air(THROW + 0.018 * i, [0.02, 0.03, 0.2], 6500 + 500 * i, -1.5, 0.3, 0.7),
    ]).flat(),
  ],
  /** WHEEL, 1 s: a gong whose beat quickens as the ring spins up all round her; let go, it runs out. */
  [SOUND.KAZE_WHEEL]: [
    ...[196, 199, 293, 415].map((hz, i): Voice => [
      ...([2, hz, 0.12, 0.03, 0.75, 0.45, 0.003, 1, 0, 1] as const),
      [0.4, 0.4, 0.26, 0.16][i],
    ]),
    ...[0, 0.24, 0.43, 0.58, 0.7, 0.79, 0.86, 0.92, 0.97].map((t, i) =>
      air(t, [0.02, 0.02, 0.09], 1500 + 260 * i, 1.5, 0.65, 0.4),
    ),
    air(secs(WHEEL.wind), [0.03, 0.12, 0.6], 2600, -1.2, 0.9, 0.4),
  ],
  /** GUST, on the side it comes from: leaves, then a wind that rises till it blows, 1 s in; it lasts as long as it pushes. */
  [SOUND.KAZE_GUST]: [
    ...Array.from({ length: 14 }, (_, i): Voice => {
      const t = 0.03 + 0.92 * (1 - (1 - i / 14) ** 1.3);
      return [3, 5200 + 900 * Math.sin(i * 2.1), -2, 0.002, 0.012, 0.05, 0, 0.7, 0, 1, 0.45, t];
    }),
    air(0, [secs(GUST.wind), secs(GUST.ticks) - 0.5, 0.6], 700, 0.75, 0.75, 0.22),
    [2, 262, 0.55, secs(GUST.wind), secs(GUST.ticks) - 0.6, 0.5, 0.03, 1, 0, 1, 0.26],
    air(secs(GUST.wind) - 0.03, [0.05, 0.1, 0.5], 2400, -1.2, 0.8, 0.35),
  ],
  /** DIVE_WIND, 0.9 s: her hawk's cry (CRIES) over the air she folds under her. */
  [SOUND.KAZE_HAWK]: [air(0.35, [secs(DIVE.wind) - 0.42, 0.03, 0.06], 1400, 1.8, 0.7, 0.3)],
  /** DIVE, cut as it ends: she goes by, higher then lower, as anything that goes by. */
  [SOUND.KAZE_DIVE]: [
    air(0, [0.3, 0.2, 0.9], 2600, -1.1, 1, 0.4),
    [2, 620, -0.9, 0.25, 0.15, 0.8, 0.02, 1, 0, 1, 0.35],
  ],
  /** SPENT: it met nobody; her breath goes, she sinks, and once: strike. */
  [SOUND.KAZE_SPENT]: [air(0, [0.05, 0.1, 0.5], 1500, -1.6, 0.6, 0.3), ...climbs([0.25], 0.42)],
  /** A priest down: his seal goes; paper that tears, a bell let free: this shrine may be broken. */
  [SOUND.KAZE_OPEN]: [
    air(0, [0.01, 0.12, 0.08], 4800, 0.8, 0.7, 0.7),
    ...bell(0.14, 659, 0.5, 0.7),
    ...bell(0.26, 988, 0.4, 0.6),
  ],
  /** A blow on a shrine: wood, and its note damped. */
  [SOUND.KAZE_STRUCK]: [...clack(0, 520, 0.7), ...bell(0.004, 494, 0.35, 0.16)],
  /** It breaks: its timbers, then its note let ring. */
  [SOUND.KAZE_BREAK]: [
    ...clack(0, 330, 1),
    ...clack(0.05, 410, 0.7),
    ...clack(0.13, 290, 0.6),
    ...drum(0, 110, 0.7, 0.2),
    air(0.01, [0.005, 0.06, 0.3], 2400, -2, 0.7, 0.4),
    ...bell(0.03, 494, 0.75, 1.1),
    ...bell(0.03, 247, 0.4, 0.9),
  ],
  /** Her last shrine broken: her cry (CRIES) as she drops out of the air. */
  [SOUND.KAZE_FALL]: [air(0.05, [0.35, 0.05, 0.2], 2200, -1.2, 0.5, 0.3)],
  /** On the floor: cloth, and her circle on the flags; then twice three bells that climb: strike. */
  [SOUND.KAZE_LAND]: [
    ...drum(0, 84, 1, 0.3),
    air(0, [0.01, 0.06, 0.35], 1300, -2, 0.7, 0.25),
    ...bell(0.06, 311, 0.35, 0.3),
    ...climbs([0.4, 1], 0.5),
  ],
  /** Up again behind three new shrines: three drums and their three notes, going up. */
  [SOUND.KAZE_RAISE]: NOTES.flatMap((n, i) => [
    ...drum(0.3 * i, 70, 0.8, 0.25),
    ...bell(0.3 * i, 494 * n, 0.4, 0.8),
    air(0.3 * i, [0.12, 0.05, 0.2], 800, 1, 0.4, 0.25),
  ]),
  /** RISE into the EYE, 2 s: the storm closes in from all round; her bowl again, cracked, out of tune. */
  [SOUND.KAZE_EYE]: [
    air(0, [1.45, 0.05, 0.45], 500, 1.1, 1, 0.25),
    air(0.2, [1.2, 0.05, 0.4], 2200, 0.7, 0.45, 0.5),
    [1, 62, 0.7, 1.2, 0.25, 0.4, 0.02, 0.15, 0, 1, 0.6],
    ...[0, 0.55, 0.95].flatMap((t, i) => [
      ...bell(t, 247 * (1 + 0.06 * i), 0.4, 0.6),
      ...bell(t, 262 * (1 + 0.06 * i), 0.3, 0.6),
    ]),
  ],
  /** The storm, a loop: three winds that never swell together. */
  [SOUND.KAZE_STORM]: [
    [3, 420, 0, 0.001, LOOP, 0.001, 0.25, 0.16, 0, 1, 0.76],
    [3, 1300, 0, 0.001, LOOP, 0.001, 0.12, 0.2, 0, 1, 0.42],
    [3, 3800, 0, 0.001, LOOP, 0.001, 0.05, 0.35, 0, 1, 0.12],
  ],
  /** An updraft told, at its foot, 1 s: a flute that goes up a scale with no shadow in it. Ride me. */
  [SOUND.KAZE_DRAFT]: [
    ...[494, 554, 740, 988].flatMap((hz, i) => flute(0.2 * i, hz, i < 3 ? 0.08 : 0.3, 0.6)),
    air(0.1, [secs(DRAFT.wind) - 0.2, 0.02, 0.25], 1200, 1.2, 0.35, 0.3),
  ],
  /** It blows: the last note held, carried up, and the air under it. */
  [SOUND.KAZE_LIFT]: [
    air(0, [0.12, 0.7, 0.9], 1500, 0.5, 0.6, 0.3),
    ...flute(0.02, 988, 0.5, 0.42),
    ...flute(0.3, 1480, 0.7, 0.3),
  ],
  /** A hit from the floor: cloth, a dull knock under it. */
  [SOUND.KAZE_HIT]: [
    air(0, [0.002, 0.012, 0.07], 1700, -2, 0.9, 0.3),
    [2, 260, -1.5, 0.001, 0.006, 0.06, 0, 1, 0, 1, 0.7],
  ],
  /** From the air: porcelain, and two high bells. This is the way. */
  [SOUND.KAZE_HIT_AIR]: [
    ...crack(0, 0.7),
    ...bell(0.004, 1976, 0.5, 0.3),
    ...bell(0.05, 2960, 0.35, 0.25),
  ],
  /** On her knee, out of 5 m of air: heavier than her fall, both fans on the flags; no bells yet. */
  [SOUND.KAZE_KNEE]: [
    ...drum(0, 68, 1.2, 0.45),
    air(0, [0.01, 0.08, 0.4], 1000, -2, 0.8, 0.25),
    ...clack(0.1, 760, 0.5),
    ...clack(0.19, 690, 0.4),
    ...bell(0.02, 208, 0.5, 0.7),
  ],
  /** The execution's last cut, or her change: her face cracks. */
  [SOUND.KAZE_CRACK]: [
    ...[0, 0.07, 0.11, 0.2, 0.24, 0.36].flatMap((t, i) => crack(t, 0.95 - 0.11 * i)),
    air(0, [0.004, 0.05, 0.3], 5200, -1.5, 0.6, 0.6),
  ],
  /** Her end, 3 s: her song (CRIES) let go, the wind that carried her down to nothing, her first bowl once more. */
  [SOUND.KAZE_DEATH]: [
    air(0, [0.3, 0.6, 1.9], 2400, -0.9, 0.55, 0.35),
    ...crack(0, 0.6),
    ...[0.5, 0.8, 1.15, 1.6].flatMap((t, i) => bell(t, [1480, 1319, 1047, 988][i], 0.2, 0.5)),
    ...bell(1.95, 247, 0.6, 1.2),
  ],
};

/** Her voice: a woman's throat, clear, no rasp, more breath than a mortal's. Kept short: the loading bar waits for them, half her sounds' time. */
const THROAT: Omit<Cry, 'len' | 'hz' | 'up' | 'hold' | 'fade' | 'vol' | 'seed'> = {
  ...{ vib: [5.2, 0.018], shim: 0.08, rasp: 0, breath: [0.3, 0.7], choke: 0 },
  F: [
    [420, 520, 90, 1],
    [1050, 1150, 130, 0.45],
    [2900, 2800, 220, 0.2],
    [3900, 3800, 300, 0.1],
  ],
};
/** Her cries by sound, each over its voices. */
export const HER_CRIES: Readonly<Record<number, Cry>> = {
  /** A far tone, sung as she opens. */
  [SOUND.KAZE_SUMMON]: {
    ...THROAT,
    ...{ len: secs(SUMMON) - 0.1, hz: [370, 494, 494, 440], up: 0.9, hold: 1.7 },
    ...{ fade: 0.8, vol: 0.4, seed: 234 },
  },
  /** A hawk's: thrown up at once, a long fall, torn. */
  [SOUND.KAZE_HAWK]: {
    ...THROAT,
    ...{ len: secs(DIVE.wind), hz: [760, 1240, 1120, 700], up: 0.07, hold: 0.3 },
    ...{ vib: [11, 0.03], shim: 0.3, rasp: 0.35, breath: [0.35, 0.6], fade: 0.3 },
    ...{ vol: 0.8, seed: 235 },
    F: [
      [1150, 900, 180, 1],
      [2300, 1900, 220, 0.7],
      [3400, 3100, 300, 0.4],
      [4600, 4300, 400, 0.2],
    ],
  },
  /** The breath struck out of her, then a tone that falls with her. */
  [SOUND.KAZE_FALL]: {
    ...THROAT,
    ...{ len: 0.9, hz: [560, 740, 620, 260], up: 0.05, hold: 0.22, fade: 0.5 },
    ...{ vib: [6, 0.03], breath: [0.35, 0.9], vol: 0.75, seed: 236 },
    F: [
      [850, 480, 130, 1],
      [1500, 1000, 160, 0.6],
      [2900, 2700, 220, 0.25],
      [4000, 3800, 300, 0.12],
    ],
  },
  /** The change: the same far tone, gone wrong. */
  [SOUND.KAZE_EYE]: {
    ...THROAT,
    ...{ len: 1.6, hz: [300, 494, 700, 523], up: 0.7, hold: 1.25, fade: 0.35 },
    ...{ vib: [8, 0.045], shim: 0.3, rasp: 0.2, vol: 0.5, seed: 237 },
  },
  /** Let go: down her scale, to a breath. */
  [SOUND.KAZE_DEATH]: {
    ...THROAT,
    ...{ len: 2.1, hz: [587, 740, 659, 247], up: 0.2, hold: 0.6, fade: 1.3 },
    ...{ breath: [0.25, 1], vol: 0.55, seed: 238 },
  },
};
