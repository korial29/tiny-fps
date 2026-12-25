// The Jarl's standing poses as numbers (stand.ts): metres from the point between his feet, -z ahead,
// +x his right; radians.
import type { Vec3 } from '../../mesh';

/** The turns (x, y, z) of his pelvis, spine, chest, neck and head: a mass leant forward, the eyes level. */
export const HUNCH: Vec3[] = [
  [-0.05, 0.06, 0],
  [-0.08, 0.03, 0],
  [-0.09, 0.04, 0],
  [-0.02, -0.08, 0],
  [0.2, -0.1, 0],
];
/** How far his hips come down (a man's metres). */
export const CROUCH = 0.012;
/** Each foot, right then left: where across and ahead, how far it points out. */
export const STANCE: [number, number, number][] = [
  [0.27, 0.12, -0.42],
  [-0.27, -0.14, 0.3],
];
/** The haft across him, its head up on his left: its middle, and the way to its head. */
export const AXE_AT: Vec3 = [0.06, 1.42, -0.42];
export const AXE_WAY: Vec3 = [-0.84, 0.6, -0.12];
/** Each hand on it, right then left: how far along, the way its elbow goes, how far the wrist gives. */
export const ON_HAFT: [number, Vec3, Vec3][] = [
  [-0.34, [1, -0.6, 0.5], [0, 0, 0]],
  [0.3, [-1, -0.8, 0.3], [0, 0, 0]],
];
/** Bare hands hanging ahead of him, open to grab: the wrist, the elbow's way, the way his thumb goes. */
export const HANGING: [Vec3, Vec3, Vec3][] = [
  [
    [0.6, 1.3, -0.3],
    [1, 0.1, 0.8],
    [-0.7, 0, -0.7],
  ],
  [
    [-0.58, 1.24, -0.22],
    [-1, 0.1, 0.8],
    [0.7, 0, -0.7],
  ],
];
/** The claws low and wide, one ahead. */
export const GUARD: [Vec3, Vec3, Vec3][] = [
  [
    [0.56, 1.5, -0.46],
    [1, -0.4, 0.6],
    [-0.8, 0.5, -0.1],
  ],
  [
    [-0.66, 1.26, -0.26],
    [-1, 0, 0.7],
    [0.8, 0.4, -0.3],
  ],
];
