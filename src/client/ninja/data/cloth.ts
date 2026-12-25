// The cloth under the ninja's belt as numbers (cloth/tabard.ts, cloth/panels.ts; the user,
// 2026-12-25, on the archer of the Dictator's scene). Metres, colours linear; the levels of detail
// are close, near, far.

/**
 * The tabard: its width, its length, how much its rounded end rises to its sides, its hem's width and
 * how far that stands over the cloth; how far off the body it hangs, how far down its top is bent
 * round the waist (under the belt); its soft folds, how many across it and how deep; its columns and
 * its pieces down.
 */
export const TABARD = {
  w: 0.118,
  len: 0.4,
  end: 0.045,
  hem: 0.009,
  up: 0.0015,
  off: 0.008,
  wrap: 0.09,
  folds: 2.5,
  deep: 0.0032,
  cols: [10, 6, 2],
  rows: [8, 6, 3],
};
/** Its cloth, a shade bluer and lighter than the suit, and its hem's and folds' shades. */
export const TABARD_CLOTH = [0.15, 0.178, 0.226];
export const HEM = 0.55;
export const FOLD_SHADE = 0.16;

/**
 * The side panels: their two ends round the waist from the front (degrees), the left's then the
 * right's, each from its front edge back; their length, how far they flare in front and behind (not
 * at the sides: the hands hang there, their palms 23 cm from the middle), how far off the body they
 * are hung and kept (more: a piece is straight, the body under it round), and how much less at the
 * very sides, where the thigh's capsule is wider than the thigh (the user, 2026-11-24: clear of the
 * hands), and at their hem, under the hands, so the thigh stays in; how much shorter their back corner is than their front one, and how round both are; their
 * columns and pieces down.
 */
export const PANEL = {
  ends: [
    [-46, -152],
    [46, 152],
  ],
  len: 0.31,
  flare: 0.13,
  off: 0.006,
  clear: 0.022,
  side: 0.038,
  hem: 0.027,
  slant: 0.1,
  round: 0.12,
  cols: [10, 6, 3],
  rows: [5, 4, 2],
};
/** Their cloth, a shade under the suit's so the tabard and the trousers read beside it. */
export const PANEL_CLOTH = [0.076, 0.089, 0.114];
/** Their leather edge: its width as shares of the panel's width and length, how far it stands over the cloth. */
export const BINDING = { u: 0.042, v: 0.05, up: 0.002 };

/**
 * The pouch on the right panel, in shares of the panel across and down: its middle, its half width and
 * half height, how far it stands out (m), how square its outline is (a superellipse's exponent), its
 * points round; its flap's foot (a share of its half height, down from its middle).
 */
export const POUCH = {
  at: [0.5, 0.52],
  half: [0.155, 0.17],
  deep: 0.03,
  square: 4,
  round: [20, 12, 8],
  flap: 0.1,
};
export const POUCH_CLOTH = [0.12, 0.098, 0.078];
/** The slanted leather straps it hangs by, from under the belt to its corners: [from, to], across and down the panel; their half width across and how far they stand over the cloth. */
export const POUCH_STRAPS = [
  [
    [0.02, 0.03],
    [0.38, 0.42],
  ],
  [
    [0.9, 0.03],
    [0.62, 0.42],
  ],
];
export const POUCH_STRAP = { half: 0.024, up: 0.0038 };
