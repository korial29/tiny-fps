// The gun hand's wrist kept within a man's reach as numbers (wrist.ts keeps it there): radians.

/**
 * How far a wrist bends (the user, 2026-12-08: "the wrist must not twist, keep the human body's
 * limits in mind; the arm should follow instead"): back toward the back of the hand (extension)
 * and toward the palm (flexion), toward the thumb (radial) and toward the little finger (ulnar).
 * A man's are about 70, 80, 20 and 30 degrees; these keep a margin inside them.
 */
export const EXTEND = (60 * Math.PI) / 180;
export const FLEX = (70 * Math.PI) / 180;
export const RADIAL = (15 * Math.PI) / 180;
export const ULNAR = (25 * Math.PI) / 180;

/**
 * Over what look down (radians below level) the wrist is brought within those limits: none at
 * level, so the guns keep the framing they were drawn for there (the user only asked about
 * looking down, 2026-12-08), all of it from 45 degrees down.
 */
export const WRIST_FROM = (45 * Math.PI) / 180;

/** How far past RADIAL and ULNAR poleWithin() lets a wrist go before it turns the elbow. */
export const SLACK = (5 * Math.PI) / 180;
