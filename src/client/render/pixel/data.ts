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

// The light, the haze and the sky cut into bands (bands.ts), the numbers tuned on demo/pixel, the
// look the user chose (2026-12-15); the demo reads them from here (demo/pixel/data.ts).

/** Lit bands of the cel shading (the demo's `bands`), the darkest one the shadow. */
export const BANDS = 4;
/**
 * Added to N·L times (bands - 1) before it is floored into a band: over 0.5 the lit bands reach
 * further round the forms, so most of him reads lit and the cool shadow band stays a rim.
 */
export const BAND_LIFT = 0.7;
/**
 * The hue shift: the shadow band is the albedo times SHADE (cooler, a touch more saturated), the
 * brightest band the albedo times LIGHT (warmer); the bands between blend the two. The game keeps
 * each map's own exposure: it shifts the hue by them, each brought to a luminance of 1 (bands.ts).
 */
export const SHADE = [0.42, 0.45, 0.68];
export const LIGHT = [1.12, 1.04, 0.9];
/**
 * How much of that hue shift the game takes, 0 to 1: its maps' ambient is blue already (the sky's
 * H[0]), and the whole shift turned the shadows violet.
 */
export const HUE_SHIFT = 0.35;
/** The demo's sky: a vertical gradient from the horizon to the zenith, cut into this many bands. */
export const SKY_BANDS = 4;
/**
 * The haze in steps (bands.ts): the share of it a pixel takes rounded to a multiple of 1 / FOG_STEPS,
 * so the far roofs fade in flat layers rather than a smooth ramp.
 */
export const FOG_STEPS = 6;
/**
 * The game's sky cut into bands, per scenery (WorldDef.scenery, none for Highline): the clear sky's
 * gradient (SKY_RAMP, the horizon to the zenith) stepped along the root of the height, as it runs,
 * the horizon's band the horizon's colour and the top one the zenith's. 0: none; Seraphfall's sky
 * (seraph-sky/) is its own, round its gate, not that gradient.
 */
export const SKY_STEPS: Record<string, number> = { city: 8, moon: 8, beach: 8, seraph: 0 };
