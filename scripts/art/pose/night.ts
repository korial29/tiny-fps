// The bodies of the infiltration's briefing (scripts/art/conquest/night.py; the user, 2026-12-28: "il faudrait
// faire un assaut sur sa base fortifiée, s'infiltrer... ça se passe de nuit dans le calme"): the lone marine down
// on a knee behind his rock, his rifle low, and the few of the fort: a guard on his round, a sentry, the officer.
// The hero's breath is a second pose of the same body, for the picture's animation.
import { ROLE } from '../../../src/shared/kit';
import type { Stage } from './stage';

const HERO: Stage = {
  rank: 9,
  hips: [0, 0.44, -0.12],
  pelvis: [4, -16, 2],
  spine: [0, -26, 1],
  chest: [-4, -30, 2],
  neck: [-10, -14, 0],
  head: [-16, 2, -3],
  feet: [
    { at: [-0.17, 0.06, 0.34], turn: [6, 0], knee: [-0.3, 0.7, 1] },
    { at: [0.17, 0.13, -0.42], turn: [-8, -52], knee: [0.2, -0.5, 1], toes: 50 },
  ],
  rifle: {
    butt: [-0.03, -0.1, 0.06],
    way: [-0.12, -0.62, 1],
    side: [1, 0.1, 0.18],
    elbow: [0.7, -1, -0.5],
  },
  left: { fore: [-0.6, -1, 0.1] },
};

// The Krigare's hunter behind the same rock (the coordinator's brief, 2026-12-28), as calm: down on the same knee, heavier
// and lower, his near fist on the ground before him, his far forearm over the knee that is up.
const HUNTER: Stage = {
  role: ROLE.HUNTER,
  hips: [0, 0.45, -0.12],
  pelvis: [2, -24, 2],
  spine: [0, -36, 1],
  chest: [-6, -42, 3],
  neck: [-16, -22, 0],
  head: [-30, 0, -3],
  feet: [
    { at: [-0.19, 0.06, 0.34], turn: [8, 0], knee: [-0.35, 0.7, 1] },
    { at: [0.18, 0.13, -0.42], turn: [-8, -52], knee: [0.25, -0.5, 1], toes: 50 },
  ],
  left: { at: [-0.12, 0.6, 0.46], thumb: [0.6, 0.7, 0.2], elbow: [-1, -0.2, -0.2] },
  right: { at: [0.25, 0.47, 0.5], thumb: [-0.8, 0.5, 0.2], elbow: [0.8, -0.6, -0.4] },
  flaps: 0.62,
};

// The Hyoko's ninja, the lightest of the three: his near hand on the ground, the other over his knee, a long straight
// blade sheathed across his back and a short one at his belt.
const NINJA: Stage = {
  role: ROLE.NINJA,
  hips: [0, 0.42, -0.12],
  pelvis: [4, -20, 2],
  spine: [0, -30, 1],
  chest: [-6, -34, 3],
  neck: [-18, -16, 0],
  head: [-36, 2, -3],
  feet: [
    { at: [-0.17, 0.06, 0.34], turn: [6, 0], knee: [-0.3, 0.7, 1] },
    { at: [0.17, 0.13, -0.42], turn: [-8, -52], knee: [0.2, -0.5, 1], toes: 50 },
  ],
  left: { at: [-0.1, 0.57, 0.42], thumb: [0.7, 0.6, 0.2], elbow: [-1, -0.3, -0.2] },
  right: { at: [0.2, 0.45, 0.46], thumb: [-0.8, 0.5, 0.2], elbow: [0.7, -0.7, -0.4] },
  sheaths: [
    { from: [0.24, 1.09, 0.01], to: [-0.17, 0.4, -0.33], grip: 0.24, half: 0.021 },
    { from: [0.25, 0.56, 0.08], to: [0.25, 0.27, -0.42], grip: 0.16, half: 0.019 },
  ],
};

/** The same body breathing in, as the marine does: the ribs open, the shoulders a finger higher. */
const breathing = (g: Stage, up: number, blades: Stage['blades']): Stage => ({
  ...g,
  hips: [g.hips[0], g.hips[1] + 0.003, g.hips[2]],
  spine: [g.spine[0], g.spine[1] + 1, g.spine[2]],
  chest: [g.chest[0], g.chest[1] + 1.8, g.chest[2]],
  neck: [g.neck[0], g.neck[1] - 0.5, g.neck[2]],
  blades,
  sheaths: g.sheaths?.map(x => ({ ...x, from: [x.from[0], x.from[1] + up, x.from[2] - up / 2] })),
});

// On his round, mid-stride, the rifle across his body.
const GUARD: Stage = {
  rank: 9,
  hips: [0, 0.94, 0],
  pelvis: [-5, -2, 1],
  spine: [0, -3, 0],
  chest: [6, -3, 0],
  neck: [0, 2, 0],
  head: [8, 0, 0],
  feet: [
    { at: [-0.1, 0.09, 0.32], turn: [4, 14], knee: [-0.05, 0.2, 1] },
    { at: [0.1, 0.12, -0.34], turn: [-5, -28], knee: [0.05, 0.2, 1], toes: 25 },
  ],
  rifle: {
    butt: [0, -0.14, 0.05],
    way: [-0.75, -0.45, 1],
    side: [1, 0, 0.6],
    elbow: [0.7, -1, -0.3],
  },
  left: { fore: [-0.6, -1, 0.1] },
};

/** The strides of his round (the coordinator's brief, 2026-12-28: "guard walking his round"): one step of each foot in so many poses. */
const STRIDE = 8;
/** How far his feet go ahead of him and behind, and how high one lifts as it comes forward, metres. */
const STEP = { ahead: 0.32, behind: -0.34, lift: 0.13 };

/** The guard's walk, `guard` its first pose, and `halt`: stood at an end of his round, his weight on one leg. */
const round = (): Record<string, Stage> => {
  const foot = (t: number, side: number): Stage['feet'][number] => {
    const { ahead, behind, lift } = STEP;
    const x = 0.1 * side;
    const knee = [0.05 * side, 0.2, 1] as const;
    if (t < 0.5) {
      // Down: the heel first, then flat, then up on the toes as it leaves.
      const k = t * 2;
      const up = k < 0.25 ? 14 - 56 * k : k > 0.7 ? -28 * ((k - 0.7) / 0.3) : 0;
      return {
        at: [
          x,
          0.06 + (k < 0.25 ? 0.03 : k > 0.7 ? 0.06 * ((k - 0.7) / 0.3) : 0),
          ahead + (behind - ahead) * k,
        ],
        turn: [-4 * side, up],
        knee,
        toes: k > 0.7 ? 25 * ((k - 0.7) / 0.3) : 0,
      };
    }
    const k = t * 2 - 1;
    return {
      at: [
        x,
        0.09 + lift * Math.sin(Math.PI * k) * (1 - 0.35 * k),
        behind + (ahead - behind) * (k * k * (3 - 2 * k)),
      ],
      turn: [-4 * side, -28 + 42 * k],
      knee,
      toes: 0,
    };
  };
  const poses: Record<string, Stage> = { guard: GUARD };
  for (let i = 1; i < STRIDE; i++) {
    const t = i / STRIDE;
    const swing = Math.cos(2 * Math.PI * t);
    poses[`guard-${i}`] = {
      ...GUARD,
      // Highest over the leg that carries him.
      hips: [0.015 * Math.sin(2 * Math.PI * t), 0.955 - 0.015 * Math.cos(4 * Math.PI * t), 0],
      pelvis: [-5 * swing, -2, 1.5 * Math.sin(2 * Math.PI * t)],
      chest: [6 * swing, -3, 0],
      feet: [foot(t, -1), foot((t + 0.5) % 1, 1)],
    };
  }
  poses.halt = {
    ...GUARD,
    hips: [0.03, 0.95, 0],
    pelvis: [0, -1, 3],
    chest: [0, -3, -2],
    head: [4, -3, 0],
    feet: [
      { at: [-0.15, 0.06, 0.07], turn: [14, 0], knee: [-0.2, 0.2, 1] },
      { at: [0.12, 0.06, -0.05], turn: [-14, 0], knee: [0.2, 0.2, 1] },
    ],
  };
  return poses;
};

export const NIGHT: Record<string, Stage> = {
  hero: HERO,
  // Breathing in: the ribs open, the shoulders a finger higher, the head all but still.
  breath: {
    ...HERO,
    hips: [0, 0.443, -0.12],
    spine: [0, -25, 1],
    chest: [-4, -28.2, 2],
    neck: [-10, -14.5, 0],
    blades: [
      [2.5, 0],
      [3.2, 0],
    ],
  },
  hunter: HUNTER,
  'hunter-breath': breathing(HUNTER, 0, [
    [3, 0],
    [3.6, 0],
  ]),
  ninja: NINJA,
  'ninja-breath': breathing(NINJA, 0.012, [
    [2.2, 0],
    [3, 0],
  ]),
  ...round(),
  sentry: {
    rank: 9,
    hips: [0, 0.96, 0],
    pelvis: [6, 0, 2],
    spine: [0, -2, -2],
    chest: [-5, -3, 0],
    neck: [0, -2, 0],
    head: [10, -4, 0],
    feet: [
      { at: [-0.15, 0.06, 0.08], turn: [14, 0], knee: [-0.2, 0.2, 1] },
      { at: [0.15, 0.06, -0.06], turn: [-16, 0], knee: [0.2, 0.2, 1] },
    ],
    rifle: {
      butt: [0, -0.12, 0.05],
      way: [-0.5, -0.3, 1],
      side: [1, 0, 0.5],
      elbow: [0.7, -1, -0.3],
    },
    left: { fore: [-0.6, -1, 0.1] },
  },
  // The target: upright at his window, his hands closed one over the other behind his back.
  officer: {
    rank: 1,
    hips: [0, 0.97, 0],
    pelvis: [0, 1, 1],
    spine: [0, 1, 0],
    chest: [4, 3, 0],
    neck: [0, -2, 0],
    head: [14, -3, 0],
    feet: [
      { at: [-0.12, 0.06, 0.03], turn: [12, 0], knee: [-0.2, 0.2, 1] },
      { at: [0.12, 0.06, -0.03], turn: [-12, 0], knee: [0.2, 0.2, 1] },
    ],
    left: { at: [-0.03, 0.93, -0.2], thumb: [1, 0.2, 0], elbow: [-1, 0.1, -0.5] },
    right: { at: [0.06, 0.98, -0.22], thumb: [-1, 0.2, 0], elbow: [1, 0.1, -0.5] },
  },
};
