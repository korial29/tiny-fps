// The Terran intro's three soldiers (scripts/art/conquest/terran_hd.py; the user, 2026-12-23: "refaire
// les 3 versions, corriger ce qui ne va pas, améliorer les postures et réalisme"): torn from their ship,
// each lands in his own way, two of them already looking up at the Dictator, the third at the sand.
import type { Stage } from './stage';

export const TERRAN: Record<string, Stage> = {
  // The light still streaming off his back: braced over a bent front knee, the rifle shouldered, up at the throne.
  aim: {
    rank: 2,
    hips: [0.01, 0.85, 0.02],
    pelvis: [-32, -4, 0],
    spine: [-36, -13, 0],
    chest: [-42, -17, -4],
    neck: [-24, -52, -10],
    head: [-12, 12, -16],
    blades: [
      [4, 18],
      [10, 12],
    ],
    feet: [
      { at: [-0.12, 0.06, 0.4], turn: [-6, 0], knee: [-0.15, 0.1, 1] },
      { at: [0.17, 0.085, -0.42], turn: [-48, -14], knee: [0.5, 0, 1], toes: 14 },
    ],
    rifle: {
      butt: [-0.06, -0.03, 0.09],
      way: [0, 0.34, 1],
      side: [1, 0, 0],
      elbow: [0.9, -1, -0.1],
    },
    left: { fore: [-0.25, -1, -0.1] },
    anger: 1,
  },
  // Just set down on his feet, his weight on the right leg, the rifle low at his side, his head lifted to the throne.
  stand: {
    rank: 1,
    hips: [0.07, 0.935, 0],
    pelvis: [16, -2, 7],
    spine: [6, 2, 1],
    chest: [-12, 5, -7],
    neck: [-10, 8, -3],
    head: [-20, 30, 2],
    blades: [
      [13, -4],
      [9, -2],
    ],
    feet: [
      { at: [-0.23, 0.06, 0.24], turn: [30, 0], knee: [-0.5, 0, 1] },
      { at: [0.11, 0.06, -0.06], turn: [-26, 0], knee: [0.25, 0, 1] },
    ],
    rifle: {
      butt: [0.12, -0.34, -0.16],
      way: [0.62, -0.62, 0.45],
      side: [0.7, 0.2, -0.7],
      elbow: [0.6, 0, -1],
    },
    left: { at: [-0.36, 0.85, 0.12], thumb: [-0.45, 0.2, 1], elbow: [-0.8, 0, -1] },
  },
  // The first down, spent by it: on a bent knee, a fist in the sand, his head hanging in the line of his
  // back, his eyes on the ground before that fist; the rifle along the raised thigh, muzzle low, the
  // forearm on the knee (the user, 2026-12-23: "sa main avec son arme et sa tête relevée, il vaut mieux
  // qu'il regarde le sol"; before, he looked up, the rifle level at the end of a straight arm).
  land: {
    rank: 1,
    hips: [0.03, 0.51, -0.07],
    pelvis: [6, -40, 8],
    spine: [4, -63, 14],
    chest: [2, -73, 23],
    neck: [4, -70, 8],
    head: [6, -52, 4],
    blades: [
      [-10, 14],
      [4, -8],
    ],
    feet: [
      { at: [-0.13, 0.12, -0.5], turn: [4, -62], knee: [-0.1, -1, 0.5], toes: 55 },
      { at: [0.19, 0.06, 0.55], turn: [-10, 0], knee: [0.3, 1, 0.3] },
    ],
    rifle: {
      butt: [0.0, -0.23, -0.05],
      way: [-0.03, -0.38, 1],
      side: [1, 0, 0],
      elbow: [0.8, 0.3, -0.6],
    },
    left: { at: [-0.23, 0.02, 0.4], thumb: [0.3, 0, 1], elbow: [-0.6, 0.2, -1] },
    // The rig's forearm is one head long: a man's is a quarter more (the user, 2026-12-23: "cohérent avec un corps humain").
    propped: 0.05,
    anger: 1,
  },
};
