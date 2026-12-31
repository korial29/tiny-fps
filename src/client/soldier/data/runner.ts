// A runner's face and body as numbers (runner.ts reads them).

/**
 * A man's haircuts (HAIR_NAMES[0]): how long the hair painted on his scalp stands off it, the first
 * one shaved. The short and full cuts are shapes over it (hair/men/, the user, 2026-12-31), so it
 * lies as flat under them as buzzed, and under a helmet.
 */
export const LENGTHS = [0, 0.18, 0.18, 0.18];

/** How far under a standing eye a seated one is: his gun is held out from there. */
export const SEATED = 0.62;

/** Seconds after a shot that the gun stays up. */
export const AIMING = 0.5;
/** Seconds a hit's wince lasts, and the grin of a capture or of a foe put down. */
export const [HURT, GRIN] = [0.4, 1.6];
/** Seconds the anger of a hit, a tackle or a punch lasts; it fades over the second half. */
export const MAD = 4;

/**
 * Moves each runner of `book` to its player in `others` after dt seconds: a new player gets a
 * runner already in pose, one that left loses it. With a `world` the feet stand on the brushes
 * under them. The `tracer` gets the sparks of a limb cut off.
 */
/**
 * The head turns to the runner one looks at (the user, 2026-11-12): the nearest within `far`
 * metres and `cone` radians of his aim. It turns no further than `turn` (to a side, up or down)
 * from where it points, the eyes going the rest of their travel; `rate` is how fast, per second.
 * The one looked at is followed as he goes by (the user, 2026-11-14): kept, over a nearer one,
 * until he is `hold` radians off the aim (the head's 80 degrees and the eyes' travel, REACH_X)
 * or `keep` metres away.
 */
export const WATCH = { far: 14, keep: 18, cone: 1.2, hold: 2, turn: [1.4, 0.5], rate: 7 };
