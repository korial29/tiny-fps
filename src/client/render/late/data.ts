// How a match under way builds the bodies of those who join it (wardrobe.ts).

/** What a slice of the builds takes of a frame's time, ms: the next piece is left to the next frame when it would pass it. */
export const BUDGET = 4;
/** The rank a newcomer to a ranked room stands in with (standIn()): the marine without plates, always built. */
export const PLAIN_RANK = 1;
/** An id no player has: the man fitted to stand in. */
export const NOBODY = -2;
/** Floats a slice adds to the store (1 MB) before it leaves the next piece to another frame: the next frame sends them to the GPU. */
export const SENT = 1 << 18;
