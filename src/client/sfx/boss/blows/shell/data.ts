// The Dictator's shell of stones and his balls of energy heard (docs/BOSS.md "SHELL"; the user,
// 2026-12-25): each sound's voices (synth.ts Voice), and how they are played (hear.ts). No recording,
// no voice line, no crowd (the user, 2026-12-19). What is tuned is in E flat, the phase's music's key.
import type { Voice } from '../../../synth';
import type { Few } from '../data';

/** Metres over the arena's floor the shell is heard from. */
export const CHEST = 1.5;
/** Ticks past its moment a sound is still said: past them it was missed, not late. */
export const LATE = 12;

/** Stone struck on stone, `late` s in: a dry clack and its short low knock. */
const clack = (late: number, hz: number, vol: number): Voice[] => [
  [3, hz * 14, -4, 0.001, 0.006, 0.05, 0, 0.55, 0, 1, vol, late],
  [2, hz, -1.5, 0.001, 0.01, 0.1, 0, 1, 0, 1, vol * 0.9, late],
];

/** A block torn from the floor, `late` s in: the slab cracks, then drags out. */
const tear = (late: number, vol: number): Voice[] => [
  [3, 9000, -5, 0.001, 0.01, 0.09, 0, 0.7, 0, 1, vol, late],
  [2, 92, -1.6, 0.001, 0.03, 0.26, 0, 1, 0, 1, vol, late],
  [3, 420, 0.8, 0.02, 0.1, 0.22, 0.2, 0.5, 0, 1, vol * 0.75, late],
];

/**
 * BOSS_ASSEMBLE: the blocks torn from the floor in three beats (RAISE, client/boss/shell/data.ts),
 * grinding as they come, then locking one after the other, sooner and sooner, up to BOSS_LOCK's
 * moment (1.5 s).
 */
const ASSEMBLE: Voice[] = [
  ...tear(0.07, 0.75),
  ...tear(0.2, 0.85),
  ...tear(0.34, 1),
  [3, 150, 0.5, 0.35, 0.75, 0.35, 0.25, 0.35, 0, 1, 0.55, 0.15],
  [3, 900, 0.4, 0.5, 0.5, 0.35, 0.4, 0.2, 0, 1, 0.4, 0.2],
  [1, 39, 0.3, 0.5, 0.6, 0.3, 0.05, 0.12, 0, 1, 0.5, 0.1],
  ...[0.97, 1.08, 1.17, 1.25, 1.32, 1.38, 1.43].flatMap((t, i) => clack(t, 170 + 14 * i, 0.55)),
];

/** BOSS_LOCK: the last stones shut, with the shock wave: one great block falling home, no ring after it. */
const LOCK: Voice[] = [
  [3, 7000, -4, 0.001, 0.015, 0.09, 0, 0.6, 0, 1, 1],
  [2, 118, -2.6, 0.001, 0.05, 0.34, 0, 1, 0, 1, 1],
  [2, 52, -0.6, 0.002, 0.12, 0.55, 0, 1, 0, 1, 0.8],
  [0, 156, -1.5, 0.001, 0.02, 0.12, 0, 0.3, 0, 1, 0.5],
  ...clack(0.055, 210, 0.7),
  [3, 260, -1, 0.01, 0.06, 0.4, 0, 0.35, 0, 1, 0.5, 0.05],
];

/** A throw's tell: the light swelling on the shell for ORB_TELL (0.5 s), soft, from `hz` up. */
const swell = (hz: number, up: number): Voice[] => [
  [2, hz, up, 0.42, 0.06, 0.06, 0.01, 1, 0, 1, 0.3],
  [3, hz * 9, up, 0.44, 0.04, 0.06, 0, 0.25, 0, 1, 0.16],
];
/** The seconds a throw's balls leave after it is told (ORB_TELL). */
const GO = 0.5;

/** BOSS_SPIRAL: a soft push, then the arms turning for as long as they throw (3.2 s), under the rest. */
const SPIRAL: Voice[] = [
  ...swell(311, 0.8),
  [1, 622, -3, 0.002, 0.03, 0.3, 0.03, 0.16, 0, 1, 0.6, GO],
  [2, 311, -1.5, 0.002, 0.05, 0.35, 0, 1, 0, 1, 0.5, GO],
  [3, 1500, -0.15, 0.08, 1.2, 1.9, 0.45, 0.18, 0, 1, 0.34, GO],
  [2, 233, 0, 0.08, 1.2, 1.9, 0.05, 1, 0, 1, 0.17, GO],
];

/** BOSS_RING: a whole circle let go at once: a round, wide thump of light opening outwards. */
const RING: Voice[] = [
  ...swell(466, 0.8),
  [2, 466, -2.8, 0.003, 0.05, 0.42, 0, 1, 0, 1, 0.75, GO],
  [1, 233, -1.8, 0.003, 0.05, 0.34, 0.03, 0.14, 0, 1, 0.55, GO],
  [3, 5200, -3.2, 0.006, 0.04, 0.36, 0, 0.3, 0, 1, 0.5, GO],
];

/** BOSS_FAN: aimed: a short bright zap, five balls in a run too quick to count. */
const FAN: Voice[] = [
  ...swell(622, 1),
  ...[0, 0.028, 0.056, 0.084, 0.112].map((t, i): Voice => [
    1,
    1244 - 110 * i,
    -5,
    0.001,
    0.012,
    0.12,
    0,
    0.3,
    0,
    1,
    0.42,
    GO + t,
  ]),
  [2, 311, -2.5, 0.001, 0.03, 0.2, 0, 1, 0, 1, 0.5, GO],
  [3, 8000, -4, 0.001, 0.01, 0.1, 0, 0.45, 0, 1, 0.35, GO],
];

/**
 * BOSS_LOW: the low wave, to be jumped, unlike any other: told by two deep knocks instead of a swell,
 * and let go on a deep note that leaps up two octaves, where every other throw falls, over a hiss
 * along the floor.
 */
const LOW: Voice[] = [
  [0, 77.8, 0, 0.006, 0.06, 0.1, 0, 0.14, 0, 1, 0.6],
  [2, 77.8, 0, 0.006, 0.06, 0.12, 0, 1, 0, 1, 0.5],
  [0, 77.8, 0, 0.006, 0.06, 0.1, 0, 0.14, 0, 1, 0.7, 0.25],
  [2, 77.8, 0, 0.006, 0.06, 0.12, 0, 1, 0, 1, 0.6, 0.25],
  [0, 77.8, 4.4, 0.004, 0.3, 0.16, 0, 0.16, 0, 1, 0.55, GO],
  [2, 77.8, 4.4, 0.004, 0.3, 0.16, 0, 1, 0, 1, 0.55, GO],
  [3, 2600, -0.6, 0.03, 0.12, 0.5, 0.3, 0.22, 0, 1, 0.45, GO],
];

/** BOSS_PUSH: who touches the shell thrown out: the stones draw in (SHOVE_WIND, 0.6 s), then the thump and its air. */
const PUSH: Voice[] = [
  [3, 300, 1.6, 0.5, 0.06, 0.05, 0.25, 0.3, 0, 1, 0.55],
  [1, 58, 1.3, 0.5, 0.06, 0.05, 0.04, 0.16, 0, 1, 0.5],
  [2, 150, -2.8, 0.001, 0.04, 0.32, 0, 1, 0, 1, 1, 0.6],
  [3, 4200, -3, 0.002, 0.04, 0.36, 0, 0.4, 0, 1, 0.75, 0.6],
];

/** BOSS_PASS: a ball going by, faint: air and a hum, falling as it leaves. */
const PASSED: Voice[] = [
  [3, 1300, -1.2, 0.24, 0.03, 0.27, 0, 0.2, 0, 1, 0.75],
  [2, 175, -0.9, 0.22, 0.04, 0.27, 0.03, 1, 0, 1, 0.42],
  [1, 350, -0.9, 0.22, 0.04, 0.22, 0.03, 0.06, 0, 1, 0.4],
];

/**
 * BOSS_GATHER: "shoot now", calm: a soft chime of two notes as his attack ends, then an open fifth
 * swelling, a voice more each second, over a breath of air, up to the warning (GATHER less
 * GATHER_WARN, 4.2 s), under which it goes out.
 */
const GATHERED: Voice[] = [
  [2, 622.3, 0, 0.006, 0.04, 0.6, 0, 1, 0, 1, 0.32],
  [2, 932.3, 0, 0.006, 0.04, 0.9, 0, 1, 0, 1, 0.3, 0.14],
  [2, 155.6, 0, 3.4, 0.7, 0.4, 0, 1, 0, 1, 0.34],
  [2, 233.1, 0, 2.9, 0.5, 0.4, 0, 1, 0, 1, 0.24, 0.7],
  [2, 311.1, 0, 2.2, 0.4, 0.4, 0, 1, 0, 1, 0.22, 1.5],
  [2, 466.2, 0, 1.4, 0.3, 0.4, 0, 1, 0, 1, 0.16, 2.4],
  [3, 1800, 0.35, 3.8, 0.35, 0.35, 0, 0.12, 0, 1, 0.2],
];

/**
 * BOSS_ALERT: it is over: three sharp pulses across the tritone, sooner and higher, over a buzz
 * climbing to the attack (GATHER_WARN, 0.8 s).
 */
const ALERT: Voice[] = [
  ...[0, 0.3, 0.54].flatMap((t, i): Voice[] => [
    [0, 440 * 2 ** (i / 4), 0, 0.003, 0.07, 0.09, 0, 0.35, 0, 1, 0.42, t],
    [0, 622.3 * 2 ** (i / 4), 0, 0.003, 0.07, 0.09, 0, 0.35, 0, 1, 0.34, t],
  ]),
  [1, 78, 1.7, 0.68, 0.06, 0.06, 0.03, 0.2, 0, 1, 0.5],
];

/** A stone that breaks, `k` its pitch: the crack, twice, the blow under it, and `chips` falling, seconds. */
const crack = (k: number, snap: number, chips: readonly number[]): Voice[] => [
  [3, 18000 * k, -3, 0.001, 0.012, 0.08, 0, 0.9, 0, 1, 1.25],
  [3, 7600 * k, -4, 0.001, 0.01, 0.11, 0, 0.6, 0, 1, 1, snap],
  [2, 330 * k, -5, 0.001, 0.012, 0.16, 0, 1, 0, 1, 0.95],
  [0, 610 * k, -6, 0.001, 0.006, 0.05, 0, 0.4, 0, 1, 0.45, snap],
  [2, 84 * k, -1.5, 0.001, 0.02, 0.2, 0, 1, 0, 1, 0.7],
  ...chips.flatMap((t, i): Voice[] => [
    [3, 6400 * k * (1 + 0.23 * (i % 3)), -3, 0.001, 0.003, 0.03, 0, 0.5, 0, 1, 0.42 - 0.06 * i, t],
    [2, 1050 * k * (1 + 0.17 * (i % 3)), -2, 0.001, 0.002, 0.03, 0, 1, 0, 1, 0.24 - 0.03 * i, t],
  ]),
];

/** BOSS_BLOW: the whole shell bursts: three cracks in one, a boom, its light let out, the rubble coming down. */
const BLOW: Voice[] = [
  [3, 20000, -2, 0.001, 0.02, 0.16, 0, 0.9, 0, 1, 1.3],
  [3, 11000, -3, 0.001, 0.015, 0.16, 0, 0.7, 0, 1, 1, 0.045],
  [3, 6000, -3, 0.001, 0.02, 0.22, 0, 0.55, 0, 1, 0.9, 0.1],
  [2, 140, -2.4, 0.001, 0.06, 0.5, 0, 1, 0, 1, 1.1],
  [2, 44, -0.3, 0.003, 0.15, 0.9, 0, 1, 0, 1, 0.8],
  [1, 933, -2.2, 0.004, 0.06, 0.6, 0.04, 0.12, 0, 1, 0.6, 0.03],
  [3, 700, -1.2, 0.01, 0.1, 0.8, 0, 0.2, 0, 1, 0.7, 0.05],
  ...[0.42, 0.55, 0.63, 0.78, 0.9, 1.07, 1.21, 1.42].flatMap((t, i) =>
    clack(t, [150, 230, 185, 265][i % 4], 0.5 - 0.045 * i),
  ),
];

/** The sounds in the order of their ids, from SOUND.BOSS_ASSEMBLE on. */
export const SHELL: readonly Voice[][] = [
  ...[ASSEMBLE, LOCK, SPIRAL, RING, FAN, LOW, PUSH, PASSED, GATHERED, ALERT],
  crack(1, 0.024, [0.13, 0.19, 0.29, 0.36]),
  crack(0.82, 0.036, [0.15, 0.26, 0.31, 0.43]),
  crack(1.2, 0.017, [0.1, 0.17, 0.22, 0.34]),
  BLOW,
];
/** How many ways a stone breaks, from SOUND.BOSS_CRACK_A on. */
export const CRACKS = 3;

/** The stones that break: two at most of one moment, three sounding. */
export const BREAKS: Few = { near: 2, most: 3, drift: 0.1 };

/**
 * The balls that pass close, never one each: of a burst those `within` metres of the eye, once `out`
 * metres from his middle, make one whoosh, no other for `again` seconds; `gap` seconds at least
 * between two of any, three sounding.
 */
export const PASS = {
  ...{ near: 1, most: 3, drift: 0.14 },
  ...{ within: 2.4, out: 2.3, again: 0.5, gap: 0.15 },
} as const;
