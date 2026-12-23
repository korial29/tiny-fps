// The Hyōkō intro's three ninjas (scripts/art/conquest/hyoko_hd.py; the user, 2026-12-23: "refaire les 3
// versions, corriger ce qui ne va pas, améliorer les postures et réalisme"): the clan's stillness, each
// with his weapon already on the Dictator.
import { ROLE } from '../../../src/shared/kit';
import type { Stage } from './stage';

const role = ROLE.NINJA;

export const HYOKO: Record<string, Stage> = {
  // On the ledge that came with him: both feet flat and wide, side-on, the string at his cheek.
  bow: {
    role,
    hips: [0, 0.86, 0],
    pelvis: [-20, 0, 0],
    spine: [-10, 2, 0],
    chest: [-4, 4, 0],
    neck: [0, 8, 0],
    head: [0, 14, 0],
    feet: [
      { at: [-0.1, 0.06, 0.34], turn: [-25, 0], knee: [0, 0, 1] },
      { at: [0.12, 0.06, -0.34], turn: [-80, 0], knee: [0.7, 0, 0.5] },
    ],
    bow: { up: 17 },
  },
  // Landed low: the front foot flat, the other on its toes, a hand on the stone, the katana held back.
  crouch: {
    role,
    hips: [0.02, 0.47, -0.04],
    pelvis: [-6, -38, 0],
    spine: [-4, -52, 4],
    chest: [-10, -58, 6],
    neck: [0, -10, 0],
    head: [0, 26, 0],
    feet: [
      { at: [-0.17, 0.06, 0.2], turn: [8, 0], knee: [-0.5, 0.6, 1] },
      { at: [0.2, 0.15, -0.44], turn: [-14, -52], knee: [0.5, -0.1, 1], toes: 45 },
    ],
    left: { at: [-0.2, -0.01, 0.55], thumb: [0.6, 0, 1], elbow: [-0.7, 0.3, -0.6] },
    right: { at: [0.46, 0.72, -0.34], thumb: [0.25, 0.5, -1], elbow: [0.7, 0.6, -0.3] },
    katana: {},
  },
  // His circle of light behind him: a two-handed guard, his weight low between his feet, his eyes up.
  guard: {
    role,
    hips: [0.02, 0.83, -0.03],
    pelvis: [-14, -4, 0],
    spine: [-12, -6, 0],
    chest: [-10, -5, 0],
    neck: [-4, 6, 0],
    head: [0, 15, 0],
    feet: [
      { at: [0.16, 0.06, 0.42], turn: [-6, 0], knee: [0.2, 0, 1] },
      { at: [-0.2, 0.08, -0.36], turn: [34, -8], knee: [-0.5, 0, 1], toes: 8 },
    ],
    right: { at: [0.06, 1.06, 0.4], thumb: [-0.06, 0.62, 0.78], elbow: [0.7, -0.8, -0.2] },
    katana: { both: [-0.7, -0.8, -0.2] },
    anger: 1,
  },
};
