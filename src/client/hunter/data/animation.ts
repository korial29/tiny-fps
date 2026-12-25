// The Hunter's skinned pieces as numbers (animation.ts poses them).

/** How far a strip's line keeps from a thigh's bone, metres, and the step and the most it swings out, radians. */
export const [STRIP_CLEAR, STRIP_STEP, STRIP_MOST] = [0.115, 0.2, 1.8];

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
