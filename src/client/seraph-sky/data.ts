// Seraphfall's sky and motes in numbers (docs/SERAPH.md): the colours the sky's shader paints
// besides the def's (glsl.ts) and the embers' and feathers' counts, sizes and fades (motes.ts).
// Its landmarks stand in landmarks.ts. Metres unless said.

// --- glsl.ts ---

/**
 * What the haze's low layer weighs under SERAPH, in place of FOG_LAYER: the smoke that rises from
 * below is several times the haze at the keel, so the far pieces of the body sink into the abyss.
 */
export const ABYSS_LAYER = 3;
/**
 * The colours the shader paints besides the def's sky (the dusk gold round the Gate, the horizon's
 * amber): the bruise of the sky away from the Gate, the red the pit takes toward the Maw and the
 * horizon, the pit, and the calm sky seen through the Gate.
 */
export const BRUISE = [0.25, 0.13, 0.36];
export const EMBER = [0.24, 0.03, 0.02];
export const PIT = [0.016, 0.004, 0.008];
export const BEYOND = [0.15, 0.25, 0.5];

// --- motes.ts ---

/** Embers and feathers in the air's box, and embers over each fire. */
export const EMBERS = 200;
export const FEATHERS = 40;
export const SPARKS = 18;
/** Half the side of the box of air the motes wrap in, metres, and the distances from the eye a mote fades between: gone before it wraps. */
export const HALF = 11;
export const FADE = [5.5, 10.5];
/** The distances a fire's sparks fade between. */
export const FIRE_FADE = [45, 70];
/** The distances from the eye a mote fades in between: none on the eye itself. */
export const CLOSE = [0.3, 1.2];
/**
 * The least a mote's radius is, as a share of its distance from the eye: about two and a half
 * pixels across at 1080p. A mote farther than where its own size is that is drawn that wide and as
 * much fainter, so it dims instead of flickering between the pixels.
 */
export const PIXEL = 0.0026;
/** What an ember's opacity is multiplied by. */
export const GLOW = 1.4;
/** An ember's grey: over 1, so it stays brighter than white for the bloom. */
export const HEAT = 1.3;
/** Vertices a mote takes: an icosahedron, whose smooth normals make it a soft round dot to the smoke's shader. */
export const MOTE_VERTS = 60;
