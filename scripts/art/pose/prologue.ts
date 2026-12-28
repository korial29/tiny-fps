// The bodies of the conquest's prologue (the user, 2026-12-28: "faire des phrases de présentation et
// bienvenue sur les 3 mentor", "introduire le jeu du dictateur"): the Dictator cradling the model of
// his planet (scripts/art/conquest/game_*.py), the Terran officer at parade rest and the marines standing
// by behind him (welcome_*.py). node scripts/art/pose/dump.mjs prologue <folder>.
import './dictator'; // his smaller collar
import type { Stage } from './stage';

export const PROLOGUE: Record<string, Stage> = {
  // Seated, bent a little over his planet, a hand open under each side of it, the palms up and in.
  cradle: {
    rank: 1,
    boss: true,
    hips: [0, 0.58, -0.08],
    pelvis: [0, 3, 0],
    spine: [0, -3, 0],
    chest: [2, -4, 1],
    neck: [0, -8, 0],
    head: [2, -8, -1],
    feet: [
      { at: [-0.17, 0.17, 0.42], turn: [12, 0], knee: [-0.3, 0.4, 1] },
      { at: [0.19, 0.17, 0.36], turn: [-14, 0], knee: [0.35, 0.4, 1] },
    ],
    left: {
      at: [-0.19, 0.75, 0.37],
      thumb: [-0.25, 0.35, 0.9],
      elbow: [-0.9, -0.3, -0.3],
      fingers: [0.95, 0.1, 0.25],
    },
    right: {
      at: [0.19, 0.76, 0.36],
      thumb: [0.25, 0.35, 0.9],
      elbow: [0.9, -0.3, -0.3],
      fingers: [-0.95, 0.1, 0.25],
    },
    curls: [0.3, 0.38],
  },
  // Upright, his weight on both feet a shoulder apart, his fists one in the other behind his belt.
  officer: {
    hips: [0.01, 0.96, 0],
    pelvis: [0, 0, 0],
    spine: [0, 1, 1],
    chest: [0, 4, -1],
    neck: [0, -4, 0],
    head: [0, 0, 0],
    feet: [
      { at: [-0.2, 0.06, 0.02], turn: [14, 0], knee: [-0.25, 0, 1] },
      { at: [0.21, 0.06, -0.02], turn: [-16, 0], knee: [0.25, 0, 1] },
    ],
    left: { at: [-0.05, 1.02, -0.24], thumb: [0.3, 1, 0], elbow: [-1, 0, -0.6] },
    right: { at: [0.05, 1.05, -0.24], thumb: [-0.3, 1, 0], elbow: [1, 0, -0.6] },
  },
  // Standing by in the rank behind him, helmet on.
  guard: {
    rank: 10,
    hips: [0.01, 0.96, 0],
    pelvis: [0, 0, 0],
    spine: [0, 1, 1],
    chest: [0, 4, -1],
    neck: [0, -4, 0],
    head: [0, 0, 0],
    feet: [
      { at: [-0.2, 0.06, 0.02], turn: [14, 0], knee: [-0.25, 0, 1] },
      { at: [0.21, 0.06, -0.02], turn: [-16, 0], knee: [0.25, 0, 1] },
    ],
    left: { at: [-0.05, 1.02, -0.24], thumb: [0.3, 1, 0], elbow: [-1, 0, -0.6] },
    right: { at: [0.05, 1.05, -0.24], thumb: [-0.3, 1, 0], elbow: [1, 0, -0.6] },
  },
};
