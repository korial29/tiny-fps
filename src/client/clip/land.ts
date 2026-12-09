// The landings of a big drop (the user, 2026-12-08: Mirror's Edge's), in seconds from the floor,
// radians and metres: the roll (MODE.ROLL) and the hard landing (MODE.HARD). Third person, rows
// as the jump's (data.ts LEAP_W): drop of the pelvis, lean forward, lean to the left, hip and knee
// flexion of the left then the right leg, shoulder and elbow flexion of the left then the right
// arm, both arms out, the pelvis forward and to the right, then the weights of the legs, the trunk
// and the arms. Each for a roll over the right shoulder, or the right hand on the floor; the other
// side is its mirror. The hips lead, then the chest, then the arms (lag).
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT, IN, BACK } = EASE;
const LAG = [0, 0.03, 0.03, 0, 0, 0, 0, 0.05, 0.06, 0.05, 0.06, 0.05, 0, 0, 0, 0, 0];

/**
 * The roll: the legs take the floor and the chest folds over them, both hands reach and plant
 * ahead; tucked tight, knees to the chest and the arms in, the body turns over (gait/land.ts: the
 * tumble, timed on EYE_ROLL's spin); it comes up on the left foot, the right leg already striding
 * and the arms swinging, and lets go into the run.
 */
export const ROLL_BODY: Clip = {
  at: [0, 0.1, 0.22, 0.36, 0.46, 0.56, 0.65],
  keys: [
    [-0.25, 0.8, 0, 1.15, 1.45, 1.1, 1.4, 1.3, 0.3, 1.3, 0.3, 0.2, 0, 0, 1, 1, 1],
    [-0.45, 1.75, -0.1, 1.7, 2.0, 1.6, 1.9, 1.75, 0.15, 1.7, 0.15, 0.25, -0.1, 0, 1, 1, 1],
    [-0.5, 1.7, 0, 2.2, 2.5, 1.65, 1.8, 1.0, 0.8, 1.2, 0.6, 0.3, -0.05, 0, 1, 1, 1],
    [-0.5, 1.6, 0, 2.2, 2.45, 1.5, 2.0, 0.9, 0.9, 1.3, 0.7, 0.3, -0.05, 0, 1, 1, 1],
    [-0.5, 1.4, 0, 1.45, 2.4, 1.15, 1.95, 0.5, 1.3, 1.0, 1.1, 0.2, 0, 0, 1, 1, 1],
    [-0.3, 0.85, 0, 0.95, 1.6, 1.0, 1.05, 0.1, 1.1, 0.9, 1.0, 0.2, 0, 0, 0.4, 1, 1],
    [-0.08, 0.35, 0, 0.6, 0.9, 0.3, 0.6, -0.2, 1.2, 0.5, 1.2, 0.15, 0, 0, 0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
  lag: LAG,
};

/** Seconds of the roll from which the head tucks, the chin at its lowest, and back up: a bump. */
export const CHIN = [0.04, 0.2, 0.46];
/**
 * The chin's tuck at its lowest, radians of the neck and of the head forward, and of the head
 * turned away from the shoulder it rolls over: the nape and that shoulder take the floor, not the
 * head.
 */
export const CHIN_TUCK = [0.5, 0.35, 0.7];
/**
 * The tumble's axis, turned this far (radians) about the vertical from the shoulders' line: over
 * the right shoulder and across the back to the left hip. And the bank (radians, about the way)
 * that puts that shoulder down first, at its most when the turn is a quarter in (the nape and the
 * shoulder on the floor) and gone once it is whole.
 */
export const TUMBLE = [0.6, 0.95];
/**
 * Radians the trunk (the spine and the chest on the pelvis) may bend forward when a landing's tuck
 * tips the pelvis back to keep the hips in their range (gait/land.ts tuck()): 77 degrees, inside
 * a man's 90 (pose/report/data.ts HUMAN).
 */
export const TUCK_TRUNK = 1.35;
/**
 * Metres the skin stands off each joint (the floor stays under it, gait/land.ts): the trunk's, the
 * limbs', the toes', and the head's base, which the tucked head covers: it stays off the floor.
 */
export const SKIN = [0.13, 0.05, 0.02, 0.2];

/**
 * The hard landing: the legs fold deep, the chest goes down over them and the right hand reaches
 * for the floor, the left arm out for balance, down and out to its side toward the floor (the
 * user, 2026-12-09: it came up across the face; the chest's lean to the right lifts that
 * shoulder, so the arm swings well forward on it to hang); held a moment, it rises with the weight
 * shifted onto the left leg, and lets go into the stance.
 */
export const HARD_BODY: Clip = {
  at: [0, 0.08, 0.22, 0.36, 0.5],
  keys: [
    [-0.3, 0.5, 0, 1.2, 1.6, 1.2, 1.6, 0.6, 0.4, 0.8, 0.3, 0.3, 0, 0, 1, 1, 1],
    [-0.6, 1.15, -0.85, 1.5, 2.45, 2.05, 2.3, 1.35, 0.1, 0.9, 0, 1.0, 0, 0.03, 1, 1, 1],
    [-0.58, 1.1, -0.8, 1.5, 2.4, 2.0, 2.25, 1.28, 0.15, 0.92, 0, 0.9, 0, 0.03, 1, 1, 1],
    [-0.22, 0.45, 0.1, 0.95, 1.3, 0.8, 1.1, 0.4, 0.7, 0.45, 0.7, 0.25, 0, -0.04, 1, 1, 1],
    [-0.04, 0.2, 0, 0.35, 0.55, 0.35, 0.55, 0.1, 0.5, 0.1, 0.5, 0.15, 0, 0, 0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH, SMOOTH],
  lag: LAG,
};

/**
 * The hard landing's planted hand (gait/land.ts), seconds from the floor: it reaches the floor,
 * is down, leaves it, is back to the pose. Then where it goes from the front foot's ankle,
 * metres: out to its side, ahead, and the wrist's height over the floor (the palm flat on it).
 */
export const PLANT = [0.02, 0.08, 0.28, 0.38];
export const PLANT_AT = [0.2, 0.06, 0.05];

/**
 * First person, the hands in the view (right, up, ahead, the right hand's, mirrored for the left)
 * and the fingers' curl, the weight (as body/leap.ts's), then how flat the palm lies, down on the
 * floor, the fingers ahead. The roll: both come up into the
 * lower view and reach for the floor ahead, open, and plant as the view goes over; out of the
 * turn they swing up through the view into the run.
 */
export const HAND_ROLL: Clip = {
  at: [0, 0.07, 0.13, 0.2, 0.42, 0.52, 0.65],
  keys: [
    [0.3, -0.42, 0.3, 0.6, 0, 0],
    [0.2, -0.3, 0.5, 0, 1, 1],
    [0.18, -0.24, 0.47, 0, 1, 1],
    [0.2, -0.4, 0.3, 0.4, 0, 0.3],
    [0.3, -0.45, 0.25, 0.5, 0, 0],
    [0.28, -0.24, 0.42, 0.6, 1, 0],
    [0.3, -0.42, 0.3, 0.6, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, IN, SMOOTH, BACK, SMOOTH],
};
/**
 * The hard landing: the free hand (the left with a weapon, else the right) slaps the floor in the
 * lower view, held there a moment, then pushes off it out of the view.
 */
export const HAND_SLAP: Clip = {
  at: [0, 0.07, 0.22, 0.38],
  keys: [
    [0.3, -0.45, 0.3, 0.5, 0, 0],
    [0.16, -0.21, 0.45, 0, 1, 1],
    [0.17, -0.22, 0.44, 0, 1, 1],
    [0.3, -0.5, 0.3, 0.5, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};
/**
 * A weapon through a landing, metres in the view's frame (right, up, ahead): out of the view down
 * the right side through the roll, and back up after it; a dip and a settle on a hard landing.
 */
export const GUN_ROLL: Clip = {
  at: [0, 0.1, 0.42, 0.6],
  keys: [
    [0, 0, 0],
    [0.08, -0.38, -0.12],
    [0.08, -0.38, -0.12],
    [0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};
export const GUN_HARD: Clip = {
  at: [0, 0.07, 0.25, 0.45],
  keys: [
    [0, 0, 0],
    [0.02, -0.09, -0.03],
    [0.01, -0.06, -0.02],
    [0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};
/** The share of the roll's spin (EYE_ROLL) between which the own body is not drawn: the view goes over it. */
export const UNSEEN = [0.01, 0.9];
