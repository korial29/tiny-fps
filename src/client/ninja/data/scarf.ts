// The cloth wound round the ninja's neck as numbers (scarf.ts), in the neck joint's frame: metres,
// -z the front.

/**
 * The cloth (the user, 2026-12-25, on the archer of the Dictator's scene, in place of the raised brown
 * collar of 2026-11-13): its foot on the shoulders and its top under the hood, each [half width, depth
 * in front, depth behind, height in front, height behind]; how many turns show, how much they slant
 * round the neck, how far a turn bulges and how much darker the crease under it is; how far its top
 * tucks in; the power of its flare from the neck to the shoulders.
 */
export const SCARF = {
  foot: [0.128, 0.112, 0.122, -0.03, -0.012],
  top: [0.081, 0.087, 0.086, 0.036, 0.072],
  turns: 2.6,
  slant: 0.34,
  bulge: 0.012,
  crease: 0.5,
  tuck: 0.02,
  flare: 1.5,
};
/** A shade over the suit's slate, under the hood's. */
export const SCARF_CLOTH = [0.105, 0.123, 0.157];
/** Points round it and up it: far, near, close. */
export const SCARF_DETAIL = [
  [8, 2],
  [14, 5],
  [22, 9],
];
