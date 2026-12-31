// How the marine bears his sabre of light and his shield when he is not striking (rows.ts Posture).
import type { Posture } from '../rows';

/** The flat of the blade is turned a little to whoever is ahead, in all of them: edge on it is a line of light. */
export const READY: Posture = {
  hips: [-0.01, -0.04, -0.01],
  pelvis: [-14, 3, 0],
  spine: [-4, 4, 0],
  chest: [-4, 3, 1],
  head: [0, 1, 2],
  grip: [0.28, -0.28, 0.22],
  blade: [-0.28, 0.86, 0.42],
  edge: [-0.62, -0.15, 0.75],
  elbowR: [0.8, -1, -0.35],
  wrist: [-0.04, -0.03, 0.28],
  faces: [-0.3, 0.2, 0.95],
  elbowL: [-1, -0.9, -0.1],
  footL: [-0.01, 0.08, 0, 0, 0],
  footR: [0.02, -0.08, 0, -16, 0],
};
export const RUN: Posture = {
  ...READY,
  hips: [0, 0, 0],
  pelvis: [-3, 3, 0],
  spine: [-1, 3, 0],
  chest: [-2, 2, 0],
  head: [0, 0, 0],
  grip: [0.29, -0.25, 0.2],
  blade: [-0.32, 0.74, 0.5],
  edge: [-0.41, -0.4, 0.79],
  wrist: [-0.08, -0.05, 0.25],
  faces: [-0.5, 0.2, 0.85],
  footL: [0, 0, 0, 0, 0],
  footR: [0, 0, 0, 0, 0],
  elbowR: [0.78, -0.96, -0.51],
  elbowL: [-1, -0.9, -0.2],
};
/** Behind the shield: its arm across him, the sabre drawn back by the hip, its point at the foe. */
export const GUARD: Posture = {
  hips: [-0.02, -0.1, 0.03],
  pelvis: [-24, 4, 0],
  spine: [-5, 7, 0],
  chest: [-5, 5, 2],
  head: [0, 3, 3],
  grip: [0.31, -0.3, -0.01],
  blade: [-0.12, 0.39, 0.83],
  edge: [-0.6, -0.71, -0],
  elbowR: [0.63, 0.34, -0.98],
  wrist: [0.02, 0.07, 0.36],
  faces: [0, 0.05, 1],
  elbowL: [-1, -0.2, 0.5],
  footL: [-0.02, 0.16, 0, 9, 0],
  footR: [0.02, -0.16, 0, -20, 0],
};

/**
 * His own eyes' arms, from the eye; the trunk and the legs are the others'. The right hand low, out of his view, the blade alone
 * rising into it; the left forearm bent across his chest, tucked in, whence the guard only lifts it (the user, 2026-12-31: "hand
 * lower, and left arm closer to the torso, in a guard posture").
 */
export type Arms = Pick<
  Posture,
  'grip' | 'blade' | 'edge' | 'elbowR' | 'wrist' | 'faces' | 'elbowL'
>;
export const READY_OWN: Arms = {
  grip: [0.308, -0.459, 0.359],
  blade: [-0.156, 0.837, 0.398],
  edge: [-0.094, -1.388, 0.677],
  elbowR: [1.203, -0.605, -0.629],
  wrist: [-0.06, -0.34, 0.3],
  faces: [-0.3, 0.35, 0.9],
  elbowL: [-1, -0.9, -0.1],
};
export const RUN_OWN: Arms = {
  ...READY_OWN,
  grip: [0.331, -0.473, 0.333],
  blade: [-0.14, 0.847, 0.443],
  wrist: [-0.09, -0.36, 0.3],
  edge: [-0.383, -1.184, 0.967],
  elbowR: [1.391, -0.689, -0.51],
  faces: [-0.4, 0.35, 0.85],
  elbowL: [-1, -0.9, -0.2],
};
export const GUARD_OWN: Arms = {
  grip: [0.345, -0.456, 0.192],
  blade: [-0.276, 0.4, 1.051],
  edge: [-0.131, -2.394, 0.998],
  elbowR: [1.035, -0.044, -1.391],
  wrist: [-0.02, -0.255, 0.385],
  faces: [-0.07, 0.18, 1.05],
  elbowL: [-0.97, 0.05, 0.9],
};
