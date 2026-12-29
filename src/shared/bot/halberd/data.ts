// How a guard fights with his halberd (bot/halberd/; the user, 2026-12-29: he closes in on foot, thrusts
// at the end of his reach, swings at who is near or beside him, and leaves a pause he can be struck in).
// Metres are between the two centres, a body's edge being PLAYER_R nearer; ticks of 1 / TICK_HZ s.

/**
 * He thrusts from `far` to `near`, within which he swings. From 3.5 m a man who stands still is out
 * of the thrust when he runs aside within 0.18 s of its start, or dashes within 0.33 s; from the
 * 4.2 m it reaches, he had to start sooner.
 */
export const THRUSTS = { near: 2.7, far: 3.5 };
/** A man more than this off his look is beside him: he swings, from so far. Radians, metres. */
export const BESIDE = { off: 0.35, far: 2.9 };
/** How near his look must be to a man he thrusts at, radians, and to one he swings at. */
export const FACED = { thrust: 0.12, swing: 1.1 };
/** The share of his attacks he walks in for, to swing, rather than thrust from the end of his reach. */
export const CLOSES = 0.4;
/** Ticks he rests after an attack, or after a parry has thrown him back: at least, and the spread. */
export const PAUSE = [40, 40] as const;
/** While he rests he lets a man come no nearer than this, metres: he steps back. */
export const ROOM = 2.2;
/**
 * Ticks from the start of a mate's attack before he starts his own: past its strike (27 or 33), so
 * that no two strike together and there is always one blow to read. Nor does he start on a man who
 * stumbles: that one would be struck again before he can move.
 */
export const APART = 40;
