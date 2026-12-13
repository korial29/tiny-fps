// The camera of a death by a survival crawler (death.ts), tuned numbers.

/**
 * The latch, a close shot of his face: the pivot, his head, EYES over his feet until it is posed;
 * the camera BACK from it and RISE over it, so his head and shoulders fill the view, the head about
 * a third of its height at 70 degrees; from ahead of his face, FROM off his nose to the side with
 * more room, turning on by SWEEP: 30 to 36 degrees (the user, 2026-12-12: the face with the crawler
 * on it, three-quarter front). The pivot follows his head as he sinks to his knee, FOLLOW of the way
 * a second; a metre back keeps his raised near forearm out of the way (the coordinator, 2026-12-12).
 */
export const CLOSE = { EYES: 1.6, BACK: 1, RISE: 0.08, FOLLOW: 8, FROM: 0.52, SWEEP: 0.1 } as const;

/**
 * The pivot then, metres: OVER the body's middle, the picture's top left to the count, and LOW over
 * his feet at least: lying, the floor would be in the camera ball's way.
 */
export const [OVER, LOW] = [0.2, 0.5];

/**
 * Then his body as it falls, lies, turns and walks off as the zombie (the user, 2026-12-13: he
 * watches his own character transform, in third person all the way): BACK metres from its middle on
 * the floor plane and RISE over it, the lying body whole, three-quarter, and the zombie head to foot.
 */
export const WIDE = { BACK: 2.1, RISE: 1.1 } as const;

/**
 * The stiffness (1 / s) of the springs that carry the camera (gait/spring.ts damp()): to the wide
 * shot, after the body's middle, round him out of a wall's way, and back out once clear of one.
 */
export const EASES = { OUT: 2.6, AFTER: 5, ROUND: 1.6, CLEAR: 3 } as const;

/** Where a camera goes round to when a wall cuts its line to the body under ROOM of its length: the nearest way with CLEAR of it, of TURNS either side. */
export const WALLS = { ROOM: 0.75, CLEAR: 0.95, TURNS: 12 } as const;
