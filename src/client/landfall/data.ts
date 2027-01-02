// Landfall's sand, sea, far island, charred lumps and smoke in numbers (docs/BEACH.md), by the
// file that reads them; the reaches its renderer draws to are constants.ts'. Its layers' codes are
// here, which both the geometry and the shader read. Metres unless said.
import type { Pen } from '../drawn/stroke';

// --- shore.ts, water.ts and glsl.ts ---

/** The sand's layer: lit paint (its colour in c.x, c.y, c.w) that the shader grains, ripples and wets. No other material's band holds it. */
export const SAND = -1.09;
/**
 * How far over SAND a cove's grass (WorldDef.cove.turf) lifts the sand's layer at its fullest:
 * its share 0 to 1 times this, within SAND's band (±0.005), read back by the shader (turf.ts).
 */
export const TURF_BAND = 0.004;
/** How far under SAND the landing's mud (beachhead/trench/) puts the sand's layer at its fullest, its share 0 to 1 times this: the other half of SAND's band. */
export const MUD_BAND = 0.004;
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
/**
 * A terrace's tier (the user, 2026-12-18: tops that read against the dark forest floor, not bare
 * slabs): clean weathered stone, lighter than a strewn ruin (`shade`, of the palette's), no moss on
 * its body; a rim course on top, `rim` m deep, out past the faces by `out`, its edges chamfered
 * `bevel` deep and mossy (`moss`: the vertex's moss, which the stone's shader paints on what looks
 * up, the chamfers included).
 */
export const TIER = { shade: 1.02, rim: 0.26, out: 0.08, bevel: 0.13, moss: 0.2 };
/** A ruin's vertex's u (ruins.ts), below any rock's texture coordinate: granite.ts paints it as the ruins' stone. */
export const RUIN_MARK = -1000;
/**
 * A forest seed's plaza paved (flagstones.ts, the user, 2026-12-17: broken flagstones, grass and moss
 * between them): the slabs' side, on the joints' grid of the stone (granite.ts, 1.1 m); their bevel,
 * their top over the ground; the share missing, a fern growing in one; how far a slab sinks or tilts.
 */
export const FLAG = { side: 2.2, gap: 0.02, bevel: 0.04, top: 0.05, missing: 0.15, sink: 0.05 };

// --- drawn.ts: strokes in the beach's metal and wood ---
//
// The user, 2026-12-19 (Highline's hand-drawn detail, #937, and Tranquility's, #941, carried to
// Landfall after a painted-comic reference): the debris' and the wreck's metal (TEX.METAL, the
// heaps' plates; TEX.STEEL, the containers, the girders and the panels' sides) gets inked seams,
// rivet rows, a few scratches, chips along its seams and a few rust streaks; the wood (TEX.WOOD:
// the crates, the poles, the logs) grain strokes, inked plank seams and butt joints, and a knot or
// two. The wreck is old scrap on a beach (2026-12-19). Sand, sea,
// foliage, rocks and the hull's own paint (hulk/paint.ts HULL, drawn by the shader) stay bare.
// Colour only, on Landfall's own copy of the shared layers. Texels: 128 over a 2 m tile, 64 a metre.

/** The metal's seams: about 4 cm wide, swaying by under a texel, lifting off now and then. */
export const BEACH_SEAM: Pen = { width: 2.6, weight: 0.45, wobble: 0.8, wave: 40, gap: 0.14 };
/** A scratch, and a knot's rings: a texel wide, a little wavy, never lifting. */
export const BEACH_SCRATCH: Pen = { width: 1.1, weight: 0.4, wobble: 0.35, wave: 10, gap: 0 };
/** The wood's grain: under 3 cm wide, wavy, lifting often, so it reads as broken strokes. */
export const GRAIN: Pen = { width: 1.8, weight: 0.35, wobble: 0.6, wave: 18, gap: 0.3 };
/** A plank's seam or butt joint: a little finer than the metal's. */
export const PLANK_SEAM: Pen = { width: 2, weight: 0.4, wobble: 0.6, wave: 30, gap: 0.1 };
/** Rust's drips: about 3.5 cm wide, wavy, never lifting (stroke.ts streak()). */
export const DRIP: Pen = { width: 2.2, weight: 0, wobble: 0.5, wave: 14, gap: 0 };
/**
 * How far each stroke mixes toward the ink where it is full: the plates' (METAL) and the brushed
 * steel's seams and rivets, the scratches, the chips, the plank seams, the grain, the knots, and
 * the rust toward its colour.
 */
export const BEACH_INK = {
  plate: 0.72,
  steel: 0.55,
  scratch: 0.4,
  chip: 0.7,
  plank: 0.7,
  grain: 0.55,
  knot: 0.8,
  rust: 0.75,
};
/** How much of the surface's own colour (scaled by the shade) the ink takes: brown, tinted by what it lies on. */
export const [BEACH_TINT, BEACH_SHADE] = [0.3, 0.35];
/** Rust: an orange-brown, taking a little of the metal's own colour. */
export const RUST_RGB = [132, 66, 30];
export const [RUST_TINT, RUST_SHADE] = [0.2, 0.6];
/** Rivets each side of a seam: this far off it, this far apart, this radius (metres): the plates', then the steel's (sparser, on every other seam). */
export const PLATE_RIVETS = [0.05, 0.16, 0.018];
export const STEEL_RIVETS = [0.04, 0.24, 0.016];
/** A 2 m tile's scratches, chips along the seams, rust streaks (each up to RUST_RUN metres long and RUST_WIDE across): the plates', then the steel's. */
export const PLATE_MARKS = { scratches: 3, chips: 4, rust: 2 };
export const STEEL_MARKS = { scratches: 3, chips: 3, rust: 2 };
export const [RUST_RUN, RUST_WIDE] = [0.6, 0.1];
/** Which way down runs on the steel's tile, radians: toward -u, as the containers wear it upright (hulk/debris.ts CASE; seen on the debrisclose camera). */
export const STEEL_DOWN = Math.PI;
/** The wood's grain strokes a plank (each 0.4 to 1.1 m long) and its knots a tile (rings of 6 and 9.5 cm round a dark core, within its 25 cm plank). */
export const [GRAIN_STROKES, KNOTS] = [2, 2];
export const KNOT_RINGS = [0.06, 0.095];

/**
 * The court round a forest seed's flag (the user, 2026-12-18: the flags in the forest): the same
 * slabs from `inner` to `outer` metres of it (half sides; two and four slabs of FLAG.side), on its
 * home's level floor; none on the base's painted square (render/vision.ts zones(), 4.2 m), which
 * lies on the ground.
 */
export const COURT = { inner: 4.4, outer: 8.8 };

// --- Who holds a camp (crest.ts, the user, 2026-12-23: one banner and one statue a camp) ---

/**
 * The share of its colours a banner glows at here, chosen on renders of 0.5, 0.7 and 0.9 in the beach's
 * noon (blue's front in the sun, red's against it) and in the forest's shade: 0.5 is dull beside the
 * sand, 0.9 turns the red to orange.
 */
export const CREST_LAMP = 0.7;
/** The banners' cloth, red's and blue's (Tranquility's, moonbase/data.ts CLOTHS). */
export const CREST_CLOTHS = [
  [0.8, 0.08, 0.06],
  [0.05, 0.12, 0.5],
];
/**
 * What a banner hangs from, metres: the radius of its mast and of its beam, how far over the cloth
 * the beam is, how far the strut under it runs, and the lashings' heights on the tent's pole.
 */
export const GALLOWS = { mast: 0.085, beam: 0.06, over: 0.07, strut: 1.1, ties: [1.1, 2.7] };
/** How far a home's two posts lean out at the top, metres. */
export const RAKE = 0.12;
/**
 * The banner of a camp on the sand: its width, its height in widths, the tip of its foot over the
 * camp's sand (over any class's head at the top of a jump, 4.25 m the xeno's, and the tent's ropes), how far it hangs before the beam
 * and past the mast.
 */
export const CAMP_BANNER = { width: 2.2, tall: 1.9, foot: 4.3, reach: 0.2, gap: 0.45 };
/**
 * The statue of a camp on the sand, on a rock of its own past the headland's wall (EDGE.cape, a
 * wall to 40 m from the sea's end to the forest): the rock's x, how far past the wall its middle
 * is, its radius, height and seed; how deep the statue's foot is set in its top, half its width.
 */
export const OUTCROP = { x: 52, past: 8, R: 6.5, H: 6.2, seed: 7, sunk: 0.35, scale: 5 };
/**
 * The banner of a forest seed's home: as CAMP_BANNER, but low, for nobody gets to it: `inside` the
 * trees' solid by more than a body's reach; `side`: how far from the clearing's corners.
 */
export const HOME_BANNER = {
  width: 2.1,
  tall: 1.9,
  foot: 1.75,
  reach: 0.18,
  inside: 0.45,
  side: 2.5,
};
/**
 * The statue of a forest seed's home: half its width (the second where the
 * trunks or a low solid leave no place for the first), its height in half widths, how far inside the
 * solid its middle is (all of it in there, before the palms' first row), how far behind
 * its middle, within its own thickness, the solid has to be as high as its head, how far from the banner and
 * from the clearing's corners it stands.
 */
export const HOME_STATUE = {
  scales: [1.7, 1.45],
  tall: 2.1,
  inside: 0.9,
  stop: 0.3,
  apart: 4.6,
  side: 1.8,
};
/**
 * The boxes the palms' trunks stay out of, `free` metres clear (no trunk may pierce the statue nor its
 * block, the user, 2026-12-23): half the width and depth from a height to another. The statue's, any
 * faction's, in its half widths from its foot; the banner's with its posts, in metres from the ground.
 */
export const KEEP_OUT = {
  free: 0.06,
  statue: [
    [0.9, 0.41, 0, 0.55],
    [0.75, 0.44, 0.55, 1.05],
    [0.99, 0.41, 1.05, 2.1],
    [0.1, 0.52, 1.05, 2.1],
  ],
  banner: [1.5, 0.2, 0, 6.2],
};
/** The share of its colours that statue glows at: the crowns keep the sun off it (the user, 2026-12-23: too dark there, the Terran star above all), chosen on renders of 0.3 to 0.6: 0.3 is grey on a bright day, 0.6 reads as a lamp at dusk. */
export const HOME_GLOW = 0.4;
/** The block of the ruins' stone under it: half its width and depth, its height and the least of it where the trees' solid is low, its rim course (its height and lip), its bevel, shade and moss. */
export const ALTAR = {
  w: 1.05,
  d: 0.55,
  h: 1.6,
  least: 0.8,
  rim: 0.3,
  lip: 0.1,
  bevel: 0.07,
  shade: 0.95,
  moss: 0.35,
};
