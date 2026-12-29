// The numbers of what the rock hides (sight/index.ts).

/**
 * The doors: metres between two along a passage, half their thickness, how much wider than the passage they are looked
 * for, how much higher than it air may be and still be the passage's, and metres their box is grown by: the rock is
 * drawn within that of the squares it is carved in (skin.ts).
 */
export const DOOR = { every: 3.5, thick: 0.6, wide: 1.35, high: 1.7, more: 0.7 } as const;

/** Metres round the eye, and round a point of what is drawn, that the air's regions are looked for. */
export const NEAR_EYE = 0.75;
export const NEAR_POINT = 0.75;
/** A face longer than this is looked at every so many metres, not at its corners alone. */
export const FINE = 1;

/** A door's rectangle is grown by so much of half the screen. */
export const EDGE = 0.01;
/** Over the rock's top (map.data.ts ROCK), the eye sees over it, metres. */
export const ABOVE = 43.5;

/**
 * The places in the sun (sun.ts): metres their boxes are grown by, how high they go (over the ship as it leaves), and how far
 * round a point of them, one a metre, the air is looked for.
 */
export const SUN = { more: 1, high: 200, reach: 0.75 } as const;
