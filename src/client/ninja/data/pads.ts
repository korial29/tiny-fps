// The ninja's shoulder pads' tuned numbers (pads.ts builds the lames from them).

/**
 * Each lame's rolled edge (the user, 2026-12-06: the lames merged into one flat face): within
 * `width` of its outline (m) its top turns down, `drop` at the very edge, and is drawn `light` times
 * the steel's colour (under 2, BAND's shade code), so each lame's edge catches the light over the one
 * under it.
 */
export const BEVEL = { width: 0.006, drop: 0.0035, light: 1.9 };
/** The shade of the lames' thickness: lit as their rolled edge's very edge. */
export const RIM = BEVEL.light;
