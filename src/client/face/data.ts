// The face sprites' shapes and the mood's timings as numbers (sprite.ts, beast.ts, hunter.ts and
// mood.ts): pixels of the FW by FH sprite, seconds for the mood.

/** The sprite's middle column, between the two middle pixels. */
export const MID = 11.5;
/** The runner's head, an egg: its half width, its middle row, its half height above and below it. */
export const HEAD_RX = 9.6;
export const HEAD_Y = 15;
export const HEAD_UP = 13;
export const HEAD_DOWN = 12.6;
/** Her jaw narrows to the chin from this row, this much a row. */
export const JAW_FROM = 16;
export const JAW_NARROW = 0.05;
/** The outline round it, past this share of its radius (squared). */
export const OUTLINE = 0.84;
/** The xenomorph's head: a dome this half wide down to this row, round about this row and this half high; then the jaw narrowing this much over this many rows to a snout. */
export const BEAST_W = 8.6;
export const BEAST_DOME_TO = 12;
export const BEAST_DOME_Y = 11.5;
export const BEAST_DOME_H = 10.5;
export const SNOUT = 5.4;
export const SNOUT_LEN = 15;
/** The Hunter's head: this half wide, a dome round this row and this half high; his mandibles flared this wide; his chin narrowing this much a row past its first. */
export const HUNTER_W = 6.5;
export const HUNTER_DOME_Y = 12;
export const HUNTER_DOME_H = 9;
export const MANDIBLES = 8.5;
export const CHIN_NARROW = 0.5;
/**
 * The mood: a hit from nearer ahead than this (the side's share) enrages, and shows this long; a
 * grin, this long; the eyes glance somewhere new after this long, and up to this much longer.
 */
export const AHEAD = 0.5;
export const HIT_HOLD = 1;
export const GRIN_HOLD = 1.5;
export const GLANCE = 0.5;
export const GLANCE_MORE = 0.6;
