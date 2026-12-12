// The zombie's rise from the body, as the client draws it until its own animation (the user,
// 2026-12-12, round 5: "for now just interpolate from the down pose to standing").

/**
 * Without the victim's body as last drawn (a player who came in after the kill): the standing pose
 * laid on its back, the pelvis LAID_HIPS metres over the floor, LAID_TILT radians back.
 */
export const LAID_HIPS = 0.14;
export const LAID_TILT = Math.PI / 2;
