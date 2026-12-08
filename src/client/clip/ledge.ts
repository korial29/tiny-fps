// The ledge's grab, hang and climb (MODE.HANG, MODE.CLIMB; the user, 2026-12-08: Mirror's Edge's,
// first person): both arms thrown up onto the top, the left hand a beat before the right, the legs
// swung in under the body and the feet onto the wall, the weight taken with a dip that settles;
// a hang that breathes, sways and shifts its feet; then the climb, a pull-up with the chest to the
// edge, the elbows over, a press-out on straight arms with one knee onto the top, the other leg
// stepping through, standing. The sim's timings stay (shared/physics/ledge.ts): the grab and the
// hang are played on time, the climb on its way up (ledgeU()), compressed into its 0.3 s.
// Visual only: nothing here feeds the simulation or the prediction.
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT, IN, BACK } = EASE;

/**
 * Third person, rows of the gait's MOVES (moves.ts data): drop of the pelvis, lean forward, lean
 * to the left, hip and knee flexion of the left then the right leg, shoulder and elbow flexion of
 * the left then the right arm, both arms out, the pelvis forward and to the right. The hands and
 * the feet that touch the ledge or the wall are placed over it (gait/ledge.ts).
 *
 * The grab, seconds from it: the arms thrown up past the top, the legs trailing from the run, then
 * swung in under the body (the feet meet the wall), past it as the weight comes on, settling into
 * the hang: knees bent, the feet on the wall, the hips out from it.
 */
export const HANG_BODY: Clip = {
  at: [0, 0.08, 0.18, 0.34, 0.55],
  keys: [
    [0, 0.05, 0, -0.15, 0.6, 0.15, 0.8, 2.9, 0.35, 2.7, 0.5, 0.25, -0.1, 0],
    [0, 0.12, 0, 0.75, 1.25, 0.55, 1.05, 3.1, 0.2, 3.05, 0.25, 0.2, -0.1, 0],
    [0, 0.2, 0.04, 1.0, 1.5, 0.85, 1.35, 3.1, 0.3, 3.1, 0.3, 0.2, -0.04, 0],
    [0, 0.1, -0.02, 0.7, 1.15, 0.6, 1.05, 3.1, 0.2, 3.1, 0.2, 0.2, -0.1, 0],
    [0, 0.14, 0, 0.8, 1.25, 0.7, 1.15, 3.1, 0.2, 3.1, 0.2, 0.2, -0.13, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH, SMOOTH],
};

/**
 * The climb, on its way (ledgeU(): 0 hanging, CLIMB_U[1] the feet at the top's height, 1 the body
 * over it, then U_AFTER a second): the pull-up, the chest to the edge (0.3); the elbows over it, the
 * chest well forward over the top and the right knee driven up (0.6); the press-out, the right
 * knee onto the top, the left leg hanging (0.85); then the left leg steps through and the body
 * stands up, the trunk last.
 */
export const CLIMB_BODY: Clip = {
  at: [0, 0.3, 0.6, 0.85, 1, 1.35, 1.75, 2.2],
  keys: [
    [0, 0.14, 0, 0.8, 1.25, 0.7, 1.15, 3.1, 0.2, 3.1, 0.2, 0.2, -0.13, 0],
    [0, 0.35, 0, 1.15, 1.6, 0.85, 1.3, 2.4, 1.6, 2.4, 1.6, 0.35, -0.08, 0],
    [0, 0.95, -0.06, 0.55, 1.0, 1.7, 2.2, 1.2, 1.9, 1.2, 1.9, 0.45, -0.05, 0],
    [0, 0.85, -0.08, 0.3, 0.55, 1.75, 2.3, 0.5, 0.4, 0.5, 0.4, 0.3, -0.1, 0.03],
    [0, 0.7, -0.05, 0.75, 1.3, 1.5, 2.0, 0.3, 0.5, 0.3, 0.5, 0.25, -0.12, 0.02],
    [0, 0.5, 0, 1.25, 1.2, 0.8, 1.0, 0.1, 0.7, 0.2, 0.7, 0.2, -0.05, 0],
    [0, 0.22, 0, 0.45, 0.5, 0.35, 0.45, 0.15, 0.5, 0.15, 0.5, 0.15, 0, 0],
    [0, 0.12, 0, 0.2, 0.3, 0.2, 0.3, 0.2, 0.4, 0.2, 0.4, 0.12, 0, 0],
  ],
  ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
};

/**
 * Metres of the pelvis over the top, through the grab (seconds) and the climb (its way): hanging
 * under it, dipped by the weight and back; the chest to the edge, the hips at the lip on the
 * press-out, then over the top on a knee, crouched as the leg steps through, standing.
 */
export const HANG_HIP: Clip = {
  at: [0, 0.18, 0.32, 0.5],
  keys: [[-0.83], [-0.92], [-0.82], [-0.85]],
  ease: [0, IN, SMOOTH, SMOOTH],
};
export const CLIMB_HIP: Clip = {
  at: [0, 0.3, 0.6, 0.85, 1, 1.4, 1.9],
  keys: [[-0.85], [-0.58], [-0.28], [0.08], [0.32], [0.62], [0.95]],
  ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
};

/** The climb's way: the share of it the rise to the top takes (the rest is the move in). */
export const CLIMB_U = 0.8;
/** Clip units a second after the climb (1): the legs step through and the body stands. */
export const U_AFTER = 3.2;
/**
 * How much faster the climb's end plays for each m/s the body goes faster than the climb leaves
 * it (CLIMB_EXIT_SPEED): run off the top, it stands up in a stride rather than crouched on feet
 * left behind on the top, the hips bent back past a man's (the user, 2026-12-09: joints within
 * human limits).
 */
export const AFTER_RUN = 1;
/** The clip's end, units: the gait has it all back. */
export const U_END = 2.2;

/**
 * Seconds from the grab the left then the right hand lands on the top (the left a beat first),
 * and over which each comes onto it from the throw.
 */
export const HAND_ON = [0.1, 0.15];
export const HAND_IN = 0.05;
/** The climb's way over which the hands leave the top, the body up over them. */
export const HAND_OFF = [1, 1.3];
/**
 * Third person, the same: the hands come off as the hips go in over them. Held to the end, the
 * straight arms kept the hips down at the lip, and the knee on the top folded past a man's hip
 * (the user, 2026-12-09: joints within human limits).
 */
export const HAND_UP = [0.85, 1.05];
/** Metres in from the lip the hands go, at the least, and apart from the middle (a little wider than the shoulders). */
export const HAND_IN_TOP = 0.42;
export const HAND_APART = 0.23;

/**
 * The feet on the wall: seconds from the grab over which they come onto it, metres under the top
 * the ankles are and how far from the middle; how far before the wall's face (the toes' length),
 * and the foot's pitch toes up off flat (radians: the ball against the wall).
 */
export const FEET_ON = [0.06, 0.18];
export const FOOT_DOWN = 1.5;
export const FOOT_APART = 0.14;
export const FOOT_OFF = 0.12;
export const FOOT_PITCH = 1.15;
/**
 * The climb's way over which the feet walk up the wall and leave it, the right first; the left
 * goes from the wall straight into its step. Left to the gait until its step, it hung under hips
 * held low at the lip, 70 cm into the top (the user, 2026-12-09: limbs within the world).
 */
export const FEET_OFF = [
  [0.72, 0.78],
  [0.3, 0.5],
];
/** How far up the wall the feet walk with the pull-up, metres under the pelvis at most. */
export const FOOT_UNDER = 0.55;
/**
 * The right foot onto the top (the knee up on it): the way over which it comes and goes, and where,
 * metres in from the lip; the left steps up after it, as the hips go in, to stand beside it.
 */
export const STEP_R = [0.6, 0.75, 1.6, 2.0];
export const STEP_L = [0.72, 1.0, 1.75, 2.1];
export const STEP_IN = [0.22, 0.38];
/** Metres the foot rises over its way onto the top, at the most, past the straight line. */
export const STEP_LIFT = 0.08;

/**
 * The hang kept alive: the breath (cycles a second, radians of the chest), the sway about the hands
 * (cycles a second, radians), and the feet shifting on the wall (cycles a second, metres up and down,
 * one foot after the other).
 */
export const HANG_BREATH = [0.45, 0.035];
export const HANG_SWAY = [0.32, 0.025];
export const HANG_SHIFT = [0.6, 0.04];

/**
 * First person, the eye: metres it is drawn over the top while hanging (the top a thin strip; the
 * sim's eye is under it), and how fast (1/s) it goes there from the air's.
 */
export const EYE_OVER = 0.1;
export const EYE_HOLD = 22;
/**
 * The grab's look, seconds from it: up the wall as the arms go up, then down with the weight,
 * past the hang and back (radians, positive up); the eye's dip with it (metres) and its roll
 * (radians, positive right) toward the hand that lands first and back.
 */
export const EYE_GRAB: Clip = {
  at: [0, 0.06, 0.17, 0.3, 0.46],
  keys: [
    [0, 0, 0],
    [0.14, 0.02, -0.03],
    [-0.11, -0.09, 0.025],
    [0.03, 0.015, -0.01],
    [0, 0, 0],
  ],
  ease: [0, OUT, IN, BACK, SMOOTH],
};
/**
 * The climb's eye, on its way: metres over the top (its rise slower first, as the arms pull, then
 * over the edge on the press-out) and the look down to the hands on the top and back up.
 */
export const EYE_CLIMB: Clip = {
  at: [0, 0.3, 0.6, 0.85, 1, 1.4, 2],
  keys: [
    [EYE_OVER, 0],
    [0.22, -0.06],
    [0.5, -0.2],
    [0.82, -0.26],
    [1.02, -0.2],
    [1.38, -0.07],
    [1.6, 0],
  ],
  ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
};

/**
 * First person, the hands' throw onto the top: from where they were up past the top, in the view
 * (metres right, up, ahead, the right hand's), before they come down onto it.
 */
export const VIEW_THROW = [0.24, 0.16, 0.48];
/**
 * The fingers' curl (0 open, 1 a fist): open as they are thrown, nearly open on the hang (the hand
 * tipped up on its heel, OVER_EDGE), flat as the hands press on the top.
 */
export const CURL_THROW = 0;
export const CURL_HANG = 0.08;
export const CURL_PRESS = 0.12;
/** The climb's way over which the fingers flatten for the press-out. */
export const PRESS = [0.25, 0.55];
/** The wrist on the top: its bend at most (radians off the forearm's line; a wrist goes to about 70 degrees). */
export const WRIST_MAX = 1.15;
/**
 * First person, the fingers' way on the top: from the wall's way (0) to the line from the body's
 * middle out to the hand (1). The eye is just behind that middle and a few centimetres over the
 * hands: fingers along the wall's way ran in toward the view's middle, almost level (the user,
 * 2026-12-08: they must point straight ahead); along that line they read straight up the view.
 */
export const SPLAY = 0.75;
/** How far the hand turns about the forearm's line (the forearm's roll, radians). */
export const ROLL_MAX = 1.5;
/**
 * First person, the hand's pitch on the top, radians down (negative: up): the heel of the palm on
 * the lip, the hand tipped up on it, its back to the eye and the fingers pointing ahead up the
 * view, as Mirror's Edge draws its hands on a ledge (the user, 2026-12-08). The eye is a few
 * centimetres over the hands: a hand lying flat on the top showed only its knuckles, the fingers
 * end-on, and they show from about 35 degrees up.
 */
export const OVER_EDGE = -0.75;
