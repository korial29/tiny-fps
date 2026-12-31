// The crossbow's motion as numbers (the user, 2026-12-31): its magazine swapped by the left hand in
// sight, its string and its bolt, its kick. Its moments are its own (STEPS). Apart from the model's (../data.ts): the own arms read them
// before the ninja's code is loaded. Shares of the reload and metres unless said.
import type { Steps } from '../../../gun/data/reload';
import type { Vec3 } from '../../../mesh';

/**
 * The reload's beats, on its sounds (../sounds.ts RELOAD; the user, 2026-12-31): the magazine unlatched
 * at 0.35 s of the 1.5 and out of its well at 0.47; the new one's front edge hooked at 0.87, home at
 * 0.95; the string at the lock and the bolt lit at 1.2 s (HAUL, RELIT). Between them: the old one let
 * go; the hand at the pouch, out of it with the new one.
 */
export const STEPS: Steps & { pulled: number } = {
  slide: 0.233,
  pulled: 0.313,
  release: 0.38,
  off: 0.38,
  atPouch: 0.425,
  taken: 0.44,
  brought: 0.58,
  home: 0.636,
};
/** Rocked out, its top slips `slip` down out of the well over the last `clear`; rocked in by `shut` but for `short` radians, pushed home from there. */
export const ROCK = { slip: 0.045, clear: 0.045, shut: 0.618, short: 0.07 };

/**
 * The crossbow in first person from the aim, as body/data/rifle.ts RIFLE_KEYS: the share; metres
 * right, up, ahead; degrees its nose turns right and up, its top leans right. A little inward, its
 * top leant out so that the magazine under it faces the left hand, the scope and the bow in sight
 * throughout (the user, 2026-12-31: on the rifle's way the bow left the screen).
 */
export const VIEW_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.045, 0.002, -0.006, -0.002, 1, -1.2, -2],
  [0.1, -0.008, 0.026, -0.007, -3.5, 4.5, 9],
  [0.16, -0.021, 0.056, -0.012, -7.5, 9, 21],
  // Steadied as the hand closes on the magazine; its foot pulled ahead draws the crossbow with it and lifts its nose; free, it drops back, lighter.
  [0.215, -0.024, 0.051, -0.011, -8.5, 8, 23],
  [0.24, -0.026, 0.046, -0.014, -9.2, 7, 24.5],
  [0.288, -0.029, 0.041, 0.004, -10.5, 11, 27],
  [0.322, -0.018, 0.071, -0.016, -6.5, 8, 18.5],
  [0.358, -0.021, 0.061, -0.013, -8, 10.5, 22],
  // Held up on the right hand alone, it sags and drifts.
  [0.41, -0.015, 0.055, -0.011, -6, 8.5, 19],
  [0.475, -0.02, 0.049, -0.01, -8.5, 9.5, 23],
  // Tipped to meet the new one, nudged up as its front edge hooks; its foot rocked back pushes the nose down.
  [0.545, -0.026, 0.05, -0.011, -9.8, 9.5, 26.5],
  [0.584, -0.023, 0.062, -0.006, -8.2, 12, 23.5],
  [0.618, -0.026, 0.051, -0.017, -9.5, 7, 25],
  // Slapped: knocked up and over, back past where it was, and settled.
  [0.64, -0.025, 0.054, -0.012, -9, 9, 24],
  [0.66, -0.012, 0.087, -0.022, -4, 17.5, 14],
  [0.697, -0.02, 0.046, -0.008, -7.5, 6, 20],
  // The string hauled back draws it ahead a little, its catch at the lock knocks it back.
  [0.737, -0.016, 0.046, 0.002, -6, 5, 15],
  [0.785, -0.012, 0.034, 0.007, -4.5, 2.5, 11],
  [0.812, -0.007, 0.036, -0.018, -3, 7.5, 5],
  [0.86, -0.004, 0.011, -0.004, -0.5, 0.5, 2],
  [0.912, 0.001, -0.005, 0.002, 0.8, -1.4, -3],
  [0.958, 0.0005, 0.0015, 0, -0.3, 0.6, 0.8],
  [1, 0, 0, 0, 0, 0, 0],
];

/**
 * The same seen by others (soldier/carry.ts, as CRADLE and CRADLE_KEYS): it stays in the shoulder, its nose
 * up and across to the left along `nose` (his right, up, ahead), its top leant out by `roll`. The
 * beats: how far up it is, its nose thrown up (tangent), the chest turned to the right (radians), the
 * butt raised (metres), how far over it leans, the butt pushed ahead (metres), the elbow (unused).
 */
export const CRADLE = { nose: [-0.1, 0.12, 0.99] as Vec3, roll: 0.5, square: 0.3 };
export const CRADLE_KEYS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0.071, -0.05, -0.02, 0.03, -0.004, -0.06, 0.004, 0],
  [0.142, 0.55, 0.02, 0.01, 0.006, 0.45, 0.01, 0],
  [0.23, 1.02, 0.01, -0.04, 0.012, 0.92, 0.014, 0],
  [0.285, 0.97, 0.05, -0.1, -0.004, 1.1, 0.022, 0],
  [0.324, 1.05, -0.03, -0.04, 0.012, 0.86, 0.006, 0],
  [0.385, 0.97, 0.03, 0.06, 0.004, 1.02, 0.01, 0],
  [0.454, 1.04, 0.05, 0.1, 0.007, 0.9, 0.013, 0],
  [0.545, 1, 0, -0.03, 0, 1.12, 0.011, 0],
  [0.584, 1, 0.06, -0.07, 0.009, 1, 0.016, 0],
  [0.618, 0.98, -0.04, -0.02, 0.001, 1.08, 0.003, 0],
  [0.64, 1, 0, -0.03, 0.002, 1.04, 0.008, 0],
  [0.66, 0.92, 0.17, 0.04, 0.02, 0.7, -0.012, 0],
  [0.7, 0.85, -0.01, -0.01, 0.003, 0.86, 0.01, 0],
  [0.745, 0.62, 0.04, 0.02, 0.005, 0.6, 0.02, 0],
  [0.81, 0.24, 0.05, 0.045, 0.006, 0.2, -0.012, 0],
  [0.898, -0.03, -0.02, -0.01, -0.003, -0.07, 0.004, 0],
  [0.956, 0.01, 0.004, 0.004, 0, 0.02, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0],
];

/**
 * His body through it, seen by others: [share, the head down, to its left, tipped to the left, the pelvis
 * to the left, tipped to the left, bowed] in degrees. He looks down at the well, up at the foe as his hand
 * is at the belt, down again; the hips give to the left hand's side, late after the head.
 */
export const BODY_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.113, 3, 2, 1, 0.4, -0.2, 0.1],
  [0.236, 13, 8, 4, 1.4, 0.5, 0.8],
  [0.3, 12, 9.5, 2, 2.9, 1.5, 0.7],
  [0.345, 8, 7, 0.5, 3.9, 1.9, 1.7],
  [0.405, 3, 3, -2, 4.3, 2.4, 2.1],
  [0.454, 5, 4, 0, 3.1, 1.9, 2.4],
  [0.532, 14, 9, 5, 1.4, 0.7, 1.3],
  [0.599, 12, 7, 4, 0.2, -0.3, 0.5],
  [0.65, 9, 5, 2, -0.8, -0.9, -0.4],
  [0.686, 11, 6, 4, 0.7, 0.2, 0.9],
  [0.782, 4, 1, -1, 0.9, 0.5, 0.2],
  [0.898, -1.4, -0.6, 0.5, -0.4, -0.3, -0.3],
  [1, 0, 0, 0, 0, 0, 0],
];

/**
 * The left hand. Off the fore stock and round onto the magazine's left flank over `off`, turning over
 * `turns` of that way, out to the left and down of the straight line by `round`; its hold's middle `hold`
 * in from the flank and `low` down the box of its mark, the thumb clear of the right hand. The old magazine goes on out of the well by `on`, then down past the left hip,
 * coming from `falls` of the end, to `away` of the pouch's mouth [out to the left, up, ahead], where it
 * is let go. The hand is `inside` of the mouth, dipping `dip`, as it takes the new one, which rises on a
 * curve by `rises`, and comes to the hinge from `under` it, `beside` it to the left. At the hip the
 * fingers run down and `reach` ahead. The hand is back on the fore stock over `gone`.
 */
export const HAND = {
  off: [0.015, 0.215],
  gone: [0.65, 0.84],
  /** Its fingers swept round about its palm and its thumb at the middle of that way (radians). */
  sweep: [0.15, -0.4],
  /** The hold's own arm and the reload's change over in this share of the reload, at the fore stock. */
  over: 0.08,
  turns: [0, 1],
  round: [0.05, 0.035],
  hold: 0.017,
  low: 0.01,
  on: 0.21,
  falls: [-0.14, 0.18, 0.35],
  away: [0.06, -0.01, 0.42],
  inside: [0.11, 0.01, 0.08],
  dip: 0.04,
  rises: [0.15, 0.08, 0.47],
  under: 0.28,
  beside: 0.18,
  reach: 0.08,
  /** How far turned to the hip it is as it takes the new one. */
  taken: 1.2,
};
/**
 * The wrist's own give on the way, never one with the forearm: [share, bent to the palm's side, rolled about
 * the fingers], degrees. It trails as the arm sets off and swings past as it stops; none with the magazine in the well.
 */
export const WRIST_KEYS = [
  [0, 0, 0],
  [0.07, -3, 4],
  [0.13, 9, -5],
  [0.185, -4, 2],
  [0.225, 0, 0],
  [0.3, 0, 0],
  [0.345, -13, 6],
  [0.385, 3, -1],
  [0.415, 6, -2],
  [0.445, -1, 3],
  [0.49, -11, 9],
  [0.535, 5, -3],
  [0.58, 0, 0],
  [0.65, 0, 0],
  [0.688, 8, -6],
  [0.735, -7, 3],
  [0.775, 2, -1],
  [0.84, 0, 0],
  [1, 0, 0],
];
/** How closed the hand is: [share, curl]: opening on its way, round the flank, open to let it go, round the new one, off it, on the fore stock. */
export const CURLS = [
  [0, 0.45],
  [0.06, 0.24],
  [0.14, 0.16],
  [0.2, 0.42],
  [0.233, 0.5],
  [0.375, 0.48],
  [0.4, 0.12],
  [0.42, 0.18],
  [0.44, 0.5],
  [0.62, 0.48],
  [0.65, 0.44],
  [0.685, 0.19],
  [0.74, 0.26],
  [0.8, 0.47],
  [0.85, 0.45],
  [1, 0.45],
];

/** How long after his hips each thigh gives under them, left and right, as a share of the reload: never as one piece. */
export const THIGHS = [0.012, 0.03];

/** The old magazine let go by the hip: its speed down and out to the left (metres a second), its spin (radians a second). */
export const TOSS = [1.3, 0.7, 5];

/**
 * The string through a shot, by the ticks since it: how far back it is, 0 at rest, 1 at the lock.
 * It snaps past its rest, hums there, and the crossbow hauls it back, slowing into the lock.
 */
export const STRING_KEYS = [
  [0, 0.12],
  [1, -0.09],
  [2, 0.06],
  [3, -0.03],
  [4, 0.02],
  [6, 0.42],
  [8, 0.88],
  [9, 1.02],
  [10, 1],
];
/** The next bolt lights on the rail from its tail over these ticks. */
export const LIT = [6.5, 10];
/** In a reload: the string let down and the bolt gone out as the magazine comes out, with bolts left in it; hauled back, and the new bolt lit, once it is in. */
export const DOWN = [0.24, 0.32];
export const OUT = [0.235, 0.29];
export const HAUL = [0.71, 0.795];
export const RELIT = [0.765, 0.805];
/** The string is built at this many places from rest to the lock (string.ts), and this many past its rest. */
export const PLACES = [32, 4];

/**
 * A bolt's kick in the own hands, by the ticks since it: over before the next, a little ahead of
 * where it was on its way. At its height `back` metres, `up` and `nose` (tangent) at most, `lean` radians of
 * roll and `side` (tangent) one way or the other: each bolt its own share, by its number.
 */
export const KICK_KEYS = [
  [0, 0.7],
  [1, 1],
  [2, 0.72],
  [4, 0.18],
  [6, -0.14],
  [8, -0.08],
  [10, 0.02],
  [12, 0],
];
export const KICK = { back: 0.024, up: 0.0035, nose: 0.02, lean: 0.03, side: 0.006, least: 0.72 };
/** Seen by others: the butt driven back (metres), the nose up (tangent), the chest turned back (radians). */
export const SHOVE = { back: 0.02, nose: 0.045, turn: 0.05 };

/** And his body under each bolt, degrees at its height: the hips tipped back and turned, the head nodded and turned aside; the thighs take
 * `legs` of it, left and right, the ankles press down by `ankles`, the left collarbone lifts by `collar`. */
export const ABSORB = {
  hips: [-1.1, 0.9],
  head: [-1.6, 1.2],
  legs: [0.8, 0.45],
  ankles: [-0.7, 1.9],
  collar: 1.8,
};

/** And how far his forearm's turn is ahead of his wrist's, `most` degrees, along the reload (two rates that never meet, radians a reload). */
export const LEAD = { most: 12, rate: [17.3, 29.1], at: 0.8 };

/** Seen by others, where his left elbow goes (his right, up, ahead) under the fore stock, on the magazine's flank and at the belt. */
export const ARM = {
  under: [-0.2, -1, -0.5] as Vec3,
  flank: [0.13, -0.65, 0.07] as Vec3,
  belt: [0.36, -0.34, -0.46] as Vec3,
};
