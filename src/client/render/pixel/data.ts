// The pixel-art mode's numbers (render/pixel/).

/**
 * CSS pixels to an art pixel, along each side: 2, as the merged demo (demo/pixel.html, scale 2)
 * that the user chose the look on (2026-12-15). One art pixel is 4 device pixels on a 2x screen.
 */
export const ART = 2;

/**
 * The outline: drawn on the near side of a depth step, where the neighbour stands more than
 * OUTLINE_STEP metres plus OUTLINE_REL of the depth behind where the pixel's own surface would
 * put it (demo/pixel: 0.12 m, and 0.06 of the depth in first person).
 */
export const OUTLINE_STEP = 0.12;
export const OUTLINE_REL = 0.06;
/** Its colour: the pixel's own darkened to OUTLINE_DARK, its saturation times OUTLINE_SAT (demo/pixel). */
export const OUTLINE_DARK = 0.35;
export const OUTLINE_SAT = 1.4;
/**
 * A crease (the normal turning on one surface, convex) over CREASE_MIN brightens the pixel by
 * CREASE_LIGHT, its hue kept, where both pixels face the eye at least CREASE_FACING (the cosine):
 * none at a rim. CREASE_MIN, 1 - cos 40 degrees: the armour's panels turn more, the facets of a
 * smooth head less (demo/pixel's 0.125 lit every facet of the face, its 3 times for skin none).
 */
export const CREASE_MIN = 0.23;
export const CREASE_LIGHT = 0.35;
export const CREASE_FACING = 0.35;
/**
 * Which of the two pixels on each side of a crease draws it, so it is one pixel wide and unbroken:
 * the one that faces the eye more (a face seen at a grazing angle, the top of a box at eye height,
 * broke it into dots), at least CREASE_FACING, the other at least CREASE_RIM. When they face it
 * within CREASE_TIE of each other, the one CREASE_BIAS picks (n - m along it, demo/pixel's way): no
 * pair of axis normals is square to it.
 */
export const CREASE_RIM = 0.1;
export const CREASE_TIE = 0.05;
export const CREASE_BIAS = [0.31, 1, 0.57];
/**
 * The lines fade out with the distance, from FADE_NEAR to FADE_FAR metres, where the haze has
 * the far roofs: a line there would draw what the fog hides.
 */
export const FADE_NEAR = 40;
export const FADE_FAR = 120;
/** The enemies a frame marks with their team's colour (render/pixel/marks.ts), the nearest first. */
export const FOES = 16;
/** A foe's pixels: within FOE_REACH metres of his axis (his arms and his gun), from his feet to his head and a little over. */
export const FOE_REACH = 0.8;
/**
 * The foliage's lines (KIND.LEAF; the user, 2026-12-15: Landfall's forest read too busy): none
 * between two leaves or trunks and no crease, only its silhouette on the rest, fading out from
 * LEAF_FADE_NEAR to LEAF_FADE_FAR metres.
 */
export const LEAF_FADE_NEAR = 12;
export const LEAF_FADE_FAR = 35;
/**
 * A foe's outline (the user, 2026-12-15: it must read as his team's colour, on a red marine too):
 * the dark line on his edge as anyone's, and outside it, on the pixel beyond, his team's colour at
 * full value, its saturation times TEAM_SAT.
 */
export const TEAM_SAT = 1.5;
