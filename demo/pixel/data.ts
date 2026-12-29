// The tuned numbers of the pixel-art proof of concept (demo/pixel.html): a marine drawn at low
// resolution with banded light, hue-shifted shadows, outlines and crease highlights, after the
// look of t3ssel8r's 3D scenes. Each can be overridden by a URL parameter where noted. The bands'
// colours (SHADE, LIGHT, SKY_BANDS) are the game's pixel mode's too: one copy, there.
export { LIGHT, SHADE, SKY_BANDS } from '../../src/client/render/pixel/data';

// The lit bands, the look the user chose for the game on 2026-12-15 and replaced there by an even
// light on 2026-12-29 (render/pixel/data.ts SUN_GAIN): the proof of concept keeps them.
/** Lit bands of the cel shading (`bands`), the darkest one the shadow. */
export const BANDS = 4;
/**
 * Added to N·L times (bands - 1) before it is floored into a band: over 0.5 the lit bands reach
 * further round the forms, so most of him reads lit and the cool shadow band stays a rim.
 */
export const BAND_LIFT = 0.7;

/** The scale PPM is tuned at: screen pixels per game pixel there. */
export const SCALE = 4;
/** The scale the page opens at (`scale`): the user's pick, 2026-12-15 (210 px tall marine). */
export const DEFAULT_SCALE = 2;
/** The pixel view's canvas in CSS pixels; its low-res target is this over SCALE. */
export const VIEW = [720, 540] as const;
/** Game pixels per metre at the default zoom: the 1.8 m marine some 105 pixels tall. */
export const PPM = 58;

/** The camera: degrees round from his front (`angle`), positive to his left, and its pitch down. */
export const ANGLE = 35;
export const PITCH = 30;
/** The height the camera looks at, metres over his feet. */
export const LOOK_AT = 0.95;
/** The level of detail drawn (`lod`): 3 the close one, 1 near, 0 far. */
export const LOD = 3;
/** Degrees a second of the slow turntable (`spin=1`). */
export const SPIN = 30;
/** Run speed for `anim=run`, m/s: he moves on, the camera follows him. */
export const RUN_SPEED = 6;

/** The sun: from where it shines (world, normalised in the code), its warm colour and power. */
// High and from the camera's upper left at the default angle: his face and chest lit, the
// shadow falling behind him to the right.
export const SUN_DIR = [0.45, 0.95, -0.65];
export const SUN = [1.08, 0.98, 0.82];
/** Cool, bluish ambient from the sky above and a warmer bounce from the ground below. */
export const SKY = [0.36, 0.42, 0.62];
export const BOUNCE = [0.34, 0.27, 0.22];
/** The sun's shadow map: texels a side, the box it covers (metres), and the depth bias. */
export const SHADOW_SIZE = 1024;
export const SHADOW_BOX = 1.6;
export const SHADOW_BIAS = 0.012;

/** Every albedo is lifted towards white by this much: no pure black fill. */
export const DARK_LIFT = 0.07;

/** The outline: a depth step over OUTLINE_DEPTH metres to a neighbour behind draws one. */
export const OUTLINE_DEPTH = 0.12;
/** Its colour: the pixel's own albedo darkened to this and saturated by OUTLINE_SAT. */
export const OUTLINE_DARK = 0.35;
export const OUTLINE_SAT = 1.4;
/** A crease (convex normal step) over CREASE_MIN screens the pixel by CREASE_LIGHT of the light. */
export const CREASE_MIN = 0.25;
export const CREASE_LIGHT = 0.4;
/**
 * The crease threshold at a scale: finer pixels sample the normal closer, so the step between two
 * of them is smaller for the same edge; it falls in proportion (0.25 at 4, 0.125 at 2).
 */
export const creaseOf = (scale: number) => (CREASE_MIN * scale) / SCALE;
/** Creases only where both pixels face the camera this much (view normal z): none at the rim. */
export const CREASE_FACING = 0.35;
/** The bias that picks one side of a crease, so it is one pixel wide (the view-space normal). */
export const CREASE_BIAS = [1, 1, 1];

/** Palette ramps (`palette=1`): hues, saturations and values kept. */
export const HUES = 18;
export const SATS = 8;
export const VALUES = 9;

/** The ground: a flat disc under him that takes his shadow, its colour and radius. */
export const GROUND = [0.42, 0.52, 0.33];
export const GROUND_R = 1.1;
/** The background behind him: a pale sky, so his outline reads against it. */
export const BACK = [0.6, 0.68, 0.76];
/** His team colour (the game's red). */
export const TEAM = '#e23b3b';

/** First person (`fp=1`): the look (yaw 0 faces -z, pitch radians up) and the field of view (degrees, vertical, as the game's). */
export const FP_YAW = 0;
export const FP_PITCH = -0.05;
export const FP_FOV = 70;
/** The sun's shadow box round the view (half side, metres) and its depth bias (0 to 1 over 4 sides). */
export const FP_BOX = 30;
export const FP_BIAS = 0.0012;
/** In perspective an outline also needs a depth step of this share of the depth. */
export const FP_DEPTH_REL = 0.06;
/** Fog density per metre: the far roofs fade towards the sky. */
export const FP_FOG = 0.006;

/** The sky: a vertical gradient from the horizon to the zenith, cut into SKY_BANDS bands (the fog's colour is the horizon's). */
export const HORIZON = [0.74, 0.8, 0.86];
export const ZENITH = [0.5, 0.63, 0.84];
/** The map's albedo under its texture (the game's grey roofs read pale with the warm light). */
export const MAP_VALUE = 0.88;
/** Highline's roof slabs (surface/ids.ts ROOF): 1 m by 50 cm in a running bond; their joints darken by this. */
export const ROOF_SLAB = [1, 0.5];
export const SEAM_DARK = 0.72;
/** On skin a crease needs this many times the threshold: the face's small forms make none. */
export const SKIN_CREASE = 3;
