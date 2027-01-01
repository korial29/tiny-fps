// The Jarl's acts as numbers (acts/): metres from his feet's place (x his right, y up, -z ahead),
// radians (bowed forward, turned to his left, leaned to his left). body.ts says what a stance holds.
import type { Vec3 } from '../../mesh';
import { RIPPED, SNAPPED, STRIDES } from '../data/pace';
import { LEG as LONG } from '../data/rest';
import type { Stance } from './body';

/** His bones (data/rest.ts) as the trunk and the legs are posed on them; how far his feet bend, toes down and up; his soles' heel, ball and toes. */
export const BONES = {
  hip: [0.165, -0.05 * LONG, -0.02],
  thigh: 0.44 * LONG,
  shin: 0.43 * LONG,
  upper: 0.4523,
  fore: 0.43,
  over: 0,
  ankle: [-0.86, 0.77],
  sole: [
    [0, -0.06 * LONG, 0.095],
    [0, -0.06 * LONG, -0.177],
    [0, -0.052 * LONG, -0.24],
  ] as Vec3[],
};
/** How far his joints go, radians: his elbows shut; how near his shoulder a hand goes by (metres); his shoulders and his hips turned in and out, his arms back (the sine); his hands on their forearms, to the thumb's side and to the little finger's; toward the palm and back; supinated and pronated. */
export const TURNS = {
  elbow: 2.55,
  round: 0.44,
  shoulder: [-1.42, 1.5],
  back: 0.85,
  hip: [-0.66, 0.74],
  wrist: [-0.32, 0.58],
  bend: [-1.1, 1.05],
  roll: [-1.38, 1.36],
};
/**
 * How his elbows and hands follow what is asked of them (follow.ts): the hardest they change their
 * speed, radians a second each second (past it what is asked is a jump, not a blow), and how quickly
 * they come back to it then, a second; how hard while that keeps the joint past where one goes; how
 * far past it, radians, it is stopped at once.
 */
export const FOLLOW = { jolt: 400, back: 15, strained: 700, near: 0.22 };
/**
 * His axe from his right fist (data/axe.ts): how far its head and its butt go, how high its middle line
 * lies on the floor at that end, what of it stays `clear` of the floor ([along, to the edge]); how far his left hand
 * gets to it, how far apart both fists are at least.
 */
export const HAFT = {
  head: 1.2,
  butt: 0.79,
  low: 0.06,
  clear: 0.015,
  points: [
    [1.42, 0],
    [1.4, 0.21],
    [1.14, 0.46],
    [0.93, 0.475],
    [0.56, 0.27],
    [0.88, -0.3],
    [-0.8, 0],
  ],
  reach: 0.9,
  apart: 0.15,
};

export const both = (r: number[], l: number[]) => ({ armR: r, armL: l });
/** An arm's numbers: the wrist, the elbow's way, how the fingers leave the forearm's, the thumb's way. */
export const arm = (at: number[], pole: number[], thumb: number[], bend = [0, 0, 0], rel = 0) => [
  ...at,
  rel,
  ...pole,
  ...bend,
  ...thumb,
];
/** A foot flat at (x, z), turned `yaw` to his left, its knee toward it. */
export const foot = (x: number, z: number, yaw: number): number[] => [
  ...[x, 0.082, z],
  ...[x * 1.3 - 0.5 * Math.sin(yaw), 0.7, z - 0.9],
  ...[0, 0, yaw, 0],
];

/** The great axe across him, its head up on his left: as his model stands (data/stand.ts). */
export const HUNTING: Stance = {
  hips: [0, 1.313, 0.02],
  pelvis: [0.05, 0.06, 0],
  spine: [0.08, 0.03, 0],
  chest: [0.09, 0.04, 0],
  neck: [0.02, -0.08, 0],
  head: [-0.2, -0.1, 0],
  clavL: [0, 0],
  clavR: [0, 0],
  legR: foot(0.27, 0.12, -0.42),
  legL: foot(-0.27, -0.14, 0.3),
  ...both(
    arm([0.335, 1.224, -0.381], [1, -0.6, 0.5], [-0.8, 0.6, -0.1]),
    arm([-0.18, 1.55, -0.42], [-1, -0.8, 0.3], [-0.8, 0.6, -0.1]),
  ),
  axe: [1, -0.84, 0.6, -0.12, -0.45, -0.75, -0.6, 0],
  grip: [1, 0.64, 0],
};
/** His hands empty, hanging ahead of him, open to grab. */
export const BARED: Stance = {
  ...HUNTING,
  ...both(
    arm([0.6, 1.3, -0.3], [1, 0.1, 0.8], [-0.7, 0, -0.7]),
    arm([-0.58, 1.24, -0.22], [-1, 0.1, 0.8], [0.7, 0, -0.7]),
  ),
  axe: [0, -0.84, 0.6, -0.12, -0.45, -0.75, -0.6, 0],
  grip: [0, 0.64, 0],
};
/** The claws low and wide, one ahead; lower on his legs, the head thrust out. */
export const RAGING: Stance = {
  ...BARED,
  hips: [0, 1.265, 0.05],
  pelvis: [0.1, 0.06, 0],
  spine: [0.12, 0.05, 0],
  chest: [0.14, 0.05, 0],
  neck: [0.1, -0.06, 0],
  head: [-0.38, -0.1, 0],
  ...both(
    arm([0.56, 1.44, -0.5], [1, -0.7, 0.2], [-0.8, 0.5, -0.1]),
    arm([-0.66, 1.2, -0.32], [-1, 0, 0.7], [0.8, 0.4, -0.3]),
  ),
};

/**
 * His gait: strides (two steps, metres) at so many m/s, how long a foot is on the floor (a share of the
 * stride, `most` at a walk; `reach` metres behind and ahead at most), how quickly he takes a new pace (a second).
 */
export const GAIT = {
  strides: STRIDES,
  most: 0.62,
  reach: 1.3,
  takes: 9,
  full: 5.4,
  /** Lower as he runs, and the heave of a step. */
  low: 0.075,
  heave: 0.055,
  sway: 0.05,
  /** How far apart his feet come down, half of it, standing as he is and running. */
  apart: 0.15,
  /** Seconds a planted foot takes to step round as he turns on the spot, and how far it lets itself be left behind first (metres). */
  step: 0.3,
  slack: 0.2,
};

/** Seconds a pose takes to go over into the next act's, by act; the others `into`. */
export const INTO = 0.16;
/** Seconds the way he was going takes to die away in the next act (deed.ts). */
export const COAST = 0.06;

/** RISE, seconds into it: thrown down first after an execution (`floored`), then gathered, the axe up, broken, torn apart, his hand on the mask, off, his arms wide as the wave leaves him (RISE_SHOCK). */
export const RISING = {
  floored: 0.46,
  gathered: 0.38,
  heaved: 0.76,
  snapped: SNAPPED,
  torn: 1.06,
  clutched: 1.24,
  ripped: RIPPED,
  wide: 1.5,
};
/** What he throws off then (shed.ts): how far along the haft from his right fist it breaks, and his left one is; the mask's place past his fingers and its tip; how fast the halves and the mask go, out and up, m/s; their turning, radians a second; seconds they lie; half their thickness. */
export const SHED = {
  breaks: 0.34,
  left: 0.66,
  mask: [0.1, -1.2],
  cast: [3.2, 1.6],
  flung: [4.6, 2.4],
  spin: 9,
  lies: 6,
  thick: 0.05,
};
/** The red held up (held.ts): his neck from the middle of the fist, back and up; how far up the arm that holds him his hands are, right and left, metres. */
export const HELD = { behind: 0.05, under: 0.02, on: [0.1, 0.23] };

/**
 * Before he fights (command.ts). `back`: how far he is turned from red at the start of his cinematic, radians to his left;
 * `stops`: his right and his left foot's ways down as he comes round, `step` seconds a step, `lift` metres up. The order,
 * on its own clock: wound, sent, his arm lowered. His watch: a way of standing held about `every` seconds, left in `turn`;
 * his axe on its way between two, clear of his knees and his head.
 */
export const COMMAND = {
  back: -3.04,
  stops: [[-1.5], [-2.15, -0.72]],
  step: 0.42,
  lift: 0.13,
  ...{ wound: 0.42, sent: 0.6, lowers: [1.2, 2.3] },
  ...{ every: 11.5, turn: 2.1 },
  swings: {
    ...HUNTING,
    hips: [0.03, 1.28, 0.02],
    ...both(
      arm([0.72, 1.5, -0.45], [1, -0.5, 0.4], [-0.2, 0.9, -0.2]),
      arm([-0.56, 1.45, -0.46], [-1, -0.5, 0.4], [0.5, 0.5, -0.6]),
    ),
    axe: [1, 0.2, 0.9, -0.4, 0.4, -0.5, -0.8, 0],
    grip: [0, 0.6, 0.05],
  } as Stance,
};

/**
 * His axe from one side of him to the other goes round ahead of his head, never through it (the user, 2027-01-01): how far
 * ahead of the straight way its head's direction bends and his right fist goes at the middle of it, metres; up off his
 * knee, out of his stun, into both hands and out of them in his cinematic. `heaved`: his two fists, as he heaves it over
 * him to break it, and on their way down. `walks`: as he walks, off his dreadlocks.
 */
export const ROUND = {
  kneel: [1.1, 0.12],
  stun: [1.1, 0.12],
  takes: [1, 0.1],
  winds: [1.1, 0.12],
  heaved: [0.44, 0.17],
  walks: [0.16, 0.08],
};

/** Dead: when the leg on top begins to fall over the other and how long it takes, seconds; how far ahead and across, radians. */
export const SPRAWL = { from: 0.45, takes: 0.7, ahead: 0.36, across: 0.82 };
