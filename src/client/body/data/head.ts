// The own head's tilt in first person as numbers (head.ts tilts it): radians and shares.

/**
 * The most the head tilts down to look down (the user, 2026-12-08: "I want to see the whole chest
 * plate when I lower my head, as in real life; past a point the neck stops so the head does not go
 * into the chest"). Past it the eyes alone look further: the camera turns but no longer moves.
 * One stop for every class: at it the nearest of the own body stays 0.14 m from the eye (the near
 * plane is at 0.1), where 0.85 brought it to 0.12 and the plate under it into the near plane.
 */
export const TILT_MOST = 0.65;
/** The pitch either side of TILT_MOST over which the tilt eases into its stop, so it does not halt at once. */
export const TILT_EASE = 0.25;
/**
 * The share of the tilt the neck takes, bending at its foot (the neck joint); the head nods the
 * rest on top of it, at the skull's base (the head joint). All of it: a nod at the skull's base
 * drops the eye onto the chest without carrying it forward, nearer the plate (the user, 2026-12-08).
 */
export const NECK_SHARE = 1;

/**
 * On a ledge the camera sits behind the head and over it (BEHIND, DROP: the arms reach the top);
 * looking down from there it was inside the neck and saw into the shoulders and the chest (the
 * user, 2026-12-08). Over this look down (radians below level) it comes onto the nose, as on the
 * ground, and the head tilts on from there: the chest seen from outside, the arms going up out of
 * the view's top to the hands. Level, the hang keeps the framing of its hands.
 */
export const LEDGE_LOOK = [0.1, 0.6];
