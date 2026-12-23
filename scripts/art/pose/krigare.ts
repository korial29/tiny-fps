// The Krigare intro's three hunters (scripts/art/conquest/krigare_hd.py; the user, 2026-12-23: "refaire
// les 3 versions, corriger ce qui ne va pas, améliorer les postures et réalisme"): upright and massive,
// never bent over like a rider (the user, 2026-12-22), each defying the throne.
import { ROLE } from '../../../src/shared/kit';
import type { Stage } from './stage';

const role = ROLE.HUNTER;

export const KRIGARE: Record<string, Stage> = {
  // The chief: his weight on the right leg, the chest open, his claws raised at the throne.
  chief: {
    role,
    hips: [0.06, 0.93, 0],
    pelvis: [12, 2, 4],
    spine: [8, 6, 0],
    chest: [4, 11, -5],
    neck: [10, 7, 0],
    head: [22, 9, 0],
    blades: [
      [2, -6],
      [16, 4],
    ],
    feet: [
      { at: [-0.24, 0.06, 0.26], turn: [22, 0], knee: [-0.4, 0, 1] },
      { at: [0.13, 0.06, -0.08], turn: [-30, 0], knee: [0.35, 0, 1] },
    ],
    right: { at: [0.6, 1.76, 0.28], thumb: [-0.75, 0.1, 0.4], elbow: [1, -0.5, 0.1] },
    left: { at: [-0.5, 0.88, 0.12], thumb: [0.2, 0.2, 1], elbow: [-1, 0, -0.7] },
    anger: 1,
  },
  // Seen from behind: planted square, both arms thrown wide, his head back, roaring at him.
  roar: {
    role,
    hips: [0, 0.91, 0],
    pelvis: [6, 4, 0],
    spine: [2, 6, 0],
    chest: [-4, 9, 3],
    neck: [-4, 10, 0],
    head: [-6, 16, 0],
    blades: [
      [8, -8],
      [10, -10],
    ],
    feet: [
      { at: [-0.27, 0.06, 0.1], turn: [24, 0], knee: [-0.5, 0, 1] },
      { at: [0.26, 0.06, -0.06], turn: [-28, 0], knee: [0.5, 0, 1] },
    ],
    left: { at: [-0.62, 1.36, 0.24], thumb: [0.1, 0.6, 1], elbow: [-0.7, -1, -0.5] },
    right: { at: [0.62, 1.5, 0.24], thumb: [-0.1, 0.6, 1], elbow: [0.7, -1, -0.5] },
  },
  // Landing: low, the front foot flat, the left fist in the sand, the blades already thrust up at the throne.
  land: {
    role,
    hips: [-0.03, 0.45, -0.1],
    pelvis: [4, -26, 2],
    spine: [8, -40, 10],
    chest: [14, -44, 17],
    neck: [4, -10, 0],
    head: [4, 14, 0],
    feet: [
      { at: [-0.2, 0.15, -0.5], turn: [12, -52], knee: [-0.4, -0.2, 1], toes: 45 },
      { at: [0.24, 0.06, 0.32], turn: [-12, 0], knee: [0.6, 0.6, 1] },
    ],
    left: { at: [-0.32, 0.0, 0.34], thumb: [0.6, 0, 1], elbow: [-0.8, 0.3, -0.6] },
    right: { at: [0.5, 1.32, 0.56], thumb: [-1, 0.2, 0], elbow: [0.8, -1, -0.1] },
    anger: 1,
  },
};
