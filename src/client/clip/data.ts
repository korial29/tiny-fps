// The jump's clips (clip.ts plays them), in seconds from the take-off, radians and metres. The
// take-off is the sim's, at once on the key: the clips only lay the body's move over it, in the
// style of a free runner's (Mirror's Edge): the push-off leg straight behind, the other knee driven
// up, the hips first, then the chest, then the arms swung forward and up, past the pose and back;
// at the top the legs tuck a little and the arms open for balance; before the floor the legs reach
// for it and the arms come down, timed on the time left to it (flight.ts).
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT, BACK } = EASE;

/** Seconds before the floor the landing's reach starts, eased in to full as the feet get there. */
export const REACH = 0.28;

/**
 * Third person, rows of the gait's MOVES (moves.ts data): drop of the pelvis, lean forward, lean to
 * the left, hip and knee flexion of the left then the right leg, shoulder and elbow flexion of the
 * left then the right arm, both arms out sideways, the pelvis forward and to the right. Then three
 * weights, of the legs and the pelvis, of the trunk and of the arms over the pose below, which
 * come in one after the other: the hips lead, the chest follows, the arms come last.
 */
export const LEAP_W = 14;

/**
 * A running jump off the right foot (the left is its mirror): the right leg pushes off and trails
 * straight, the left knee drives up and the right arm with it, the left arm swung back; the right
 * leg then comes through and both tuck a little at the top, the arms open.
 */
export const LEAP_RUN: Clip = {
  at: [0, 0.05, 0.14, 0.34, 0.55],
  keys: [
    [-0.02, 0.6, 0, 1.25, 1.6, -0.4, 0.12, -0.55, 0.6, 1.15, 1.2, 0.18, 0, 0, 0, 0, 0],
    [-0.02, 0.6, 0, 1.4, 1.7, -0.38, 0.15, -0.6, 0.6, 1.35, 1.05, 0.2, 0, 0, 0.35, 0.15, 0.05],
    [-0.03, 0.45, 0, 1.55, 1.65, -0.2, 0.45, -0.25, 0.75, 1.5, 0.8, 0.3, 0, 0, 1, 0.8, 0.45],
    [-0.04, 0.45, 0, 1.15, 1.5, 0.55, 1.35, 0.45, 0.85, 0.65, 0.85, 0.55, 0, 0, 1, 1, 1],
    [-0.04, 0.32, 0, 0.95, 1.25, 0.8, 1.25, 0.45, 0.8, 0.5, 0.8, 0.6, 0, 0, 1, 1, 1],
  ],
  ease: [0, SMOOTH, BACK, SMOOTH, SMOOTH],
  // The trunk a beat after the hips, the arms another after it.
  lag: [0, 0.03, 0.03, 0, 0, 0, 0, 0.06, 0.07, 0.06, 0.07, 0.06, 0, 0, 0, 0, 0],
};

/**
 * A standing jump off both feet: the legs straight from the push, the chest forward over them, the
 * arms swung forward and up past the shoulders; then the knees come up and the arms open.
 */
export const LEAP_STAND: Clip = {
  at: [0, 0.05, 0.15, 0.34, 0.55],
  keys: [
    [0, 0.45, 0, 0.2, 0.25, 0.2, 0.25, 1.3, 0.45, 1.3, 0.45, 0.2, 0, 0, 0, 0, 0],
    [0, 0.42, 0, 0.3, 0.4, 0.3, 0.4, 1.6, 0.5, 1.6, 0.5, 0.2, 0, 0, 0.35, 0.15, 0.05],
    [-0.02, 0.3, 0, 0.75, 1.15, 0.7, 1.1, 1.9, 0.6, 1.9, 0.6, 0.3, 0, 0, 1, 0.8, 0.45],
    [-0.04, 0.34, 0, 1.05, 1.5, 1, 1.45, 0.65, 0.9, 0.65, 0.9, 0.6, 0, 0, 1, 1, 1],
    [-0.04, 0.24, 0, 0.85, 1.2, 0.85, 1.2, 0.5, 0.85, 0.5, 0.85, 0.6, 0, 0, 1, 1, 1],
  ],
  ease: [0, SMOOTH, BACK, SMOOTH, SMOOTH],
  lag: [0, 0.03, 0.03, 0, 0, 0, 0, 0.06, 0.07, 0.06, 0.07, 0.06, 0, 0, 0, 0, 0],
};

/**
 * The landing's reach, over the clips' pose as the floor nears (REACH): the legs come down and
 * reach for it, the lead one (the left, after a push off the right) a little ahead, the knees soft;
 * the arms lowered and out, the chest up. The same row's weights stay whole.
 */
export const REACH_RUN = [
  -0.02, 0.22, 0, 0.45, 0.25, 0.3, 0.5, 0.15, 0.5, 0.3, 0.5, 0.35, 0, 0, 1, 1, 1,
];
export const REACH_STAND = [
  -0.02, 0.22, 0, 0.35, 0.4, 0.35, 0.4, 0.25, 0.5, 0.25, 0.5, 0.35, 0, 0, 1, 1, 1,
];

/**
 * First person, the hands in the view (right, up, ahead of the eye, metres; the right hand's,
 * mirrored for the left) and the fingers' curl (0 open, 1 a fist), as AIR in body/data/pose.ts.
 * Then the weight over the stride's swing, which eases in as they leave it. The lead hand (the
 * one opposite the push-off leg, and both standing) swings up into the lower view, past it and
 * back, then out to the side for balance at the top.
 */
export const HAND_LEAD: Clip = {
  at: [0, 0.14, 0.26, 0.42],
  keys: [
    [0.28, -0.42, 0.26, 0.6, 0],
    [0.27, -0.19, 0.35, 0.25, 1],
    [0.33, -0.18, 0.33, 0.2, 1],
    [0.46, -0.13, 0.3, 0.15, 1],
  ],
  ease: [0, BACK, SMOOTH, SMOOTH],
};
/** The other hand of a running jump: swung back first, it comes round lower and later. */
export const HAND_TRAIL: Clip = {
  at: [0, 0.15, 0.3, 0.48],
  keys: [
    [0.3, -0.55, 0.12, 0.7, 0],
    [0.34, -0.3, 0.28, 0.5, 1],
    [0.4, -0.22, 0.31, 0.35, 1],
    [0.47, -0.15, 0.29, 0.2, 1],
  ],
  ease: [0, BACK, SMOOTH, SMOOTH],
};
/** Both hands before the floor (REACH): lowered, going out of the lower view, half closed. */
export const HAND_REACH = [0.36, -0.4, 0.28, 0.45];
/** With a weapon in the other hand the free one keeps out of the aim: this much further out, lower and nearer. */
export const HAND_ARMED = [0.1, -0.07, -0.04];

/**
 * A gun in the hand: it lags the push (down and back, metres in the view's frame), swings up past
 * where it is held and settles, so that it stays on the crosshair; before the floor it dips a
 * little (GUN_REACH).
 */
export const GUN_LEAP: Clip = {
  at: [0, 0.07, 0.2, 0.36],
  keys: [
    [0, 0, 0],
    [0, -0.022, -0.012],
    [0, 0.006, 0],
    [0, 0, 0],
  ],
  ease: [0, OUT, BACK, SMOOTH],
};
export const GUN_REACH = [0, -0.012, 0];

/**
 * The eye of a jump, over the camera's springs (effects.ts): the look's pitch (up positive), its
 * roll (right positive, to the side of the push, alternating from jump to jump), its yaw and the
 * eye's height (metres). A small look up with the push, past it and back down.
 */
export const EYE_LEAP: Clip = {
  at: [0, 0.08, 0.22, 0.42],
  keys: [
    [0, 0, 0, 0],
    [0.03, 0.012, 0.006, 0.012],
    [-0.006, -0.003, -0.002, 0],
    [0, 0, 0, 0],
  ],
  ease: [0, OUT, BACK, SMOOTH],
};
/** The eye before the floor (REACH): looking down a touch at where the feet go. */
export const EYE_REACH = [-0.035, 0, 0, 0];
