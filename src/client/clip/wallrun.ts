// The wall-run's stride in third person (gait/wallrun.ts), in the style of Mirror's Edge's side
// wall-run (the user, 2026-12-08: "too stiff, twisted, not human"). Metres, radians, seconds, for
// a wall on the right (the left is its mirror). The body leans out from the wall over feet that
// plant on its face; each foot sprints along it: a short stance, flat and still on the wall while
// the body passes over it, a push off at the back, the knee driven up and through. The pelvis
// turns with each step and the chest against it; the arms pump against the legs, the hand on the
// wall's side brushing it once a stride.
import { EASE } from './clip';
import type { Clip } from './clip';

const { OUT, SMOOTH } = EASE;

/**
 * Strides a second along a wall: the speed over this (metres a stride), at least and at most:
 * about two strides (four steps) a second at a wall-run's 9 to 12 m/s, a sprinter's cadence.
 */
export const WALL_CADENCE = [4.6, 1.3, 2.4];
/**
 * Half the length of a foot's stance on the wall, metres along the run from the hip: it lands
 * this far ahead and pushes off as far behind. The stance's share of the stride follows from it,
 * so that the foot stays still on the wall: 2 × this × cadence / speed, within these bounds.
 */
export const STANCE = 0.42;
export const STANCE_SHARE = [0.12, 0.4];
/**
 * The foot on the wall: the ankle's distance from the body's middle (a sole off the face, the
 * body against it at PLAYER_R), its height under the pelvis at the plant, and the far foot's
 * extra drop (its leg crosses under the body to reach the wall).
 */
export const PLANT = [0.34, 0.8, -0.02];
/**
 * Metres the wall-side foot plants higher than PLANT through its stance, back down as it swings
 * off: its leg, less stretched, reaches the wall flat from the swayed-out hip (SWAY).
 */
export const NEAR_LIFT = 0.06;
/**
 * The swing: how high the foot rises over its plant (the heel up behind, then the knee driven
 * up), how far it comes off the wall, and the share of the swing at which it is highest.
 */
export const SWING = [0.42, 0.2, 0.5];
/**
 * How far the sole turns from the floor's pose onto the wall's face through the stance: flat on it
 * would take some 65 degrees of the ankle's inversion over the shin's tilt, a human's is about 35.
 * So the ball and the inner edge press the wall, the sole at some 55 degrees.
 */
export const SOLE = 0.6;
/**
 * A foot whose shin leans less than that keeps its ankle in its range (gait/joints.ts soleIn()):
 * the sole rolls back toward the floor's pose, and the ankle goes in toward the wall until the
 * sole's rim is on it again, if it was within this of the wall's face, metres.
 */
export const ON_WALL = 0.03;
/** The foot's speed back along the wall as it lands, a share of the stance's (a sprinter's claw). */
export const CLAW = 0.5;
/** Seconds over which a wall jump takes the feet off the wall (the hand lets go at once). */
export const LET_GO = 0.3;
/** The knees' way: out from the wall, up and ahead (the body's right, up, ahead). */
export const KNEE = [-0.35, 0.2, 1];

/**
 * The trunk over the stride: the pelvis's drop at mid-stance (it bounces on each step), its turn
 * with the step (the hip of the leg ahead forward), and the chest's against it, a beat later
 * (share of the stride): the hips lead, the chest follows.
 */
export const BOB = 0.035;
/**
 * Metres the pelvis sways out from the wall as the wall-side foot pushes on it, most at the
 * middle of its stance and none at the far foot's: that leg then leans out to the wall enough for
 * its sole to lie on it within the ankle's turn (a man's eversion, 20 degrees).
 */
export const SWAY = 0.08;
export const TWIST = [0.16, 0.22, 0.04];
/**
 * The row of the move (data.ts LEAP_W's channels, but the weights): the pelvis's drop, the lean
 * ahead, the lean out from the wall, the legs (the feet go on the wall by IK), the arms, how far
 * they swing out, the pelvis's shift ahead and toward the wall.
 */
export const WALL_ROW = [-0.04, 0.25, 0.55, 1.0, 1.3, 1.0, 1.3, 0.25, 1.3, 0.3, 0.6, 0.4, 0, 0.08];
/**
 * The outer arm's pump: its shoulder's swing either way of WALL_ROW's (radians), the elbow's
 * fold at the front over the back, the beat after the legs (share of the stride).
 */
export const PUMP = [0.6, 0.25, 0.05];
/**
 * The hand on the wall's side: its height over the pelvis, its reach ahead and behind along the
 * run, how far it hangs off the wall between brushes, and the share of the stride it brushes
 * the wall for, from when the far foot lands.
 */
export const BRUSH = [0.55, 0.25, 0.12, 0.32];
/** The brushing arm's elbow's way, for a wall on the right: down, back and in (right, up, ahead). */
export const ELBOW = [-0.4, -0.5, -1];
/** The head kept level against the lean out: the share of the trunk's roll the neck takes back. */
export const LEVEL = 0.75;

/**
 * Onto the wall, from the first foot on it, seconds: the lean out past its hold and back, the
 * pelvis first (its shift toward the wall), then the chest (the lean); an impulse that settles.
 */
export const ENTRY: Clip = {
  at: [0, 0.08, 0.18, 0.4],
  keys: [
    [0, 0],
    [0.05, 0.1],
    [0.02, 0.2],
    [0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
  lag: [0, 0.04],
};
/**
 * The way the wall hand's fingers lead (up, ahead), added to the forearm's line (palmOn()): level
 * or lower, the wrist twisted past its range where the forearm points down into the wall.
 */
export const FINGERS = [0.25, 0.5];
