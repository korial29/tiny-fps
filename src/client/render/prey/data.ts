// The xeno's sight of its prey up close (the user, 2026-12-27: "prey should glow from afar, but the
// closer you get, the more the effect fades, to leave only a yellow contour line up close").

/** Metres from the eye at which a prey in sight glows whole, as at any distance before, and at which nothing of the glow is left. */
export const GLOW_FULL = 12;
export const GLOW_GONE = 3;

/** The contour's width, a share of the picture's height (3 px at 1080), and its least, px: under it a line breaks up. */
export const LINE_WIDE = 1 / 360;
export const LINE_LEAST = 1.5;
/** How much of the glow is gone when the contour has its whole width: it grows from nothing at GLOW_FULL. */
export const LINE_WHOLE = 0.3;
/** Its yellow in the scene's linear light: under the bloom's threshold, a line and not a halo. */
export const LINE_RGB = [1, 0.82, 0.05] as const;
/** Its yellow in the pixel mode, whose lines' pass draws it over the finished picture (pixel/edges.ts). */
export const LINE_ART = [1, 0.8, 0.12] as const;

/**
 * Metres round a prey's axis where what moves keeps its own colours near (its arms, its gun, its
 * blood in the air, his whole body once he lies there), and where the grey-blue is whole again.
 */
export const TRUE_IN = 2;
export const TRUE_OUT = 3.5;

/**
 * Metres past a prey's middle, along the view, of the depth its contour is drawn at once seen:
 * behind all of its own body, before the sky and what is drawn after it.
 */
export const LINE_BEHIND = 2.5;
