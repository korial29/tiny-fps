// The hand's fingers and thumb as numbers (fingers.ts bends them): metres in the hand's space (x
// toward the thumb, y the back, z toward the fingers) and radians unless said.
import type { Vec3 } from '../../mesh';

/** The unit vector toward a wall on each SIDE, on the floor plane. */
export const TOWARD = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Finger thicknesses against FINGER_R, index to little: the little finger is thinner. */
export const THICK = [1, 1.02, 0.95, 0.82];
/** The xenomorph's, as the fingers were before the man's were reworked (2026-11-17): its hand was tuned on them. */
export const THICK_X = [1, 1, 0.96, 0.86];
export const LENGTH_X = [1, 1.1, 1, 0.82];
/** Finger lengths against 4 cm, index to little. */
export const LENGTH = [0.92, 1.08, 1, 0.8];
/**
 * The thumb's two segments when the palm carries the rifle's handguard: closed on its near side,
 * along it (the user, 2026-11-10); as directions before they are made unit (CUP in fingers.ts).
 */
export const CUP_TO: Vec3[] = [
  [0.7, -0.7, 0],
  [0.9, -0.4, 0.1],
];
/** The thumb's two bones swung out from the palm, in the hand's space: a hand spread wide (shape()'s `spread`). */
export const THUMB_WIDE: Vec3[] = [
  [1, -0.05, 0.08],
  [0.8, -0.4, 0.4],
];
/** The thumb's two segments open and in a fist, as directions in the hand (x toward the thumb). */
export const THUMB: [Vec3, Vec3][] = [
  [
    [0.55, -0.2, 0.8],
    [0.2, -0.75, 0.6],
  ],
  [
    [0.4, -0.1, 0.9],
    [-0.55, -0.5, 0.65],
  ],
];
/** The woman's hand to the man's, about the wrist (SCALE in skin.ts has her glove's). */
export const HAND_F = 0.92;
/** The xenomorph's hands against the man's, about the wrist (the user, 2026-12-09: normal hands; 1.3 before). */
export const CLAW_HAND = 1;

/** Sides around a finger (6 until the user, 2026-11-09: more detail on the hands). */
export const FINGER_SIDES = 10;

/** The xenomorph's fingers against a man's (the user, 2026-12-09: human fingers; 1.28 before, long). */
export const LANK = 1;
/**
 * The curl the xenomorph's fingers close to at most: 0.6 with its short nails (the user,
 * 2026-12-09: the hands closing naturally; 0.35 before, its long claws through its palm).
 */
export const RAKE = 0.6;
/**
 * How far each of the xenomorph's claws reaches past the root of its last phalanx, metres (the
 * user, 2026-12-09: short, very sharp nails, not claws; 0.042 before).
 */
export const CLAW_L = 0.03;
export const HUNTER_HAND: Vec3 = [0.36, 0.31, 0.21];
/** Where the back of the Hunter's right wrist faces, in the view, with the blades out: up and well over to the right. */
export const CLAW_ROLL: Vec3 = [0.8, 0.45, -0.4];

/**
 * A claw's rake in the own view, by its share of the swing: the striking hand (x out on its own
 * side, y up, z ahead, metres from the eye) raised high and out, then slashed down and across to
 * the other side, low and further out: up over the swing's first fifth, across by two fifths.
 */
export const [RAKE_UP, RAKE_DOWN]: Vec3[] = [
  // Wider since the user, 2026-11-28 (ampler moves): [0.38, 0.12, 0.4] and [-0.2, -0.2, 0.58] before.
  [0.44, 0.17, 0.4],
  [-0.28, -0.26, 0.58],
];

/** The Hunter's left hand in its guard while the blades are out (view space, mirrored): low left, ahead. */
export const GUARD: Vec3 = [0.3, -0.24, 0.44];
/**
 * The Hunter's left wrist with the shoulder cannon out (view space, mirrored): low on the left,
 * close, the arm bent toward the eye, the computer on the forearm facing up, the view above it
 * clear (the user, 2026-11-24, after a reference shot).
 */
export const COMPUTER: Vec3 = [0.065, -0.195, 0.435];
/** The right forearm and hand's line to the key (view space): in from the right, nearly level, a little ahead. */
export const POKE: Vec3 = [-0.95, 0.15, 0.25];
/** How much of a stride's sway the trunk and the shoulders lose with the cannon out. */
export const CANNON_STEADY = 0.8;
/** Where its elbow goes then (view space, mirrored): out to the left, down and back. */
export const COMPUTER_POLE: Vec3 = [1, -0.5, -0.6];
/** How closed that guard hand is: open, the fingers a little bent. */
export const GUARD_CURL = 0.15;
/** The guard hand thrown out ahead through a cut's wind-up, and pulled in to the belly on its strike. */
export const LUNGE_L: Vec3 = [0.36, -0.1, 0.62];
export const TUCK: Vec3 = [0.1, -0.24, 0.4];
/**
 * counter(): how long after the cut's strike, as a share of the cut, the left hand is in at the
 * belly, and from what share of the cut on it goes back to the guard.
 */
export const SNAP = 0.1;
export const UNTUCK = 0.75;
export const HUNTER_CLAW: Vec3 = [0.7, 0.61, 0.44];
/** A finger's half thickness at its root (11.2 mm until the fingers closed round a grip, 2026-11-09). */
export const FINGER_R = 0.01;
/** The lengths of a finger's three phalanges against `l`, the root one first. */
export const BONES = [1, 0.62, 0.42];
/** The ring of a finger from which on it is bare: the glove's fingers end 60 % along the middle phalanx. */
export const BARE = 10;
/** The rings of a finger a near runner's hand keeps past its root (hand()'s `lite`): the knuckle's bend, the glove's edge, the last bend, the tip. */
export const LITE = [7, 10, 14];

/** How far a joint's curve reaches along each bone (finger()'s `knee`): a wide, soft knuckle. */
export const KNEE = 0.6;
/** A spread hand's (the Hunter's disc, the user 2026-11-23): sharper joints. */
export const KNEE_SHARP = 0.25;

/** How much of a finger's half thickness a fist presses out of the inside of each of its joints. */
export const CREASE = 0.6;
/** A man's finger of FINGER_R, metres: the flesh under a phalanx, the head of a joint on its back, and what a joint adds to its half width. */
export const FLESH = 0.0014;
export const JOINT_HEAD = 0.0011;
export const JOINT_WIDE = 0.0007;
/** How far the head of a knuckle stands out of the back of the hand, metres: on a straight finger, and what a bend adds for each unit of 1 - cos of half of it. */
export const KNUCKLE = [0.001, 0.003];
/**
 * A skeleton's finger (finger()'s `bony` at 1): how much thinner its shafts are, and how much
 * flatter a man's finger is (its depth to its width) that a skeleton's is not.
 */
export const BONY_SHAFT = 0.34;
export const OVAL = 0.93;
export const OVAL_BONY = 0.07;
/** How deep the finger's root sinks into the palm, metres, and how much wider it flares there. */
export const ROOT_SINK = 0.012;
export const ROOT_FLARE = 1.35;
/**
 * The knuckle's two rings between the root and the first bone: how far along the bone's straight
 * part, how much they turn from the root's slant toward the bone, their thickness and how much of
 * the joint's head they show.
 */
export const KNUCKLE_RINGS = [
  [0.3, 0.7, 1.06, 0.8],
  [0.68, 2.6, 1.01, 0.4],
];
/** How much of the flesh under a phalanx a fist's crease presses away. */
export const CREASE_FLESH = 0.7;
/** How much a knuckle swells over its joint, and what a skeleton's adds. */
export const SWELL = 0.06;
export const SWELL_BONY = 0.18;
/** How far along the last bone the last bend reaches at most, against `knee`. */
export const LAST_KNEE = 0.5;
/** The second bend starts at least this far past the glove's edge, metres. */
export const PAST_EDGE = 0.003;
/** How much thinner a skeleton's finger leaves the palm (its root and knuckle rings). */
export const ROOT_THIN = 0.2;
/** The ring on the palm, against the finger's thickness. */
export const ROOT_RING = 1.1;
/**
 * The finger's taper from root to tip (the user, 2026-11-17: they were tubes), a human one: each
 * ring's thickness and what the taper takes off it. The first bone's root, the first bend's two
 * ends (and how much flatter across it), the glove's edge and the bare finger a hair (metres)
 * beyond it, the second bend's ends (its head's share), the last phalanx (a skeleton's thinner by
 * BONY_LAST), the tip's ring before the end and the one past it.
 */
export const ROOT_K = 1;
export const ROOT_TAPER = 0.04;
export const BEND1_A = 0.98;
export const BEND1_A_TAPER = 0.02;
export const BEND1_B = 0.95;
export const BEND1_B_TAPER = 0.05;
export const BEND1_FLAT = 0.22;
export const EDGE_K = 0.95;
export const EDGE_TAPER = 0.05;
export const BARE_K = 0.88;
export const BARE_TAPER = 0.05;
export const BARE_GAP = 0.003;
export const BEND2_A = 0.86;
export const BEND2_A_TAPER = 0.04;
export const BEND2_B = 0.84;
export const BEND2_B_TAPER = 0.07;
export const BEND2_HEAD = 0.6;
export const LAST_K = 0.82;
export const LAST_TAPER = 0.06;
export const BONY_LAST = 0.24;
/** The flesh under the glove's edge, the bare finger and the tip's pad, against PAD. */
export const PAD_EDGE = 0.8;
/** A skeleton's tip: this far short of the end of its bone (metres), this thick, thinner by this. */
export const BONY_TIP_IN = 0.001;
export const BONY_TIP = 0.7;
export const BONY_TIP_THIN = 0.4;
/** A man's round tip: its two rings' thickness. */
export const TIP_PAD = 0.72;
export const TIP_END = 0.46;
/** The rounded tip: how far before and past the end of the last bone its two rings are, and its point beyond, metres. */
export const TIP_IN = 0.003;
export const TIP_POINT = 0.006;
/** The fingers' fan across the hand, radians for each finger off the middle, on an open hand. */
export const FAN_OPEN = 0.08;

/**
 * The share of phalanges()' `hook` each joint takes: the knuckle (below 0, the first bone lifts,
 * the user 2026-11-23), the middle joint, the last.
 */
export const HOOK = [-0.04, 0.6, 0.44];
/** The share of phalanges()' extra `spread` each bone turns by: the first less, so its root does not kink. */
export const FAN = [0.35, 1, 1.1];
/** A spread hand's little finger fanned out only this share as far as the rule would: it went off too far to the right. */
export const LITTLE_IN = 0.55;
/** A spread hand's thumb mound, from its foot on the palm to the thumb's root, in this many steps (others 2). */
export const MOUND_RINGS = 4;

/** The curl of every grip, past which a hand closes into a fist (clench()), and how much further it is a full fist. */
export const GRIP_CURL = 0.9;
export const FIST_SPAN = 0.1;
/**
 * Each joint's bend up to a grip's curl, radians: at an open hand and what the curl adds, the
 * knuckle (the first bone off the line of the hand), the middle joint and the last.
 */
export const BEND_1 = 0.1;
export const BEND_1_CURL = 1.81;
export const BEND_2 = 0.08;
export const BEND_2_CURL = 1.74;
export const BEND_3 = 0.06;
export const BEND_3_CURL = 0.99;
/** A fist's joints, radians: the first bone off the line of the hand, the middle joint's bend and the last's. */
export const FIST_JOINTS = [1.62, 1.72, 1.3];
/** How far a fist's joints' curves reach along the bones (finger()'s `knee`): its phalanges straight, its corners square. */
export const KNEE_FIST = 0.5;

/** The knuckles' shell and the strap's buckle: near-black hard plastic. */
export const SHELL = [0.09, 0.09, 0.1];
/** The strap round the wrist (the user, 2026-11-14: finer): its width, and how far it stands out of the palm's ring. */
export const STRAP = { w: 0.009, k: 1.045 };
/** The marine's lit buttons on it, in place of the buckle (the user, 2026-11-14: no black box): across (toward the thumb), and colour. */
export const WRIST_LIGHTS: [number, number[]][] = [
  [0.0048, [0.25, 1, 0.4]],
  [0, [1, 0.65, 0.1]],
  [-0.0048, [0.2, 0.8, 1]],
];
