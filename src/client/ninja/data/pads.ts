// The ninja's shoulder pads' tuned numbers (pads.ts builds the lames from them).
import type { Hang } from '../../armor/bell/data';

/**
 * A lame, from the arm's joint at rest (metres, +x out): where it starts and ends across, its half
 * width fore and aft, and its height at its start.
 */
// A cap over the deltoid (the user, 2026-12-11: less wide, closer to a ninja; they read as a
// samurai's sode): 5.5 cm past the joint, 7.5 cm each side. Smaller again (the user, 2026-12-25:
// keep them but smaller, as sober as the archer of the Hyoko intro): 3.6 cm past it, 5.8 each side.
export const LAMES = [
  [-0.046, 0.036, 0.058, 0.05],
  [-0.054, 0.021, 0.052, 0.057],
  [-0.062, 0.006, 0.046, 0.064],
];
/** How far a lame rises to its point, how far its edges fall from its crease, and its thickness. */
// Its point no longer kicks up (the user, 2026-11-17: fold it down onto the arm): it turns down, RISE under 0.
export const [RISE, FALL, THICK] = [-0.015, 0.075, 0.005];
/** Where along a lame it is widest. */
export const WIDE = 0.45;
/** How far a lame slopes down along the shoulder to its end. */
export const SLOPE = 0.085;
/** How far the lowest lame stays over the skin, and each one over the one under it. */
// 8 mm apart before (the user, 2026-12-25: lying close to the shoulder).
export const [CLEAR, STACK] = [0.014, 0.006];
/**
 * How far the lames' inner ends sit down onto the shoulder (m), whole at the first of the places
 * `x` across, none from the second: the sky showed under them by the neck.
 */
export const SEAT = { drop: 0.009, x: [-0.055, -0.015] };
/**
 * Each lame's inner end turns down past the one under it onto the jacket, the lowest first: how far
 * (m) on its crease, over its last `len` metres; at its corners `sides` less, and `aft` more behind
 * and less in front, over the strap (the user, 2026-12-25: the pads floated, the sky under their
 * inner edge).
 */
export const LIP = { drop: [0.0065, 0.012, 0.018], len: 0.009, sides: 0.007, aft: 0.0025 };
/**
 * The padding under the lames, a dark band from their undersides into the shoulder: buried as he
 * stands, seen when a raised arm lifts the pad off the jacket, so that no sky shows under it. How deep it goes
 * (m), how far in from the lames' sides it runs (a share of their half width), how far along the
 * lowest lame it starts each side, and its shade of their steel.
 */
export const PADDING = { deep: 0.022, in: 0.9, along: [0.7, 0.5, 0.25, 0], shade: 0.3 };
/** And hers back up (m, her pads' size): her shoulder is fuller there. */
export const HERS = 0.006;
/** How round the lame's turn onto the shoulder is (m): the width of the smooth maximum. */
export const EASE = 0.012;
/**
 * The lames' front half: this much wider than their back half (the user, 2026-11-13: wrap the front
 * of the shoulders more), and falling this much further, down over the front of the shoulder.
 */
// 1.78 (the user, 2026-12-11) took their front edge 12 cm before the joint, 7 cm under it; no lower
// than the deltoid's middle now (the user, 2026-12-25).
export const FORE = { wide: 1.35, fall: 1 };
/** Their back half (the user, 2026-11-13: the pads go on behind too): as FORE, over the shoulder blade. */
export const AFT = { wide: 1.15, fall: 1.3 };
/**
 * How a lame falls from its crease to its edges, as a power of the way across: round over the
 * shoulder, not a roof's straight slope (the user, 2026-11-13: round the slope; it was 1.3).
 */
export const CROWN = 2;

/** The lames' steel: a slightly bluish slate (the user, 2026-12-25), never the blue team's blue. */
export const SLATE = [0.165, 0.176, 0.194];

/** Where the lacing's cords run across the lames (LACES.z's sense): two discreet pairs, fore and aft. */
export const CORDS = [-0.033, -0.026, 0.029, 0.036];

/**
 * Each lame's rolled edge (the user, 2026-12-06: the lames merged into one flat face): within
 * `width` of its outline (m) its top turns down, `drop` at the very edge, and is drawn `light` times
 * the steel's colour (under 2, BAND's shade code), so each lame's edge catches the light over the one
 * under it.
 */
export const BEVEL = { width: 0.005, drop: 0.0025, light: 1.9 };
/** The shade of the lames' thickness: lit as their rolled edge's very edge; the other plates' edges share it (kote, tekko, mask, armor/lip, armor/rim). */
export const RIM = BEVEL.light;
/**
 * What the pads hang on (armor/bell/bend.ts), as the marine's bell: all but whole on the collarbone at
 * their inner end, as the skin under them is, and turning with the arm toward their round end.
 */
export const HANG: Hang = { y: [0.098, -0.085], x: [-0.022, 0.088], tilt: 0.073, ride: 0.977 };
