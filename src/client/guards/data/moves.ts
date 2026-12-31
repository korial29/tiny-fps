// How a guard's moves are played (bearing.ts, move.ts): the small life, the lags and the variety over their moments (carry.ts, blows.ts).
import type { Moment } from './moment';

/** How each part goes before (under 0) or after the blow's own clock, as a share of it: the hips first, the head last. */
export const LATE: Record<keyof Moment, number> = {
  hips: -0.05,
  pelvis: -0.055,
  spine: -0.015,
  chest: 0.07,
  head: 0.08,
  left: -0.03,
  right: 0,
  at: 0.01,
  way: 0.018,
  grip: 0.01,
  edge: 0,
  fists: 0,
};

/** How much each part is another from one blow to the next, between its ends and its strike, which are always the same: metres, degrees. */
export const VARIED: Partial<Record<keyof Moment, number>> = {
  hips: 0.014,
  pelvis: 3,
  spine: 2,
  chest: 2.4,
  head: 3,
  at: 0.022,
  way: 4,
  grip: 0.02,
  edge: 5,
};

/** Its small life at rest: how far each part wanders, and how many times a second it changes its mind. */
export const LIFE: Partial<Record<keyof Moment, readonly [by: number, hz: number]>> = {
  hips: [0.013, 0.83],
  pelvis: [2, 0.83],
  spine: [1.2, 0.53],
  chest: [2.1, 1.3],
  head: [3.2, 1.7],
  at: [0.012, 0.67],
  way: [2.2, 0.57],
  grip: [0.012, 0.23],
  edge: [5, 0.31],
};
/** His feet, on guard: how far each heel and its nose wander (degrees), and how many times a second. */
export const TREAD = { heel: 3.4, nose: 1.6, hz: 0.73 };
/** The breath in his chest: how often a second; how far it opens the spine and the chest (degrees) and lifts the hands (metres). */
export const BREATH = { hz: 0.31, spine: 0.6, chest: 0.8, lift: 0.006 };
/** His weight from one leg to the other: every so many seconds, how long it takes, how far his hips go aside and back, how far his pelvis tips and turns. */
export const SHIFT = { every: 4.3, go: 1.1, by: 0.014, back: 0.022, tip: 1.2, turn: 4 };

/** With each step on the move, by its part, its number in it and how far: once or twice a stride, how late (in strides). */
export const STEPS: readonly (readonly [
  part: keyof Moment,
  i: number,
  by: number,
  times: number,
  late: number,
])[] = [
  ['at', 1, 0.02, 2, 0.16],
  ['at', 0, 0.022, 1, 0.1],
  ['at', 2, 0.014, 2, 0.3],
  ['way', 0, 4.5, 1, 0.17],
  ['way', 1, 3.2, 2, 0.24],
  ['chest', 0, 5, 1, 0.3],
  ['chest', 2, 1.6, 1, 0.3],
  ['spine', 1, 1.3, 2, 0.1],
  ['spine', 2, 1.6, 1, 0.55],
  ['edge', 0, 5, 1, 0.33],
];

/** How fast he goes, metres a second, when he carries it as on the move, and when his feet are the gait's alone. */
export const PACED = { run: 2.6, feet: 1.4 };
/** How fast he takes to it and out of it, a second. */
export const SETTLES = 7;
/** Seconds what is left of a blow broken off lasts in him. */
export const BROKEN = 0.2;
/** The same of a special attack a parry knocks him out of: his arms are thrown the other way at once. */
export const KNOCKED = 0.12;
/** The same as a scene takes him in the middle of anything. */
export const TAKEN = 0.32;
/** How much of a parry's stumble another stumble gives him: a shot's or a blade's shock. */
export const SHOCKED = 0.55;
/** Seconds before each part of him is as late, or as early, as LATE has it once he is thrown back. */
export const LEADS = 0.1;
/** How far the shaft goes up or down with his look, a share of it, and the most of it (degrees). */
export const AIMED = [0.9, 14] as const;
/** The way each elbow goes, off his chest: to its own side, up, ahead; and how much it does, off the line of the fist. The leading arm's, then the other's. */
export const ELBOWS = [
  [0.75, -1, -0.25, 0.1],
  [0.76, -0.74, -0.52, 0.1],
] as const;
/** How fast his neck comes to its half of the way his head goes, a second: his head, whose eyes stay on his man, makes up for it. */
export const NECK = 11;
/** His neck's share of it, and how far that wanders, so many times a second. */
export const SHARE = { neck: 0.5, by: 0.16, hz: 1.4 };
/** His collarbones, degrees: up with his breath, and wandering by themselves; a hand out of reach takes its own forth (wield()). */
export const COLLAR = { breath: 1.3, own: 1.4, hz: 0.83 };

/** Where on his thigh their chief's left fist leans once he is winded: the share of the way from his hip to his knee; off its line, up (metres). */
export const THIGH = { at: 0.8, off: 0.105 };
