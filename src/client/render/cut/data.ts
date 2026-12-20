// The overhead view's cut-away (render/cut/, 2026-12-20): the tactics camera (demo/rts/) cuts the
// scenery over the runners open, so a squad under Landfall's palms and canopy or behind
// Seraphfall's chains reads from 15 to 70 m up. The numbers it is tuned by.

/** The most runners the scenery is cut open round: the uniform array's length and the loop's constant bound. */
export const CUT_SPOTS = 16;

/**
 * Metres over a runner's feet where the cut begins, and over how many more it reaches full: his
 * height and a little more, so the floor he stands on, the ferns round his legs and a wall's foot
 * beside him stay, and what stands over his head goes.
 */
export const CUT_LIFT = [2.3, 1.6];

/** The share of the cut's radius cut clean: past it, out to the radius, a dither keeps more and more of the scenery. */
export const CUT_CORE = 0.8;

/**
 * From how level a surface's normal is (its y, 0 to 1) to how clean its cut is: past the first a
 * floor's or a step's rim goes from dithered to cut clean by the second, where the stipple read as
 * noise on the ground (Seraphfall's stairs, 2026-12-20).
 */
export const CUT_FLAT = [0.6, 0.85];
