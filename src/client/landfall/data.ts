// Landfall's sand, sea, far island, charred lumps and smoke in numbers (docs/BEACH.md), by the
// file that reads them; the reaches its renderer draws to are constants.ts'. Its layers' codes are
// here, which both the geometry and the shader read. Metres unless said.

// --- shore.ts, water.ts and glsl.ts ---

/** The sand's layer: lit paint (its colour in c.x, c.y, c.w) that the shader grains, ripples and wets. No other material's band holds it. */
export const SAND = -1.09;
/** The sea's layer: under -2.5 it casts no shadow, and the shader draws all of it. c.x is the water's depth there, metres. */
export const SEA = -5;
/**
 * How far over FRAME.water the sea's sheet is drawn, metres. The shader moves the waterline between
 * that and as much under the level (SWASH), so the sea runs up the sand and back around the level
 * the map knows.
 */
export const LIFT = 0.05;
/**
 * The seabed seen through the chop (GRAIN, #691): the bed's pattern and its caustics are looked up
 * where the wave's slope bends the view, as refraction does. `BEND` is how far a slope of 1 moves
 * the lookup per metre of water: six times the quarter of its surface's tilt water bends a ray by,
 * as the drawn chop's slopes (about 0.1) are a calm sea's, too small to read at a quarter; the
 * water counted is capped at `HOLD` metres, so the wobble is as strong over the whole visible
 * shallows, and it fades out from `FADE[0]` to `FADE[1]` metres deep, where the bed is lost in the
 * blue. Only the wobble, no light: the shine stays soft (#578).
 */
export const REFRACT = { BEND: 1.5, HOLD: 0.8, FADE: [1.5, 5] };

// --- shore.ts ---

/** Past the lattice on each side, metres: lines ever further apart, out to the far clip. */
export const RINGS = [16, 48, 120, 280, 600, 1100];
/** The seabed past the lattice falls this much a metre toward the open sea, down to DEEP. */
export const [FALL, DEEP] = [0.08, -40];
/** Dry sand, and the litter it turns to under the trees. */
export const [PALE, LITTER] = [
  [0.64, 0.59, 0.48],
  [0.3, 0.25, 0.15],
];
/** The far island's haze-green. */
export const ISLE = [0.1, 0.2, 0.12];
/** Its ridge: steps along it, how far out past the sea's edge, how wide along the beach, how high its crest, and how far its top leans back. */
export const ISLE_STEPS = 28;
export const ISLE_OFF = 840;
export const ISLE_WIDE = 560;
export const ISLE_HIGH = 70;
export const ISLE_LEAN = 60;
/** How many lumps, and how far from the centre line the furthest lie, metres. */
export const [LUMPS, STREWN] = [72, 17];

// --- smoke.ts and glsl.ts ---

/**
 * The smoke's layer: under -2.5 it casts no shadow, and the shader draws all of it. c.x is how far
 * up its column a point is (0 its foot, 1 its top; up its flame for a fire), c.y a number of its
 * column's own, c.w 1 on a flame.
 */
export const SMOKE = -6;

// --- smoke.ts ---

/** A ball's bands and slices: its outline fades to nothing in the shader, so few are enough. */
export const [BANDS, SLICES] = [4, 5];
/** Metres the top of a column has drifted inland for each metre it rose: the sea breeze. */
export const LEAN = 0.45;
/** The most a column's balls stand apart: a thin column needs no more to look round. */
export const GAP = 0.7;
/** The flames round a column's foot. */
export const FLAMES = 3;

/** The caustics' cyan-white (GLSL), times their strength lc where the sun reaches (water.ts WET; the pixel mode's steps, render/pixel/bands.ts). */
export const CAUSTIC_TINT = 'vec3(1.6,2.,2.2)';

/**
 * A forest seed's ruins (ruins.ts, the user, 2026-12-17: a Maya temple in ruins, weathered stone):
 * their edges' bevel, metres; each block's shade, from a range (granite.ts paints it); the shade
 * left at a block's foot, where damp and moss darken it over its lowest 1.5 m.
 */
export const BEVEL = 0.2;
export const SHADE = [0.58, 0.74];
export const FOOT_DAMP = 0.55;
/** A ruin's vertex's u (ruins.ts), below any rock's texture coordinate: granite.ts paints it as the ruins' stone. */
export const RUIN_MARK = -1000;
/**
 * A forest seed's plaza paved (flagstones.ts, the user, 2026-12-17: broken flagstones, grass and moss
 * between them): the slabs' side, on the joints' grid of the stone (granite.ts, 1.1 m); their bevel,
 * their top over the ground; the share missing, a fern growing in one; how far a slab sinks or tilts.
 */
export const FLAG = { side: 2.2, gap: 0.02, bevel: 0.04, top: 0.05, missing: 0.15, sink: 0.05 };
