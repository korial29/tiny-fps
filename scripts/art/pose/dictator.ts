// The Dictator seated for the pictures that show him on his throne (scripts/art/conquest/dictator_hd.py;
// the user, 2026-12-23: "en profiter pour rendre le dictateur plus réaliste, réduire un peu son col
// aussi"): the game's own body in his robes, so his shoulders, arms and lap are a man's. His throne,
// his face and his long beard are the picture's.
import { BELT, COLLAR, STOLE } from '../../../src/client/dictator/data';
import type { Stage } from './stage';

// The picture's collar: one band close round the back of his neck, 1.6 times his head's width and no
// higher than his eyes (the user asked for it smaller; the review of 2026-12-23 gave the measures).
Object.assign(COLLAR, {
  top: 1.665,
  drop: 0.1,
  r0: [0.128, 0.14],
  r1: [0.142, 0.155],
  ray: 0,
  flute: 0,
  thick: 0.014,
});
// The sun on his chest under the end of the long beard: the middle beam leaves it.
STOLE.medal[0] = 1.27;
// A smaller buckle: it shows between his knees.
Object.assign(BELT, { sun: 0.028, rays: 0.04 });

export const DICTATOR: Record<string, Stage> = {
  // Upright and at ease, his forearms along the armrests, a fist closed on the end of each,
  // his feet on the throne's step so that his lap shows over the balcony.
  throne: {
    rank: 1,
    boss: true,
    hips: [0, 0.58, -0.08],
    pelvis: [0, 5, 0],
    spine: [0, 3, 0],
    chest: [2, 1, 1],
    neck: [0, -8, 0],
    head: [2, -8, -1],
    feet: [
      { at: [-0.17, 0.17, 0.42], turn: [12, 0], knee: [-0.3, 0.4, 1] },
      { at: [0.19, 0.17, 0.36], turn: [-14, 0], knee: [0.35, 0.4, 1] },
    ],
    left: { at: [-0.375, 0.78, 0.26], thumb: [1, 0.1, 0.15], elbow: [-0.6, -0.5, -0.6] },
    right: { at: [0.375, 0.78, 0.26], thumb: [-1, 0.1, 0.15], elbow: [0.6, -0.5, -0.6] },
  },
  // Slumped to his left, his cheek on that fist, the other loose on its armrest.
  bored: {
    rank: 1,
    boss: true,
    hips: [-0.05, 0.57, -0.02],
    pelvis: [0, 10, 6],
    spine: [0, 0, -7],
    chest: [4, -8, -16],
    neck: [-6, -10, -15],
    head: [-10, -8, -19],
    feet: [
      { at: [-0.18, 0.17, 0.5], turn: [16, 0], knee: [-0.4, 0.4, 1] },
      { at: [0.2, 0.17, 0.3], turn: [-14, 0], knee: [0.35, 0.4, 1] },
    ],
    left: { at: [-0.375, 0.78, 0.26], thumb: [1, 0.1, 0.15], elbow: [-0.6, -0.5, -0.6] },
    right: { at: [0.185, 1.16, 0.13], thumb: [-0.6, 0.5, -0.6], elbow: [0.5, -1, 0.1] },
  },
};
