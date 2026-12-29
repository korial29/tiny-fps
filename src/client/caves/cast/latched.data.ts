// `latched` (docs/CAVES.md "Scenes") as numbers: on the ledge over the chasm, 25 m from him, a marine backs away firing at a
// crawler, which leaps, climbs him leg, back and head; he fights it, dies, lies there, and starts to rise a zombie. Side on to him,
// and big, for that distance. Seconds from the scene's start, metres and radians; yaw 0 faces -z, he is off to +x.
import { TAKEN } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { JOINT as J } from '../../rig';
import type { Key } from './track';

/** The beats. The latch lasts the lock's 2 s (GLORY_TICKS), the rise RISE: the rules' own. */
export const T = {
  /** It leaps, has his shin, is on his head. */
  leap: 2.4,
  grab: 2.72,
  latch: 4.35,
  /** His weapon goes out of his hands. */
  drop: 2.82,
  dead: 6.35,
  /** From then on he is the room's own zombie (shared/caves/data.ts TAKEN), drawn here until the page has it. */
  rise: TAKEN.rise / TICK_HZ,
};

/** The man: x, y, z, yaw, pitch. He gives ground, a step up the ledge's lip, then staggers under it, turned round to the chasm. */
export const MAN: readonly Key[] = [
  [0, -17.45, 4, 20.72, 0.16, -0.02],
  [0.35, -17.46, 4, 20.78, 0.1, -0.03],
  [0.8, -17.3, 4.2, 21.5, -0.1, -0.05],
  [1.15, -17.27, 4.25, 21.62, 0.02, -0.1],
  [1.35, -17.28, 4.25, 21.65, 0.1, -0.08],
  [1.85, -16.92, 4.25, 22.4, -0.12, -0.12],
  [2.1, -16.86, 4.25, 22.54, 0, -0.16],
  [2.42, -16.66, 4.25, 22.9, 0.08, -0.14],
  // Off the step at x -17: on it his feet would be on two floors as he falls.
  [2.72, -16.56, 4.25, 23.12, -0.08, -0.12],
  [3.0, -16.5, 4.25, 23.36, -0.5, -0.1],
  [3.32, -16.68, 4.25, 23.34, -1.05, -0.05],
  [3.5, -16.7, 4.25, 23.24, -0.95, 0],
  [3.98, -16.5, 4.25, 23.05, -0.6, 0.05],
  [4.15, -16.54, 4.25, 23.1, -0.78, 0],
  [4.35, -16.5, 4.25, 23.1, -1, 0],
];

/** His shots: two short bursts and a long one that no longer aims, the last as it has him. */
export const SHOTS = [
  0.12, 0.25, 0.4, 0.83, 0.95, 1.1, 1.24, 1.66, 1.77, 1.9, 2.0, 2.13, 2.25, 2.36, 2.66, 2.79,
];
/** How far off it his shots go, and what a bolt does: metres a second. */
export const BOLT = { off: 0.55, reach: 14 };

/** The crawler on the ground, out of the passage: x, y, z. It dodges as it comes. */
export const RUN: readonly Key[] = [
  [0.35, -17.2, 4, 11.2],
  [0.8, -18.1, 4, 13.6],
  [1.25, -18.7, 4, 16.3],
  [1.6, -17.9, 4, 18],
  [1.95, -17.5, 4, 19.1],
  // It gathers itself.
  [2.25, -17.3, 4.05, 20.1],
  [2.4, -17.25, 4.1, 20.5],
];
/** The top of its leap over the straight way, and where it lands on him: as CLIMB's start. */
export const LEAP = 0.34;

/**
 * Up him: how far, 0 at his shin to 1 over his crown (WAY). It slips back as he strikes at it, and clings between his shoulders as he
 * throws himself about.
 */
export const CLIMB: readonly Key[] = [
  [2.72, 0],
  [2.95, 0.2],
  [3.08, 0.17],
  [3.3, 0.42],
  [3.42, 0.5],
  [3.62, 0.68],
  [3.8, 0.71],
  [3.92, 0.69],
  [4.12, 0.9],
  [4.35, 1],
];

/** In the scenes' ticks from the grab: his back, [tick, curl (rounded), side (to his left)]. */
export const BACK: [number, number, number, boolean?][] = [
  [0, 0, 0],
  [5, -0.2, 0.1, true],
  [15, 0.8, -0.18],
  [23, 0.55, -0.14],
  [29, 0.75, -0.24],
  [38, -0.38, 0.22],
  [49, -0.16, -0.3],
  [60, -0.42, 0.28],
  [70, -0.05, -0.2],
  [80, 0.45, 0.16],
  [92, 0.1, -0.08],
  [104, 0, 0],
];
/** His shoulders turned on his hips (to his left), his head's pitch, turn and tilt. */
export const TWIST: readonly Key[] = [
  [0, 0, 0, 0, 0],
  [6, 0.15, -0.35, -0.2, 0.1],
  [16, -0.28, -0.5, -0.45, -0.1],
  [30, -0.25, -0.45, -0.4, 0.1],
  [40, 0.4, 0.3, 0.55, -0.25],
  [50, -0.5, 0.15, -0.7, 0.2],
  [61, 0.45, 0.38, 0.5, -0.3],
  [72, -0.35, 0.05, -0.5, 0.3],
  [82, 0.2, -0.3, 0.25, -0.15],
  [98, 0, 0, 0, 0],
];
/**
 * His hands off his chest's middle, [tick, out, ahead, up] with `out` to that hand's own side: the right beats at it on his leg, both
 * reach behind his back for it, then claw at his neck and his head.
 */
export const HANDS: Record<'right' | 'left', readonly Key[]> = {
  right: [
    [10, 0.2, 0.42, -0.2],
    [16, 0.24, 0.26, -0.46],
    [20, 0.36, 0.38, -0.22],
    [25, 0.22, 0.24, -0.45],
    [29, 0.4, 0.32, -0.12],
    [40, 0.24, 0.16, 0.36],
    [47, 0.13, 0.02, 0.3],
    [54, 0.32, 0.18, 0.42],
    [62, 0.15, 0.05, 0.32],
    [72, 0.26, 0.2, 0.42],
    [82, 0.18, 0.17, 0.36],
    [100, 0.12, 0.2, 0.3],
  ],
  left: [
    [10, 0.12, 0.44, -0.12],
    [18, 0.56, 0.2, 0.06],
    [27, 0.5, 0.3, 0.02],
    [36, 0.5, 0.16, 0],
    [43, 0.3, 0.2, 0.2],
    [51, 0.24, 0.16, 0.36],
    [63, 0.42, 0.26, 0.26],
    [75, 0.19, 0.13, 0.34],
    [84, 0.2, 0.2, 0.36],
    [100, 0.12, 0.2, 0.3],
  ],
};
/** The elbows: out, ahead and up, when a hand is low and when it is over his shoulders. */
export const ELBOWS = { low: [0.5, -0.9, 0], high: [0.6, 0.6, -0.6] };
/** The leg it has, kicked out and shaken: [tick, across, ahead, up], the foot from where it stands. */
export const KICK: readonly Key[] = [
  [2, 0, 0, 0],
  [8, 0.1, 0.12, 0.26],
  [12, 0.05, -0.05, 0.08],
  [19, 0.18, 0.24, 0.34],
  [22, 0.1, 0.05, 0.2],
  [31, 0, 0, 0],
  [36, 0, 0, 0],
  [44, 0.08, 0.1, 0.1],
  [57, 0, 0, 0],
];
/** His hand's bend back off his forearm as it grabs, and how much more it works: [least, most], radians. */
export const WRIST = [-0.15, 0.3];
/** His shoulders up with his hands: radians a metre of a hand's height, how late (ticks), and their own wander. */
export const SHRUG = { lift: 0.5, lag: 3, live: 0.09 };
/** While he fires: how much his back and his shoulders work, radians, and his hips' way, metres. */
export const TENSE = { back: 0.08, twist: 0.06, hips: 0.035, head: 0.07, hand: -0.2 };
/** How the pose comes in, his arms once the weapon is gone, and how it goes into the latch's own (struggle.ts): from, to, in ticks. */
export const BLEND = { in: [0, 7], arms: [6, 15], out: [96, 112] };
/**
 * Blind under it: how his trunk is thrown, [tick from the latch, curl (rounded), side (to his left), twist], radians in all; over his
 * loins and his chest, [joint, share, how late]; each throw weaker, until his knees give (struggle.ts BUCKLE). Then their own wander,
 * each shoulder's and the toes'.
 */
export const REEL = {
  throws: [
    [0, 0, 0, 0],
    [9, -0.4, 0.16, 0.25],
    [21, 0.5, -0.3, -0.35],
    [30, 0.28, -0.4, -0.05],
    [41, -0.36, 0.34, 0.32],
    [55, 0.42, 0.1, -0.15],
    [64, -0.05, -0.32, 0.28],
    [77, -0.18, 0.16, -0.08],
    [92, 0, 0, 0],
  ] as Key[],
  trunk: [
    [J.SPINE, 0.55, 0],
    [J.CHEST, 0.45, 2],
  ],
  in: [0, 8],
  out: [74, 96],
  live: 0.05,
  shoulder: 0.09,
  toe: 0.16,
  // The latch's own bends his ankles further than they go as he steps and kneels: [tick, left, right], and his left wrist, let off.
  eased: [
    [0, 0, 0, 0],
    [7, -0.18, 0, -0.2],
    [11, -0.2, 0, -0.1],
    [15, -0.08, 0, 0],
    [24, -0.12, 0, 0],
    [40, 0, 0, 0],
    [57, -0.2, 0, 0],
    [66, -0.2, 0, 0],
    [80, 0, 0, 0],
    [96, 0, -0.1, 0],
    [106, 0, -0.55, 0],
    [119, 0, -0.6, 0],
  ] as Key[],
};
/** How much he shakes on top, radians, and his hips' way, metres. */
export const LIVE = { back: 0.09, twist: 0.12, head: 0.12, hips: 0.045, hands: 0.035 };

/**
 * Up his body: from which joint to which and how far along, then off it to his right, behind him and up, and how its back faces there
 * (right, behind, up).
 */
export const WAY: readonly [
  from: number,
  to: number,
  along: number,
  off: [number, number, number],
  back: [number, number, number],
][] = [
  [J.SHIN_R, J.FOOT_R, 0.35, [0.1, 0.03, 0], [1, 0.1, 0.1]],
  [J.THIGH_R, J.SHIN_R, 0.4, [0.13, 0.05, 0], [1, 0.45, 0]],
  [J.PELVIS, J.SPINE, 0.3, [0.1, 0.17, 0], [0.45, 1, 0]],
  [J.CHEST, J.NECK, 0.15, [-0.03, 0.2, 0], [-0.1, 1, 0.1]],
  [J.NECK, J.HEAD, 0.5, [0.04, 0.17, 0.05], [0.05, 1, 0.35]],
  [J.HEAD, J.HEAD, 0, [0, -0.03, 0.28], [0, 0.15, 1]],
];

/** His weapon, dropped: thrown at (x, y, z) metres a second, turning so fast about an axis, over the ledge's lip. */
export const FALLING = { v: [2.7, 1.5, 0.5], spin: 7, axis: [0.5, 0.3, 0.8], to: -5.5 };

/**
 * His eyes on it from 25 m away, where the marine is 25 pixels high on a full screen: the lens closes on him (degrees) while he
 * looks that way, all of it within the first angle and none past the second (radians), from when to when it comes and goes
 * (seconds), and lets go as he runs (m/s).
 */
export const GAZE = {
  fov: -40,
  within: [0.24, 0.5],
  in: [0.3, 1.5],
  out: [10.1, 11],
  speed: [3, 6],
};
/**
 * The torch on his chest, what finds him in the dark from the lookout: metres ahead of him and up, how far it carries, its
 * colour, how bright it is by the second: the crawler over it, then its cells going as he lies there.
 */
export const TORCH = {
  at: [0.42, 1.3],
  range: 5,
  color: [2.9, 2.25, 1.35],
  power: [
    [0, 1],
    [2.7, 1],
    [3.15, 1.15],
    [3.55, 0.35],
    [3.85, 0.3],
    [4.3, 1.1],
    [6.35, 0.95],
    [6.7, 0.55],
    [9.5, 0.4],
    [11, 0],
  ] as readonly Key[],
};
