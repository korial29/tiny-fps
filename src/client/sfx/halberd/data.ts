// The halberd of the Dictator's guards heard (issue #1225, the user, 2026-12-29): dry and real, as the katana's steel
// (katana/data.ts), but a heavy head on two metres of shaft: lower, wider, longer. Each sound's air and partials
// (katana/forge.ts), then when and how loud they play. No voice, no growl.
import type { Blow } from '../katana/forge';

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
/** A plate of his armour knocking on the next, small and choked. */
const plate = (hz: number, late: number, vol: number): Blow['steel'] => [
  [hz, -0.4, late, 0.001, 0.05, vol, 21],
  [hz * 1.83, -0.4, late, 0.001, 0.035, 0.6 * vol, 33],
];

/**
 * The wind-ups, told from behind: which attack comes is heard in the first tenth of a second.
 * The thrust's: short and rising, the shaft drawn back through the gauntlet, then one hard knock as it is home.
 */
export const WIND_THRUST: Blow = {
  stray: 0.05,
  air: [
    [520, 1500, 1750, 2, 0, 0.15, 0.04, 2.9, 0.55],
    [2400, 4300, 4700, 1.8, 0.01, 0.14, 0.04, 0.9, 0.7],
    [1500, 1400, 900, 1, 0.175, 0.001, 0.03, 2.2],
  ],
  steel: [[196, -1, 0.175, 0.002, 0.08, 0.75], ...plate(1240, 0.175, 0.24)],
};
/** The swing's: long and falling, the weight of him turning under the shaft, his plates knocking one after another. */
export const WIND_SWING: Blow = {
  stray: 0.05,
  air: [
    [720, 520, 260, 1.3, 0, 0.07, 0.29, 2.6, 0.3],
    [1900, 1400, 700, 1.6, 0.01, 0.06, 0.28, 2.1, 0.75],
    [2900, 2700, 1900, 1, 0, 0.001, 0.03, 2.4],
    [2500, 2300, 1600, 1, 0.105, 0.001, 0.03, 2.2],
    [2100, 1900, 1300, 1, 0.225, 0.001, 0.035, 2.2],
  ],
  steel: [
    [118, -0.6, 0, 0.03, 0.3, 0.3],
    ...plate(910, 0, 0.34),
    ...plate(760, 0.105, 0.32),
    ...plate(640, 0.225, 0.32),
  ],
};

/** The thrust through the air: tight and quick, two octaves under the katana's. */
export const THRUST: Blow = {
  stray: 0.05,
  air: [
    [420, 900, 480, 1.4, 0, 0.055, 0.12, 1.7],
    [900, 2300, 1150, 2.2, 0.006, 0.055, 0.11, 2.5],
    [3200, 5200, 3600, 2, 0.03, 0.034, 0.05, 0.55],
  ],
  steel: [[1180, -0.5, 0.05, 0.015, 0.12, 0.04, 11]],
};
/** The swing: a wide whoosh, the axe's flat dragging the air round, its top as it crosses. */
export const SWING: Blow = {
  stray: 0.06,
  air: [
    [130, 340, 150, 1.1, 0, 0.115, 0.3, 2.5],
    [340, 1050, 380, 1.5, 0.004, 0.11, 0.25, 2.3],
    [1100, 2900, 1200, 1.8, 0.05, 0.065, 0.13, 0.75],
  ],
  steel: [[731, -0.5, 0.1, 0.03, 0.2, 0.05, 7]],
};

/** On the player: the blade's knock on the plate, the plate choked by the body, and the weight behind it. */
export const HIT: Blow = {
  stray: 0.06,
  air: [
    [3600, 3200, 1600, 0.7, 0, 0.0008, 0.045, 3],
    [1100, 850, 350, 1, 0.004, 0.003, 0.12, 2.8, 0.45],
    [2500, 2100, 900, 1.2, 0.014, 0.005, 0.12, 2.2, 0.6],
  ],
  steel: [...head(1.12, 0, 1.15, 0.4), [104, -2, 0.002, 0.003, 0.2, 0.8]],
};

/** Stopped on the katana's guard: the heavy head on the thin blade, both choked by the hands, its two knocks `gap` s apart. */
const blocked = (gap: number, k: number): Blow => ({
  stray: 0.04,
  air: [
    [5200, 4800, 2400, 0.7, 0, 0.0006, 0.035, 2.4],
    [1500, 1300, 700, 1, 0, 0.001, 0.07, 2],
    [3800, 3400, 2000, 1, gap, 0.0008, 0.04, 1.3],
  ],
  steel: [
    ...head(1.25, 0, 1.25, 0.6),
    ...head(1.25 * k, gap, 0.8, 0.5),
    [138, -2, 0, 0.002, 0.11, 0.75],
  ],
});
export const BLOCK_A = blocked(0.014, 1.31);
export const BLOCK_B = blocked(0.024, 1.19);
/**
 * Beaten aside: the same weight struck, then thrown off up the katana, which rings clean and long over it: the high
 * partials of the katana's own parry (katana/data.ts PARRIED), so that it is known for one.
 */
export const PARRIED: Blow = {
  air: [
    [9000, 9000, 6500, 0.8, 0, 0.0005, 0.025, 2.6],
    [1700, 1500, 800, 1, 0, 0.001, 0.05, 1.5],
    [2600, 6800, 9000, 3.5, 0.008, 0.06, 0.12, 1.3, 0.35],
  ],
  steel: [
    ...head(1.33, 0, 0.8, 0.45),
    [150, -2, 0, 0.002, 0.09, 0.6],
    [2460, 0, 0, 0.0006, 0.6, 0.12, 4],
    [3280, 0, 0, 0.0006, 0.75, 0.13, 5],
    [4920, 0, 0.002, 0.0006, 0.94, 0.22, 4],
    [7430, 0, 0.004, 0.0008, 0.8, 0.13, 7],
    [10260, 0, 0.004, 0.0008, 0.5, 0.06, 11],
  ],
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
/** Metres up him that his halberd is heard from. */
export const TALL = 1.3;
/** dB of a blow on him who plays, over its level (levels.ts LOUD). */
export const DB = { own: 0 };
/**
 * A blow on him comes with the newest snapshot, his guard is drawn some 0.1 s behind: the ticks round the strike
 * as drawn between which a wound of his is that blow's, and how much further than its reach (metres).
 */
export const BLAMED = { before: 16, after: 6, slack: 1 };
/** The fall: the speed (m/s) an end comes down at that is heard whole, the least heard, and the knocks of each end. */
export const DROPPED = { whole: 4.5, least: 0.9, knocks: 2 };
