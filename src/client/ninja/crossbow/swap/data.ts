// The crossbow's motion as numbers (the user, 2026-12-31): its magazine swapped by the left hand in
// sight, its string and its bolt, its kick. Its moments are its own (STEPS). Apart from the model's (../data.ts): the own arms read them
// before the ninja's code is loaded. Shares of the reload and metres unless said.
import type { Steps } from '../../../gun/data/reload';
import type { Vec3 } from '../../../mesh';

/**
 * The reload's beats, on its sounds (the user, 2026-12-31): the battery unlatched at 0.36 s of the
 * 1.5, the new one seated by the slap at 0.96 s, the string at the lock and the bolt lit at 1.2 s
 * (HAUL, RELIT). Between them: all of the old one out of its well, thrown down; the hand at the pouch, out of it
 * with the new one, with it at the well's mouth.
 */
export const STEPS: Steps & { pulled: number } = {
  slide: 0.235,
  pulled: 0.295,
  release: 0.375,
  off: 0.375,
  atPouch: 0.41,
  taken: 0.43,
  brought: 0.54,
  home: 0.64,
};
/** How far down out of its well the battery is as the hand has it out, and brings it to the mouth; then pushed in by `pushed` but for `short`, which the slap drives home in the last `jump`. */
export const SLIDE = { out: 0.1, short: 0.012, pushed: 0.572, jump: 0.0104 };

/**
 * The crossbow in first person from the aim, as body/data/rifle.ts RIFLE_KEYS: the share; metres
 * right, up, ahead; degrees its nose turns right and up, its top leans right. A little inward, its
 * top leant out so that the battery under it faces the left hand, the scope and the bow in sight
 * throughout (the user, 2026-12-31: on the rifle's way the bow left the screen).
 */
export const VIEW_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.045, 0.002, -0.006, -0.002, 1, -1.2, -2],
  [0.1, -0.008, 0.026, -0.007, -3.5, 4.5, 9],
  [0.16, -0.021, 0.056, -0.012, -7.5, 9, 21],
  // Steadied as the hand closes on the battery, then tugged down as it comes unlatched, and up again, lighter.
  [0.215, -0.024, 0.051, -0.011, -8.5, 8, 23],
  [0.262, -0.03, 0.036, -0.008, -10.5, 5, 26],
  [0.3, -0.018, 0.074, -0.015, -6, 13.5, 18.5],
  [0.345, -0.021, 0.062, -0.014, -8, 10, 22],
  // Held up on the right hand alone, it sags and drifts.
  [0.41, -0.015, 0.055, -0.011, -6, 8.5, 19],
  [0.475, -0.02, 0.049, -0.01, -8.5, 9.5, 23],
  // Met by the new one, which lifts it as it goes in; eased down as the palm draws back.
  [0.535, -0.027, 0.051, -0.012, -10, 8, 26],
  [0.572, -0.023, 0.065, -0.014, -8, 11.5, 23],
  [0.612, -0.026, 0.052, -0.012, -9.5, 8, 25],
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
  [0.235, 1.02, 0.02, -0.04, 0.012, 0.92, 0.014, 0],
  [0.277, 0.96, -0.08, -0.1, -0.006, 1.1, 0.006, 0],
  [0.311, 1.05, 0.08, -0.04, 0.012, 0.86, 0.016, 0],
  [0.382, 0.97, 0.02, 0.06, 0.004, 1.02, 0.01, 0],
  [0.454, 1.04, 0.05, 0.1, 0.007, 0.9, 0.013, 0],
  [0.54, 1, -0.01, -0.03, 0, 1.12, 0.008, 0],
  [0.572, 1, 0.05, -0.07, 0.009, 1, 0.012, 0],
  [0.612, 0.98, -0.02, -0.02, 0.001, 1.08, 0.006, 0],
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
  [0.249, 13, 8, 4, 1.6, 0.6, 0.9],
  [0.319, 11, 9, 2, 3.4, 1.7, 1.2],
  [0.396, 3, 3, -2, 4.3, 2.4, 2.1],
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
 * The left hand. Off the fore stock and back along it to the battery over `off`, round it as it
 * holds the stock: palm up, the thumb ahead, the fingers up its right flank, the middle of its fist
 * `hold` above the battery's foot. The battery comes down out of its well, then in the hand
 * down past the left hip, on a curve that goes on `on` along the well and ends [out to the left, up, ahead] of
 * the pouch's mouth (`away`), where it is let go. At the pouch the fist is `inside` over the mouth,
 * dipping `dip`. The new one rises from there on a curve by `rise` over the mouth, out to the left
 * by `out`, and up to the well from `under` down it; both curves go round the chest by `ahead`, the elbow with room to swing. Its palm turns up (0) from facing the
 * hip (1). The slap: the palm draws `tap` down. The hand is back on the fore stock over `gone`.
 */
export const HAND = {
  off: [0.02, 0.165],
  gone: [0.663, 0.8],
  /** The hold's own arm and the reload's change over in this share of the reload, at the fore stock; between it and the battery the hand sinks by `sink`. */
  over: 0.05,
  sink: 0.03,
  hold: 0.022,
  on: 0.1,
  away: [0.16, 0.16, 0.2],
  inside: 0.05,
  dip: 0.045,
  rise: 0.2,
  out: 0.14,
  under: 0.17,
  ahead: 0.2,
  tap: 0.075,
  draw: [0.572, 0.612],
  strike: 0.028,
  sharp: 3,
  /** How square to the hip the palm is as it throws the old one, and at the pouch. */
  thrown: 0.7,
  hip: 1,
};
/** How closed the hand is: [share, curl]: sliding back, round the battery, open to let it go, round the new one, flat to slap it. */
export const CURLS = [
  [0, 0.45],
  [0.06, 0.24],
  [0.13, 0.22],
  [0.19, 0.5],
  [0.235, 0.55],
  [0.355, 0.52],
  [0.385, 0.12],
  [0.41, 0.2],
  [0.43, 0.53],
  [0.562, 0.5],
  [0.595, 0.1],
  [0.65, 0.07],
  [0.71, 0.2],
  [0.785, 0.47],
  [0.85, 0.45],
  [1, 0.45],
];

/** How long after his hips each thigh gives under them, left and right, as a share of the reload: never as one piece. */
export const THIGHS = [0.012, 0.03];

/** The old battery let go by the hip: its speed down and out to the left (metres a second), its spin (radians a second). */
export const TOSS = [1.3, 0.7, 5];

/**
 * The string through a shot, by the ticks since it: how far back it is, 0 at rest, 1 at the lock.
 * It snaps past its rest, hums there, and the battery hauls it back, slowing into the lock.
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
/** In a reload: the string let down and the bolt gone out as the battery comes out, with bolts left in it; hauled back, and the new bolt lit, once it is in. */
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

/**
 * Seen by others, where his left elbow goes (his right, up, ahead) under the crossbow and at the belt,
 * and how much less the battery slants across the palm there.
 */
export const ARM = {
  under: [-0.2, -1, -0.5] as Vec3,
  belt: [-1, 0.15, -0.55] as Vec3,
  square: 1.5,
};
