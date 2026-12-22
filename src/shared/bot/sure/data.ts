// The sure jumps of a bot under a commander's order (the user, 2026-12-22: "cheat with the bots so
// that they never fall when jumping: they always make their jump, even if we have to move them onto
// the edge"). The numbers of the bend (index.ts); every bot without an order falls as before.

/** Metres a landing may be over or under the floor the way means it to come down on. */
export const LEVEL = 0.3;
/** Metres under the floor it left, or the leg's, whichever is lower, that count as another floor. */
export const LOWER = 0.6;
/**
 * Metres under both floors at which a leap that still has a dash, a second jump, a wall-run or a
 * hold to come is bent all the same: that move did not come. More than a hang's fall to its hold.
 */
export const DIP = 2.5;
/** Metres from a leap's take-off within which a body off the floor jumps, its run having overshot. */
export const OFF = 2.5;
/** Seconds between two looks along the fall, and the most of it looked at. */
export const [LOOK, LOOK_FAR] = [0.05, 3];
/** Metres over the landing a rising bend peaks, metres a second it goes sideways, ticks it takes at least. */
export const [PEAK, PACE, SHORTEST] = [0.35, 12, 5];
/** Metres under the edge the arc ends, so that the body meets the floor rather than hover on it. */
export const SINK = 0.1;
/** The most the speed changes a tick (m/s), so that it reads as a flight, and the last ticks, unbound. */
export const [BEND, FREE] = [1.5, 5];
/** The arcs tried before the body is put on the edge, and metres over the kill floor and under the edge it is at once. */
export const [TRIES, LAST] = [3, 1];
/** Metres a tick under which the arc is held by a wall or a ceiling, and the ticks of it that end the arc. */
export const [STILL, HELD] = [0.02, 4];
/** Rectangles of the landing floor looked at for its nearest edge, and metres in from that edge. */
export const [SPREAD, INSET] = [40, 0.3];
/** Metres over the edge past which a falling body missed no jump: put in the sky (a drop), it falls as anyone. */
export const HIGH = 15;
