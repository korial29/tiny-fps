/** The low-ammo cue (the user's brief, 2026-12-09): the fraction of a magazine at or under which it is low. */
export const LOW_FRACTION = 0.25;
/** The dry cue's gain in decibels under the reload's click, and its speed (pitch) over it. */
export const DRY_CUE = { db: -9, rate: 1.6 };

/** Rounds at or under which a magazine of `size` is low: a quarter of it, and at least one. */
export const lowAt = (size: number) => Math.max(1, Math.floor(size * LOW_FRACTION));

/** Whether `rounds` left in a magazine of `size` are low but not out (empty has its own red). */
export const isLow = (rounds: number, size: number) => rounds > 0 && rounds <= lowAt(size);
