// A gunner at a bunker's laser gun (assault/gun/rider.ts, issue #963): his pose over the gait's,
// in the gait's builders (build.ts, reach.ts). Radians and metres.

/** How fast the pose goes onto the gun and off it, per second. */
export const MOUNT_RATE = 9;
/**
 * Leaned in over the grips: the forward bend of the spine and the chest, more
 * as the barrels go down (`down` a radian of pitch); `spine` is the spine's share, the rest the chest's.
 */
export const GUN_LEAN = { bend: 0.26, down: 0.3, spine: 0.4 };
/** A braced stance behind the gun: the pelvis tipped forward by GUN_KNEE × 0.3 radians, the hips GUN_DROP metres down (the knees bend to it). */
export const GUN_KNEE = 0.16;
export const GUN_DROP = 0.06;
/** The elbows' way, in the gun's frame (right, up, back): out and down, bent. */
export const GUN_ELBOW: [number, number, number] = [0.75, -1, 0.25];
/** The fist's knuckles' line round a handle, in the gun's frame: ahead and a little down (unit). */
export const GUN_KNUCKLES: [number, number, number] = [0, -0.243, -0.97];
/** The wrist this far back along that line from the handle's middle: the palm round the handle. */
export const GUN_PALM = 0.075;
/** The breath and the tremor of a held aim: the chest's sway, radians, and its rate, Hz. */
export const GUN_ALIVE = { sway: 0.012, hz: 0.31 };
