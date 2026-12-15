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
 * A crease (the normal turning on one surface, convex) over CREASE_MIN screens the pixel toward
 * white by CREASE_LIGHT (demo/pixel at its scale of 2), where both pixels face the eye at least
 * CREASE_FACING (the cosine): none at a rim.
 */
export const CREASE_MIN = 0.125;
export const CREASE_LIGHT = 0.3;
export const CREASE_FACING = 0.35;
/**
 * The lines fade out with the distance, from FADE_NEAR to FADE_FAR metres, where the haze has
 * the far roofs: a line there would draw what the fog hides.
 */
export const FADE_NEAR = 40;
export const FADE_FAR = 120;
/** The enemies a frame marks with their team's colour (render/pixel/foes.ts), the nearest first. */
export const FOES = 16;
/** A foe's pixels: within FOE_REACH metres of his axis (his arms and his gun), from his feet to his head and a little over. */
export const FOE_REACH = 0.8;
