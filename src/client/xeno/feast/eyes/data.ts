// The numbers of the xeno's glory kill seen from its own eyes (eyes.ts): seconds, or ticks of its lock
// and on past the kill (GLORY_TICKS). Places are [across, ahead, up], metres, on the way to its prey.
import { GLORY_TICKS as KILL } from '../../../../shared/constants/health';
import type { Spurt, Track } from '../../../glory/types';
import type { Vec3 } from '../../../mesh';
import { JOINT as J } from '../../../rig';

export const EYES = {
  /** Seconds from the player's own view into the kill's, over the first half of its dash. */
  IN: 0.2,
  /** Seconds the view stays with it after the kill, and those back to the player's aim: he has it by 1.2 s. */
  HOLD: 0.72,
  OUT: 0.45,
  /** A lock let go of before the kill, or put down in it: seconds back to the player's own view. */
  CUT: 0.15,
  /** A boss is not down with the lock: over with more ticks than this left of it, it was let go of. */
  LATE: 6,
  /** Seconds after the kill the kill camera is kept away from him: the frag's word comes a little after the lock's end. */
  KEPT: 3,
} as const;

/** The middle of the prey's head from its joint, in its own axes, and his face's before it. */
export const SKULL: Vec3 = [0, 0.11, -0.02];
export const FACE: Vec3 = [0, 0.09, -0.06];

/** The eye before it is on him: over its own feet, down in its coil as the others see it, then up at him. */
export const COILED: Track = [
  [0, [0, 0, 1.55]],
  [8, [0.02, 0.05, 1.46]],
  [16, [0.05, 0.08, 1.3]],
  [22, [0.03, 0.1, 1.38]],
  [32, [0, 0.16, 1.62]],
];
/** The ticks it leaves its feet for him over. */
export const LEAPT = [16, 34] as const;
/**
 * The eye off his face, once on him: never still, never twice as far; back for the bite, at him, and
 * off as he falls from it. The lens stays 0.3 m off the middle of his head: its near plane's corners
 * are 0.17 m out.
 */
export const HUNG: Track = [
  [18, [0, -0.62, 0.04]],
  [33, [0.02, -0.47, 0.05]],
  [40, [-0.03, -0.45, 0.08]],
  [51, [0.05, -0.52, 0.05]],
  [63, [-0.04, -0.45, 0.09]],
  [72, [-0.05, -0.51, 0.04]],
  [87, [0.05, -0.44, 0.08]],
  [98, [0.02, -0.48, 0.08]],
  [110, [-0.03, -0.66, 0.17]],
  [117, [0, -0.39, 0.06], true],
  [KILL, [0.01, -0.38, 0.05]],
  [KILL + 9, [0.02, -0.5, 0.16]],
  [KILL + 26, [-0.04, -0.66, 0.2]],
  [KILL + 48, [-0.1, -0.74, 0.12]],
];
/** What it looks at, under his face: his shoulders in its claws come up into the picture. Then his neck, once his head is gone. */
export const UNDER: Track = [
  [16, [0, 0, -0.02]],
  [34, [0, 0, -0.105]],
  [100, [0, 0, -0.095]],
  [112, [0, 0, -0.07]],
  [KILL, [0, 0, -0.085]],
];
/** From his face to his chest as he goes down headless. */
export const DOWN = [KILL, KILL + 21] as const;

/** His flailing arms and his gun put the eye aside: from how near, how much of it, at most (metres), and how far past his wrist his fist and gun go. */
export const DODGE = { from: 0.42, k: 0.7, most: 0.13, fist: 0.24 } as const;
/** Seconds the eye and the look take after his head, which he throws about. */
export const LAG = { eye: 0.09, look: 0.075 } as const;
/** How far the pulls and shoves (wrestle.ts) take the eye: across, down and off him, metres; and roll it, degrees. */
export const ROCK = { side: 0.035, down: 0.02, off: 0.035, roll: 3.6 } as const;
/** A slow wander of the eye (metres) and of the look (degrees), and its chewing's tremor (degrees). */
export const LOOSE = { eye: 0.012, look: 0.9, roll: 1.2, chew: 0.5 } as const;
/** The teeth in him, then his head gone, through the view: tick, ticks it rings, beats, [yaw, pitch, roll, lens] degrees. */
export const KNOCKS = [
  { at: 116, over: 14, beats: 1.4, throw: [1.6, -2.4, 3, -3] },
  { at: KILL, over: 22, beats: 1.6, throw: [-1.4, 2.6, -3.4, 4] },
] as const;
/** The lens through the kill, degrees over the player's own: a little closer on the wind-up, wide on the strike. */
export const LENS: Track = [
  [0, [0]],
  [34, [0]],
  [108, [-3]],
  [117, [3], true],
  [KILL + 30, [0]],
];

/** Its neck's root from its eye: behind it and under it. */
export const NAPE = [0.17, 0.2] as const;
/** Its wrists in the view when they hold nothing, [across (out), ahead, up]: open at the edges, then low out of the way. */
export const OPEN: Track = [
  [0, [0.3, 0.48, -0.2]],
  [9, [0.36, 0.44, -0.24]],
  [18, [0.43, 0.46, -0.1]],
  [27, [0.36, 0.52, 0.02]],
  [KILL, [0.33, 0.46, -0.2]],
  [KILL + 20, [0.4, 0.44, -0.24]],
  [KILL + 44, [0.34, 0.46, -0.27]],
];
/** Its wrists on his shoulders, from their joints: out, toward it, and up; the claws over them, turned in and dug down (degrees), and how much of that its wrists leave to the forearms' own line. */
export const GRIP = { at: [0.05, 0.07, 0.085], in: 14, down: 34, wrist: 0.5 } as const;
/** What its trunk gives to a hand short of him: radians of turn a metre short, at most; and metres it goes ahead, at most. */
export const TWIST = { per: 3, most: 0.55, ahead: 0.12 } as const;
/** The same on a boss, wider than a man. */
export const TWIST_BOSS = 0.42;
/** The ticks its feet leave him over, hopping off. */
export const LOOSED = [KILL - 1, KILL + 8] as const;
/** How much of the look's turn from him its body follows, its hands off him. */
export const TURNS = 0.85;
/** How far each hand is on him: the left first, each off him once to get a better hold. */
export const HOLD: readonly [Track, Track] = [
  [
    [21, [0]],
    [30, [1], true],
    [58, [1]],
    [63, [0.62]],
    [67, [1], true],
    [KILL + 4, [1]],
    [KILL + 17, [0]],
  ],
  [
    [25, [0]],
    [35, [1], true],
    [77, [1]],
    [83, [0.55]],
    [87, [1], true],
    [KILL + 1, [1]],
    [KILL + 12, [0]],
  ],
];
/** Its claws, left and right: 0 open to 1 closed. */
export const CURLS: Track = [
  [0, [0.42, 0.36]],
  [16, [0.12, 0.08]],
  [27, [0.1, 0.06]],
  [34, [0.5, 0.42]],
  [62, [0.36, 0.55]],
  [68, [0.58, 0.5]],
  [82, [0.5, 0.36]],
  [88, [0.56, 0.62]],
  [108, [0.5, 0.52]],
  [118, [0.72, 0.68]],
  [KILL + 14, [0.24, 0.3]],
  [KILL + 44, [0.42, 0.36]],
];

/** The tick his gun leaves his hand at, for his killer's eyes alone. */
export const DROPS = 24;
/** How much of his arms goes to its flanks there, left then right: in on the leap, out of step, his own again as he falls. */
export const PUSHING: Track = [
  [20, [0, 0]],
  [27, [0.35, 1]],
  [33, [1, 1]],
  [KILL + 2, [1, 1]],
  [KILL + 16, [0, 0]],
];
/** His wrists from his shoulders, left then right [out, toward it, up]; the way of his elbows [out, up]; how straight his wrists go. */
export const PUSH = {
  at: [
    [0.12, 0.3, -0.37],
    [0.16, 0.27, -0.4],
  ],
  pole: [0.8, -0.6],
  wrist: 0.7,
} as const;
/** His hands' curls, left then right: spread on it, then slack once he is dead. */
export const SPREAD: Track = [
  [DROPS, [0.3, 0.45]],
  [36, [0.18, 0.22]],
  [70, [0.32, 0.15]],
  [96, [0.2, 0.34]],
  [KILL, [0.24, 0.3]],
  [KILL + 20, [0.45, 0.4]],
];

/** His blood as its killer sees it, over the drops the others see: at the bite, his head bursting at the lens, his neck after. */
export const SPURTS: readonly Spurt[] = [
  {
    ...{ at: 116, over: 5, drops: 16, scatter: 0.9 },
    joint: J.HEAD,
    path: [
      [-0.05, -0.08, 0.05],
      [0.06, -0.08, 0.1],
    ],
    way: [0, -0.5, 0.5],
    near: [0.25, 0.55],
  },
  {
    ...{ at: KILL, over: 1, drops: 44, scatter: 1.6 },
    joint: J.HEAD,
    path: [
      [-0.09, -0.02, 0],
      [0.08, 0.02, 0.17],
    ],
    way: [0, -1.5, 0.5],
    near: [0.25, 0.75],
  },
  {
    ...{ at: KILL, over: 2, drops: 46, scatter: 1.3 },
    joint: J.HEAD,
    path: [
      [-0.08, 0.02, 0.19],
      [0.1, -0.04, 0.03],
    ],
    way: [0.2, -1.2, 0.9],
    near: [0.2, 0.6],
  },
  {
    ...{ at: KILL + 5, over: 34, drops: 44, scatter: 0.5 },
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [0, 0, 0.06],
    ],
    way: [0, -0.35, 1.5],
    near: [0.2, 0.5],
  },
];

/** A boss's, who keeps his head: at the bite, and torn out of him with the teeth. */
export const BOSS_SPURTS: readonly Spurt[] = [
  { ...SPURTS[0], drops: 26 },
  {
    ...{ at: KILL - 1, over: 4, drops: 48, scatter: 1.1 },
    joint: J.HEAD,
    path: [
      [-0.06, -0.06, 0.02],
      [0.07, -0.08, -0.04],
    ],
    way: [0.3, -1, 0.5],
    near: [0.2, 0.5],
  },
];

/** The Dreadnought's front is no face: watched from farther off (Drawn.size), and higher up it, for its eye to be in the picture, metres. */
export const PROW = { size: 1.35, up: 0.2 } as const;
