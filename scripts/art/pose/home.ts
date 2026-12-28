// The fighters at home, before the Dictator takes them (the user, 2026-12-28: "Montre les terrans, krigare
// et hyoko sur leur planete avant la téléportation"): the bodies of scripts/art/conquest/home_*.py.
//   node scripts/art/pose/dump.mjs home <folder>
import type { Stage } from './stage';

export const HOME: Record<string, Stage> = {
  // Bare-headed, on his way to the ship, his back to us: he has stopped in mid step to look over his
  // left shoulder at the city he leaves, the rifle low in his right hand.
  leaving: {
    rank: 1,
    hips: [0.05, 0.935, 0],
    pelvis: [18, -2, 4],
    spine: [34, 1, 1],
    chest: [52, 2, -3],
    neck: [84, 4, -2],
    head: [115, 5, -2],
    blades: [
      [2, -8],
      [3, 4],
    ],
    feet: [
      { at: [-0.13, 0.085, -0.24], turn: [22, -16], knee: [-0.2, 0, 1], toes: 16 },
      { at: [0.13, 0.06, 0.16], turn: [-8, 0], knee: [0.15, 0, 1] },
    ],
    rifle: {
      butt: [0.1, -0.36, -0.14],
      way: [0.3, -0.62, 0.8],
      side: [0.9, 0.2, -0.3],
      elbow: [0.6, 0, -1],
    },
    left: { at: [-0.4, 0.86, 0.02], thumb: [0.25, -0.2, 1], elbow: [-0.7, 0, -1] },
  },
  // The first the light finds: bald, his feet drawn apart on the ring, his head bowed to it, the rifle
  // forgotten along his thigh, the other arm held off his side.
  omen: {
    rank: 1,
    hips: [0.03, 0.925, -0.05],
    pelvis: [4, -3, -3],
    spine: [2, -9, 0],
    chest: [-3, -15, 3],
    neck: [6, -27, 2],
    head: [12, -35, 3],
    blades: [
      [5, 8],
      [2, 2],
    ],
    feet: [
      { at: [-0.2, 0.06, 0.16], turn: [20, 0], knee: [-0.3, 0, 1] },
      { at: [0.17, 0.06, -0.12], turn: [-28, 0], knee: [0.35, 0, 1] },
    ],
    rifle: {
      butt: [0.1, -0.34, -0.1],
      way: [0.28, -0.7, 0.62],
      side: [0.9, 0.2, -0.3],
      elbow: [0.7, 0, -1],
    },
    left: { at: [-0.58, 0.95, 0.06], thumb: [0.1, 0.3, 1], elbow: [-0.3, -0.7, -0.9] },
    anger: 1,
  },
  // Helmet on, ready to board: square on his feet, the rifle across his chest, his eyes on the one the light found.
  ready: {
    rank: 2,
    hips: [-0.03, 0.94, 0],
    pelvis: [-6, -1, 3],
    spine: [-4, -2, 0],
    chest: [-8, -3, -3],
    neck: [8, -4, 0],
    head: [22, -5, 2],
    blades: [
      [2, 10],
      [4, 6],
    ],
    feet: [
      { at: [-0.16, 0.06, 0.1], turn: [18, 0], knee: [-0.25, 0, 1] },
      { at: [0.2, 0.06, -0.08], turn: [-30, 0], knee: [0.35, 0, 1] },
    ],
    rifle: {
      butt: [0.06, -0.4, 0.12],
      way: [-0.92, 0.42, 0.24],
      side: [0.25, 0.05, 1],
      elbow: [0.9, -0.6, -0.6],
    },
    left: { fore: [-0.7, -1, 0] },
  },
};
