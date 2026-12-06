// The gestures of one standing still as numbers (fidget.ts plays them): seconds, metres and radians.

/** The gestures of one standing still: the weight onto one leg, a roll of the shoulders, a look at the weapon. */
export const [SHIFT, SHRUG, CHECK] = [0, 1, 2];

/**
 * When the gestures come (the user, 2026-11-29: an idle in the third person): the seconds standing
 * still before the first, the least and most seconds from one to the next (each player his own), and
 * how long one lasts.
 */
export const FIDGET = { after: 2.5, every: [4.5, 7], last: 2.2 };
