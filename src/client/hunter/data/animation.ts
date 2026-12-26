// The Hunter's skinned pieces as numbers (animation.ts poses them).

/**
 * How the strips and the tassets under the belt lie on his thighs (the user, 2026-12-26: "the leather
 * straps pass through the thighs", 9 cm at a strafe: each kept the middle of its line 11.5 cm off the
 * thigh's bone, where the thigh is up to 14 cm thick, and nothing of its width). Metres and radians.
 */
export const SKIRT = {
  /** His thigh's skin the strips are kept off, by height at rest. */
  from: 0.64,
  to: 1.18,
  /** Further than this from the middle at rest is his arm, not his thigh; and how far apart the points of that skin lie. */
  wide: 0.27,
  cell: 0.036,
  /** The size of the patches of that skin a strip is told clear of whole. */
  patch: 0.12,
  /** How far over that skin they lie: over the net (10 mm) and the top strap (13 mm), and what the skin does between its points. */
  over: 0.022,
  /** A strip's inner face as a table: rows from its hinge down, columns across it. */
  rows: 8,
  cols: 5,
  /** Nearer a strip's hinge than this, under the belt, the thigh is held under the hinge's height: no turn clears it there. */
  near: 0.06,
  /** Past a strip's edges and its foot the thigh still pushes it, less by this for each metre: no jump as it comes under. */
  ease: 30,
  /** Closer to the hinge than `taut`, up to `give` of the thigh is cleared by holding the whole strip off it, not by its turn: a raised thigh's crease comes up to the belt. */
  give: 0.04,
  taut: 0.25,
  /** How much less it turns for the thigh right at the hinge, radians, and is held off for what passes its edges, by the ask left out. */
  slack: 1.8,
  soft: 0.2,
  /** The most a strip swings out. */
  most: 1.9,
  /** The fastest it falls back, radians a second, and comes back onto the belt, metres a second. */
  fall: 5,
  drop: 0.2,
  /** The most a strip stands out from the next one, and a tasset lies under a strip it covers. */
  apart: 0.25,
  under: 0.2,
};

/**
 * Where the skin inside his upper arm goes over from the chest to the arm (the user, 2026-12-23: a
 * man's anatomy): from `x` out, over `wide`, and from the height `y` down over `high`. It stayed on the
 * chest down to 1.45 m and jumped there: a sharp corner under the lifted arm. Over the height `ribs` the
 * trunk's skin ends at `flank`. Within `near` of the middle all that is `lift` higher (2026-12-25: the
 * armpit's fold raised), not out at the back of the arm, where the dreadlocks lie.
 */
export const PIT_BEND = {
  x: 0.21,
  wide: 0.035,
  y: 1.63,
  high: 0.1,
  lift: 0.035,
  near: 0.27,
  ribs: 1.3,
  flank: 0.23,
};

/**
 * How far out the bend at the shoulder moves for each metre over the joint (the user, 2026-12-24: the
 * bare shoulders drooped): the cap over it stays on the chest, as the collarbone's end does. All the
 * arm's, it turned in and down as he held his arms out: about 45 degrees from the neck's foot to the arm.
 */
export const CAP_BEND = 0.8;
