// The wall jump (a jump off a wall-run, physics/wall.ts) in the style of Mirror's Edge's side
// wall-run jump (the user, 2026-12-08), in seconds from the kick, radians and metres. Rows as the
// jump's (data.ts LEAP_W), for a wall on the right (the left is its mirror): the right leg, planted
// on the wall, extends hard, the hips push off first, the chest turns away from the wall, then the
// arms: the right hand pushes off the wall (gait/kick.ts), the left arm swings out and forward. From
// 0.34 s the rows are the running jump's (LEAP_RUN), so that a wall jump flies, reaches for the
// floor and lands as a jump does.
import { EASE } from './clip';
import type { Clip } from './clip';

const { SMOOTH, OUT, BACK } = EASE;

export const LEAP_WALL: Clip = {
  at: [0, 0.08, 0.16, 0.34, 0.55],
  keys: [
    [-0.04, 0.35, -0.2, 1.3, 1.5, 0.95, 1.35, -0.2, 0.7, 0.5, 0.4, 0.3, 0, 0, 0.7, 0.4, 0.2],
    [-0.02, 0.5, 0.25, 1.65, 1.75, -0.2, 0.12, 0.6, 0.6, 0.2, 0.3, 0.55, 0, 0, 1, 0.8, 0.6],
    [-0.03, 0.45, 0.3, 1.55, 1.65, -0.38, 0.15, 1.3, 0.55, -0.1, 0.7, 0.6, 0, 0, 1, 1, 0.9],
    [-0.04, 0.45, 0, 1.15, 1.5, 0.55, 1.35, 0.7, 1.05, 0.8, 1.05, 0.7, 0, 0, 1, 1, 1],
    [-0.04, 0.32, 0, 0.95, 1.25, 0.8, 1.25, 0.65, 1.0, 0.7, 1.0, 0.75, 0, 0, 1, 1, 1],
  ],
  ease: [0, OUT, BACK, SMOOTH, SMOOTH],
  // The trunk a beat after the hips, the arms another after it.
  lag: [0, 0.03, 0.03, 0, 0, 0, 0, 0.05, 0.06, 0.04, 0.05, 0.05, 0, 0, 0, 0, 0],
};

/**
 * The turn away from the wall about the vertical, radians, of the pelvis then the chest: the hips
 * lead, the chest follows past them and both come back to the flight's.
 */
export const TWIST: Clip = {
  at: [0, 0.06, 0.14, 0.4],
  keys: [
    [0, 0],
    [0.2, 0.1],
    [0.12, 0.32],
    [0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};

/**
 * The wall-side hand's push, seconds from the kick: whole from the wall-run's hand on the wall,
 * then given back to the flight's arms between these two (gait/kick.ts).
 */
export const PUSH = [0.06, 0.18];
/**
 * Where the pushing hand goes on the wall in third person, from the shoulder: metres ahead and
 * down, where the wall-run had it (a little behind the shoulder and below it). In first person it
 * starts where the wall-run's hand is in the view (body/data/pose.ts WALL).
 */
export const PALM_TP = [-0.07, 0.22];
/**
 * Once the wall is further from the shoulder than 0.6 of the arm's reach, the hand's place on it
 * goes back and down by these many metres for each metre more: the arm trails as the body leaves.
 */
export const PALM_TRAIL = [0.4, 1];
/** The same in first person: the hand stays ahead, low in the view's corner, as it lets go. */
export const PALM_TRAIL_FP = [-0.2, 0.3];
/**
 * The pushing hand in first person at most this far right, at least this high and ahead (metres,
 * the right hand's, from the eye): in the view's corner as the wall falls away, not out of it.
 */
export const PUSH_VIEW = [0.42, -0.3, 0.36];
/** The pushing arm's reach at most, as a share of its length: past it the hand leaves the wall. */
export const PALM_REACH = 0.97;
/** The pushing hand's fingers: up, for one ahead along the wall. */
export const FINGERS_UP = 0.35;
/** Seconds over which the kick takes the feet and the hands off the wall-run's holds on the wall. */
export const OFF_WALL = 0.12;
/** Metres from a wall's face to the wrist of a hand flat on it. */
export const KNUCKLE = 0.03;
/**
 * Seconds the pushing hand stays pinned where it met the wall, in the world, while the arm
 * straightens toward it; then it lets go of that point over as long again for the trail's.
 */
export const HOLD = 0.04;
/** The pushing hand's curl in third person: open, its palm flat (soldier/grasp.ts's 0 to 1). */
export const PUSH_CURL = 0.02;
