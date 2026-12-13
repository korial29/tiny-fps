// A runner's weapon check as numbers (check.ts plays it).
import { GUN_RELOAD } from '../../../shared/constants/guns';

/**
 * A look at the gun in one hand standing still (CHECK, the user, 2026-11-29): the grip comes up
 * before the chest, right of the middle, from the eye in the body's level frame (right, up,
 * ahead, metres); the barrel turns to the left and up (the way it points, in the same frame), and
 * its top rolls to the right (radians), so that its right side faces the eye.
 */
export const INSPECT = { at: [0.1, -0.34, 0.3], way: [-0.75, 0.35, 0.55], roll: 0.45 };

/** A pistol reloaded is brought up there too, over these shares of the reload, and goes back over those. */
export const RAISED = { up: [0, 14.4 / GUN_RELOAD], down: [67 / GUN_RELOAD, 85 / GUN_RELOAD] };
