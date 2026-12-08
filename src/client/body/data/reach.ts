// How the own arms reach as numbers (reach.ts solves them): metres and radians.
import type { Vec3 } from '../../mesh';

/** The nearest an arm's end may come to its root (ik()), and its longest reach, as a share of its full length. */
export const NEAR = 0.15;
export const FULL = 0.99;
/** The nearest when it folds to a place short of its end (reach()'s `off`). */
export const NEAR_OFF = 0.1;
/** The share of the trunk's twist the hands go round with in the first person, on top of the view's SWAY. */
export const HANDS = 0.3;
/** The trunk seen from above, with a fist round it: half its width and half its depth, metres. */
export const TRUNK_W = 0.22;
export const TRUNK_D = 0.17;
/** How far under the neck the chest stands out the most, and half the width it hides across, to the shoulders. */
export const CHEST_AT = 0.16;
export const SHOULDERS = 0.3;
/** Over how many metres past an edge of the trunk its push fades out: a weapon held on the edge does not jump. */
export const FADE = 0.08;
/** How far under the hips the trunk's line starts. */
export const UNDER_HIPS = 0.25;
/** The upright trunk's line ahead of the eye at the hips and at the neck, and how far the look's pitch moves each. */
export const HIPS_AHEAD = -0.09;
export const HIPS_PITCH = 0.11;
export const NECK_AHEAD = -0.08;
export const NECK_PITCH = 0.025;
/**
 * A slide (the user, 2026-12-08: the weapon stays in hand but must not sink into the chest in the
 * first person): the chest lies back under the eye, so the weapon goes up in the view until it is
 * LYING_CLEAR (metres) over the line from the eye across the chest's front, LYING_D off the line
 * from the chest joint to the neck (the jacket's top seen from the eye, measured on the skin: 0.21
 * to 0.26 under the view's middle at 0.15). LYING_UP_LEAST: the least share of a metre up that
 * moves a point off that line, so that looking far down does not throw the weapon out of the view.
 */
export const LYING_D = 0.15;
export const LYING_CLEAR = 0.05;
/**
 * The way the weapon goes in the view (right, up, ahead) as it is raised: ahead too, so that a
 * short gun's stock and the hand on it do not come up at the eye (the flak shotgun's glove filled
 * the view's right). The highest the hand that shows goes, as the tangent over the view's
 * middle: looking down, the chest bowed with the look fills the view up to 0.58, and the weapon
 * left it.
 */
export const LYING_RISE: Vec3 = [0, 1, 0.5];
export const LYING_TOP = 0.15;
/**
 * How fast the raised weapon comes down, metres a second along LYING_RISE (0.2 m in 8 frames, not
 * the 4 the body takes to stand up), and the longest step of time read between two poses.
 */
export const LYING_FALL = 1.5;
export const FALL_STEP = 0.1;
export const LYING_UP_LEAST = 0.4;
/** How far over the neck the trunk's round still pushes a weapon out. */
export const OVER_NECK = 0.05;
/**
 * shrug(): the hand's height under the shoulder from which the clavicle lifts, how fast and at
 * most; its reach past which the shoulder goes forward, how fast and at most.
 */
export const LIFT_FROM = 0.12;
export const LIFT_RATE = 1.6;
export const LIFT_MOST = 0.5;
export const FORTH_FROM = 0.4;
export const FORTH_RATE = 2.5;
export const FORTH_MOST = 0.45;
/** The most a clavicle turns for a held hand out of reach (wield()), radians. */
export const REACH = 0.75;
/** Where a fist holds a handle, from the wrist: along the fingers, and toward the palm. */
export const FIST = [0.078, 0.022];
/**
 * The left hand round the rail gun's capsule, 3.7 cm thick: its axis through the hollow of the
 * hand, further from the palm than a handle's, the fingers less closed (the user, 2026-11-10: the
 * fist closed beside it).
 */
export const CAPSULE_HOLD = [0.07, 0.038];
export const CAPSULE_CURL = 0.6;
/** How far up the capsule from its foot the middle of the hand is. */
export const CAPSULE_UP = 0.036;
/**
 * The left fist on the katana's grip: 8 mm further along the fingers and 6 mm nearer the palm than
 * FIST, so the grip runs through its curled fingers (the user, 2026-11-09).
 */
export const KATANA_LEFT = [0.086, 0.016];
/**
 * How far the left fist's fingers lean toward the blade, radians: less than the right's [S, C]
 * (0.55 rad), so the grip runs along the curl of its fingers, through the fist (the user,
 * 2026-11-09: at 0.9 it left the fist). The arms are still solved for a hand held as the right
 * (clasp()); the left wrist bends slightly by the difference, a set angle.
 */
export const KATANA_LEAN = 0.25;
/** How straight a held arm may get, as a share of its full length (wield()'s `lock`), and its least for ik(). */
export const LOCK = 0.985;
export const LOCK_IK = 0.99;
/** How far a free hand's side about a handle turns away from its elbow's pole. */
export const POLE_AWAY = 0.3;
/** What a radian of the katana weighs against a metre of the hands in clasp() (`turn`). */
export const CLASP_TURN = 0.1;

/**
 * How far the own body sits back and down from the eye in a slide (metres): looking down, its
 * chest filled the view under the lead knee (the user, 2026-12-08: the leg shows, as in Mirror's
 * Edge). Further back or down, the head leaves the camera and the collar comes within 10 cm of
 * the eye looking up (view.test.ts).
 */
export const SLIDE_SEAT = [0.03, 0.07];
