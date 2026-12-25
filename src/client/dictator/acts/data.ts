// The Dictator's acts as numbers (acts/): metres from his feet's place (x his right, y up, -z
// ahead), radians (bowed forward, turned left, leaned left), seconds. body.ts says what a stance holds.
import { ACT } from '../../../shared/boss/data';
import type { Body } from './body';

/**
 * His bones (the man's, rig.ts REST), the hip joint off the pelvis, how high the point of a katana
 * let down stands in the floor, and how far a sole stays over it.
 */
export const LEG = {
  hip: [0.1, -0.05],
  thigh: 0.44,
  shin: 0.43,
  upper: 0.2915,
  fore: 0.26,
  point: 0.012,
  over: 0,
  /** How far behind the right hand the left one holds the hilt. */
  behind: 0.09,
  /** How far his forearms turn, supinated and pronated, radians. */
  roll: [-1.38, 1.36],
  /** How far his feet bend, toes down and up, radians. */
  ankle: [-0.86, 0.77],
  /** How far his wrists go to the thumb's side and to the little finger's, radians. */
  wrist: [-0.3, 0.54],
};

/** An arm hanging: the wrist from the shoulder `o` out, `f` forward, `d` down; the elbow out and back. */
const hung = (sd: number, o: number, f: number, d: number): number[] => [
  ...[sd * o, -d, -f, 1],
  ...[sd * 0.5, 0.1, 1],
  ...[sd * 0.02, -1, -0.12],
  ...[sd, 0, -0.45],
];

/** Standing, before he goes down and once he is up: the feet and the hips are the gait's own (acts/index.ts). */
export const STAND: Body = {
  hips: [0, 0.93, 0],
  pelvis: [0.06, 0, 0],
  spine: [0.05, 0, 0],
  chest: [0.08, 0, 0],
  neck: [0, 0, 0],
  head: [-0.08, 0, 0],
  clavL: [0, 0.05],
  clavR: [0, 0.05],
  legL: [-0.13, 0.06, -0.08, -0.16, 0.5, -0.7, 0, 0, 0.12, 0],
  legR: [0.13, 0.06, 0.08, 0.18, 0.5, -0.6, 0, 0, -0.12, 0],
  armL: [-0.06, -0.42, -0.22, 1, -0.6, -0.4, 1, 0.1, -0.7, -0.7, -1, 0, -0.2],
  armR: [0.05, -0.42, -0.22, 1, 0.6, -0.4, 1, -0.1, -0.7, -0.7, 1, 0, -0.2],
  drag: [0, 0],
  plant: [0, 0.14, -0.8, 0],
  blade: [0, 0, 0, -1, 0, 0],
};

/**
 * On one knee (ACT.KNEEL): the right one down under him, its toes tucked, the left foot planted
 * ahead and out, so that it reads as a knee down from in front (the main session, 2026-12-25);
 * sunk back on his heel, bowed over his katana stood on its point ahead on his right, the left forearm on his raised
 * thigh, the hand hanging over the knee.
 */
export const KNELT: Body = {
  hips: [0.02, 0.5, 0.2],
  pelvis: [0.42, 0.08, 0.04],
  spine: [0.32, 0, 0.05],
  chest: [0.26, -0.05, 0.02],
  neck: [0.12, 0, 0.03],
  head: [0.2, 0, 0.05],
  clavL: [0.06, 0.12],
  clavR: [0.22, 0.2],
  legL: [-0.3, 0.06, -0.3, -0.42, 0.6, -0.6, 0, 0, 0.42, 0],
  legR: [0.2, 0.15, 0.42, 0.21, 0.09, 0.0, 1.2, 1, -0.12, 0.75],
  armL: [-0.16, 0.54, -0.44, 0, -1, 0.1, 0.3, 0.35, -0.5, -0.8, -0.3, 0.85, -0.4],
  armR: [0.39, 0.95, -0.44, 0, 0.66, 0.32, 0.07, 0.26, -0.59, -0.67, 0.15, 0.8, -0.3],
  drag: [0, 0],
  plant: [1, -0.05, -0.93, 0],
  blade: [0, 0, 0, -1, 0, 0],
};

/** The same with nothing in his right hand: bowed lower and over it, his knuckles on the floor. */
export const PROPPED: Body = {
  ...KNELT,
  hips: [0.03, 0.5, 0.13],
  pelvis: [0.52, 0.06, -0.14],
  spine: [0.42, -0.05, -0.26],
  chest: [0.34, -0.12, -0.2],
  neck: [0.1, 0, 0.1],
  head: [0.2, 0, 0.1],
  clavR: [-0.16, 0.3],
  armR: [0.27, 0.115, -0.34, 0, 0.9, 0.2, 0.6, -0.05, -1, -0.1, 0.75, 0.05, -0.65],
  plant: [0, 0.14, -0.8, 0],
};

/**
 * Broken (ACT.BROKEN): on both knees, wide, upright and slack, the arms hanging dead, the head down
 * on one side. With his katana still in his hand its point lies on the floor (`drag`).
 */
export const SPENT: Body = {
  hips: [0, 0.57, -0.02],
  pelvis: [0.02, 0, 0],
  spine: [0.16, 0, 0],
  chest: [0.2, 0, 0],
  neck: [0.24, 0, 0.05],
  head: [0.3, 0, 0.08],
  clavL: [-0.12, 0.2],
  clavR: [-0.16, 0.16],
  legL: [-0.2, 0.12, 0.3, -0.2, 0.09, -0.1, 1.95, 1, 0.12, 0.1],
  legR: [0.205, 0.12, 0.32, 0.205, 0.09, -0.06, 1.85, 1, -0.2, 0.15],
  armL: hung(-1, 0.09, 0.06, 0.52),
  armR: hung(1, 0.1, 0.03, 0.525),
  drag: [0, 0.45],
  plant: [0, 0.14, -0.8, 0],
  blade: [0, 0, 0, -1, 0, 0],
};

/** Gathering his fury, still on his knees: coiled over his fists, drawn in before his belly. */
export const COILED: Body = {
  ...SPENT,
  hips: [0, 0.55, 0.06],
  pelvis: [0.38, 0, 0],
  spine: [0.34, 0.05, 0],
  chest: [0.32, 0.08, 0],
  neck: [0.12, 0, 0],
  head: [0.1, 0, 0],
  clavL: [0.18, 0.3],
  clavR: [0.24, 0.34],
  armL: [0.1, -0.3, -0.27, 1, -1, -0.2, 0.5, 0.75, -0.35, -0.55, -0.5, 0.35, -0.8],
  armR: [-0.08, -0.33, -0.24, 1, 1, -0.2, 0.55, -0.7, -0.4, -0.55, 0.5, 0.35, -0.8],
};

/** The coiled right arm with his katana in it: beside him, the point still on the floor, not across his face. */
export const TRAILED = [0.17, -0.45, 0.04, 1, 0.7, 0, 1, 0.05, -1, -0.15, 1, 0, -0.4];

/** Up, the arms thrown wide, the chest open, the head up: the shock wave goes out (ACT.RISE's end). */
export const OPEN: Body = {
  ...STAND,
  hips: [0, 0.885, 0.0],
  pelvis: [-0.04, 0.04, 0],
  spine: [-0.14, 0, 0.02],
  chest: [-0.2, -0.05, 0],
  neck: [-0.06, 0, 0],
  head: [-0.12, 0.04, -0.03],
  clavL: [0.16, -0.22],
  clavR: [0.2, -0.24],
  armL: [-0.52, 0.02, 0.0, 1, -0.2, -1, 0.25, -1, 0.12, -0.25, 0.1, 0.35, 1],
  armR: [0.51, 0.09, 0.01, 1, 0.2, -1, 0.2, 1, 0.22, -0.2, 0.1, 0.35, 1],
};

/**
 * Struck down by the execution's last blow: flat on his left side, half on his face, his left arm
 * under him, the right hand slapped on the floor before his chest; the knees where they knelt.
 */
export const FLOORED: Body = {
  hips: [-0.628, 0.265, -0.029],
  pelvis: [0.112, 0.043, 1.283],
  spine: [0.086, 0.26, 0.112],
  chest: [0.085, 0.361, 0.103],
  neck: [-0.05, 0.1, -0.06],
  head: [-0.05, 0.2, -0.12],
  clavL: [0.1, 0.3],
  clavR: [-0.05, 0.25],
  legL: [-0.201, 0.094, 0.294, -0.207, 0.088, -0.109, 1.505, 0, 0.166, 0.119],
  legR: [-0.096, 0.125, 0.361, -0.138, 0.207, -0.086, 1.623, 0, 0.11, 0.152],
  armL: [-1.128, 0.069, -0.505, 0, 0.03, -0.1, 0.853, -0.151, 0.027, -0.881, -0.36, 0.741, -0.082],
  armR: [-0.802, 0.075, -0.446, 0, 0.728, 0.823, 0.213, -0.3, -0.152, -0.935, -0.244, 1.05, -0.072],
  drag: [0, 0],
  plant: [0, 0.14, -0.8, 0],
  blade: [0, 0, 0, -1, 0, 0],
};

/** Half way up from there, propped on his left hand: his arm pushes him off the floor. */
export const PUSHED: Body = {
  ...FLOORED,
  hips: [-0.4, 0.46, 0.04],
  pelvis: [0.3, 0.03, 0.75],
  spine: [0.28, 0.1, 0.05],
  chest: [0.26, 0.15, 0.04],
  neck: [0.1, 0, 0],
  head: [0.1, 0, 0],
  legL: [-0.2, 0.11, 0.3, -0.2, 0.088, -0.1, 1.75, 0, 0.14, 0.11],
  legR: [0.05, 0.125, 0.34, 0.01, 0.15, -0.07, 1.7, 0, -0.03, 0.15],
  armL: [-0.65, 0.109, -0.421, 0, -0.85, 0.2, 0.705, -0.099, -0.347, -0.892, -0.14, 0.949, -0.384],
  armR: [-0.36, 0.33, -0.46, 0, 0.804, 0.4, 0.498, -0.032, -0.6, -0.8, 0.004, 0.8, -0.6],
};

/** KNEEL's times: the fall (from, to), the hand reaching its prop, the bow's bottom, the head up again; `up` before its end he pushes himself up. */
export const KNEEL = {
  fall: [0.05, 0.4],
  /** The tucked foot after the knee: its toes catch the floor last. */
  toes: [0.15, 0.56],
  /** A second giving way, half a second in: he sinks on his prop and catches himself (seconds, metres). */
  sink: [0.72, 1.35, 0.045],
  prop: [0.24, 0.56],
  bow: [0.12, 0.62],
  look: [1.0, 2.1],
  up: 0.56,
  /** His heaving: breaths a second, how far they lift the chest, and how fast it calms. */
  breath: [1.15, 0.075, 0.35],
  /** The look he gives at the end, off his bow (the neck, the head). */
  glare: [-0.36, -0.52],
};

/** BROKEN's: the fall, and its swaying (metres of the hips, radians of the trunk, of the head), its breath. */
export const BROKEN = {
  fall: [0.03, 0.37],
  /** The right knee comes down after the left. */
  after: 0.075,
  slack: [0.2, 0.8],
  hips: 0.05,
  trunk: 0.17,
  head: [0.3, 0.42],
  breath: [0.83, 0.05],
  /** Now and then he nearly goes over and catches himself: about every so many seconds, how far (radians). */
  lapse: [2.35, 0.2],
};

/** RISE's times, counted to its end at `length`: coiled, the left foot ahead, driven up, thrown open. */
export const RISE = {
  length: 2,
  coil: [0.02, 0.5],
  step: [0.5, 0.82],
  drive: [0.74, 1.36],
  back: [1.08, 1.4],
  open: [1.42, 1.72],
  /** The katana's point leaves the floor. */
  off: [1.06, 1.44],
  /** After an execution: the seconds the blow takes to put him on the floor, he lies, he pushes himself up until. */
  floored: [0.19, 0.42, 0.92],
  /** His rise then, held back while he lies and all the quicker after: [his clock, RISE's]. */
  warp: [
    [0, 0],
    [0.88, 0.5],
    [1.46, 1.38],
    [1.6, 1.57],
    [2, 2],
  ],
  /** What his hips go round as he falls: the left knee on the floor (x, y). */
  pivot: [-0.2, 0.09],
  /** How he bounces off it, metres. */
  bounce: 0.05,
};

/** The execution's victim, in ticks round its two blows (EXECUTE.KNEEL, EXEC.TICKS). */
export const EXECUTED = {
  /** His killer's katana aims so much lower (radians) for the first cut, at a man on his knees: ticks in from, to, out from, to. */
  aim: [0.36, 10, 24, 46, 58],
  /** He turns to his killer over so many ticks, and lifts his head to him. */
  turn: 14,
};

/** Seconds a scene takes to come in over the pose he was in, and the plain stance over the last one. */
export const BLEND: Record<number, number> = {
  [ACT.KNEEL]: 0.13,
  [ACT.BROKEN]: 0.16,
  [ACT.RISE]: 0.18,
  [ACT.HOVER]: 0.55,
  [ACT.ORBS]: 0.32,
  [ACT.CAST]: 0.2,
  [ACT.SINK]: 0.14,
  [ACT.GATHER]: 0.36,
  [ACT.WINDUP]: 0.06,
  [ACT.HEAVY]: 0.03,
  [ACT.REST]: 0.06,
  [ACT.AIM]: 0.06,
  [ACT.CHARGE]: 0.12,
};
export const [IN, OUT] = [0.16, 0.32];

/** How much lower than a standing man's his wounds are on his knees, metres (soldier/animate.ts's blood). */
export const SUNK = 0.36;
