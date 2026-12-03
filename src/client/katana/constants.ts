/** Where the blade starts and ends along the model's forward axis, metres from the right hand: a metre from the guard to the point. */
export const [BASE, TIP] = [0.07, 1.07];
/** How far the point is bent below the line of the blade's root. */
export const SORI = 0.03;
/** Blade half height at its root: where it narrows, its middle rises, so that the point rides the spine side. */
export const TALL = 0.019;
/** The left hand grips this far behind the right one: a gap between the two fists. */
export const BEHIND = 0.1;
/** The tilt between the grip and the hand's thumb: the blade rises off the forearm's line. */
export const [S, C] = [Math.sin(0.55), Math.cos(0.55)];
