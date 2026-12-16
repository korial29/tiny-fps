// The officer's escort (the user, 2026-12-16): from rank ESCORT_RANK (rank/data.ts) a human gets a
// basic rank-1 marine bot of his team that follows him everywhere, in the conquest's matches alone
// (Rules.ranked). Numbers only: escort/index.ts, bot/follow.ts and room/escort.ts read them.

/** The rank the escort plays at, whatever its owner's: the pistol alone, a marine's health. */
export const ESCORT_LEVEL = 1;

/** Metres: closer to its owner than this, it steps aside to its slot, out of his way. */
export const NEAR = 2.5;
/** Metres: it stops at its slot once within this of its owner… */
export const SETTLE = 6;
/** …and sets off again once he is farther than this: about 3 to 8 m behind or beside him. */
export const FAR = 8;
/** Metres above or below its owner past which it is not beside him, however close on the map. */
export const LEVEL = 2.5;
/**
 * Metres: farther than this from its owner, it breaks off any fight and runs back to him (the user,
 * 2026-12-16: about 15 m).
 */
export const LEASH = 15;
/** Metres behind its owner's look, and to his side, of the spot it keeps: out of his line of fire. */
export const BEHIND = 4;
export const ASIDE = 2.5;
/** Metres a slot's floor may lie above or below its owner's for the slot to be taken. */
export const SLOT_STEP = 1;
/** m/s: an owner faster than this is on his way, and his escort sets off with him rather than wait. */
export const MOVING = 3;
/** Seconds ahead of its moving owner its slot is taken, where he will be: it keeps on his heels. */
export const LEAD = 0.5;
/** Metres round its fallen owner within which it stands guard over him. */
export const GUARD = 5;

/** The longest part of its owner's name its own takes ("Ludovic's escort" fits MAX_NAME). */
export const OWNER_CHARS = 7;
export const SUFFIX = "'s escort";
