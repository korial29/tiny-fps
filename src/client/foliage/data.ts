// The flowers' numbers (the user, 2026-11-27): petals a bloom and their colours. The foliage's
// shader layers stay in layers.ts, which the main bundle's shader reads.

// --- flower.ts ---

/** Petals a bloom. */
export const PETALS = 5;
/** Red petals, a little apart from one clump to the next; and the heart. */
export const [RED, HEART] = [
  [0.75, 0.04, 0.03],
  [0.9, 0.6, 0.05],
];
