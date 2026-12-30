// The xeno's shared numbers as data (common.ts and the pieces read them).

/**
 * Its chitin: a near black with a cold sheen, one colour from the skull to the tail: a lighter head
 * drew a collar's line round the neck.
 */
// A duller mid dark grey (the user, 2026-12-08, after a reference sculpt: not blue, not black,
// light enough to read its ribs and plates; [0.06, 0.065, 0.078] before).
// Darker, and every piece's since 2026-12-13 (the user: all the elements of its body in the same
// colour, darker than now; the dome stays darker still): its skin, limbs, ribs, back, dorsal tubes,
// tail and stinger, neck pipes, hoses, cheek folds, face, jaw, lips and the belly under its dome
// ([0.3, 0.3, 0.31] before, each of those with its own). Not its dome (SHELL), teeth, gums, mouth
// (DARK) nor the dark points of its nails.
export const CHITIN_X = [0.12, 0.12, 0.124];
/**
 * Its chitin's sheen in the shader (frag.ts, only on its pixels, under the chitin's `kt`): the
 * highlight's strength and sharpness (0.22 and 40 before), and how much of the lit colour's tint
 * (the sky's blue on it) is taken out toward its grey. The user, 2026-12-08: a dull dark grey.
 */
export const CHITIN_SPEC = 0.16;
export const CHITIN_SHINE = 32;
export const CHITIN_GREY = 0.9;
/**
 * The hue that grey takes, its luminance kept: a little cold. Over the sky's reflection too, and
 * over its tubes, since 2026-12-13 (the user: one colour; the chitin facing up was navy, its tail
 * and its undersides a brown grey).
 */
export const CHITIN_HUE = [0.93, 1, 1.12];

/** Sides round a piece at each level of detail (far, near, the own body, close), by how fine it is. */
export const SIDES = [
  [3, 4, 5, 6],
  [3, 5, 7, 9],
  [4, 6, 9, 12],
];

/**
 * The xeno's ribbed tubes under its dome (2026-12-08, the user: head reshaped after a
 * reference sculpt; a dark blue-grey metallic): TUBE's grooves (mesh.ts) within its band, painted TUBE_TINT
 * instead of its grey.
 */
export const TUBE_BLUE = -1.193;
// Its chitin's own colour (2026-12-13, the user: one colour; [0.16, 0.19, 0.26] before).
export const TUBE_TINT = CHITIN_X;
/**
 * How bright the shader paints its tubes against its chitin (tubed()): they take little of the
 * sky's reflection and lie in the dome's shade, so at 1 they read darker than the rest of it.
 */
export const TUBE_SHADE = 2;
/**
 * The chitin on what the frame draws in the world's place (its own hands and skin, 2026-12-30), where
 * CHITIN's grain, laid by place, would swim: TUBE_BLUE held in the middle of a groove, so a smooth
 * tube's cold wet black, the same highlight as CHITIN's, no rings. Its red is that place, its green
 * how bright, WET_SHADE for the chitin's own tone; `tone` over 1 lighter.
 */
export const WET_AT = 0.0025;
export const WET_SHADE = 2.4;
export const wet = (tone = 1): number[] => [WET_AT, WET_SHADE * tone, 0];
/** The silvery light added on their crests (2026-12-08: bright edges). */
// Half as bright on the darker body (2026-12-13; [0.24, 0.26, 0.3] before).
export const TUBE_CREST = [0.12, 0.12, 0.124];
