// The Hunter's skinned pieces as numbers (animation.ts poses them).

/** How far a strip's line keeps from a thigh's bone, metres, and the step and the most it swings out, radians. */
export const [STRIP_CLEAR, STRIP_STEP, STRIP_MOST] = [0.115, 0.2, 1.8];

/**
 * Where the skin inside his upper arm goes over from the chest to the arm (the user, 2026-12-23: a
 * man's anatomy): from `x` out, over `wide`, and from the height `y` down over `high`. It stayed on the
 * chest down to 1.45 m and jumped there: a sharp corner under the lifted arm. Over the height `ribs` the
 * trunk's skin ends at `flank`.
 */
export const PIT_BEND = { x: 0.215, wide: 0.03, y: 1.63, high: 0.1, ribs: 1.3, flank: 0.23 };
