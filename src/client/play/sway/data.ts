// The weapon's inertia on the mouse (the game-feel plan, 2026-12-09): the hands and what they
// hold lag behind a turn of the look and swing back past it as it stops. Radians and seconds.

/** Seconds of the look's turn the hands trail by: at 1 rad/s they lag 0.03 rad behind. */
export const SWAY_LAG = 0.03;
/** The most they lag, radians: across (yaw), then up and down (pitch). */
export const SWAY_MAX = [0.07, 0.05];
/** The spring that carries them: its rate (rad/s) and damping ratio, a little overshoot on a stop. */
export const SWAY_SPRING = [12, 0.55];
/** The cant into a turn: radians of roll per radian of lag across. */
export const SWAY_ROLL = 0.8;
/** A jump of the look larger than this in one frame (a respawn, the camera handed back) is no turn. */
export const SWAY_SNAP = 0.5;
