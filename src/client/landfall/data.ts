// Landfall's sand, sea, far island, charred lumps and smoke in numbers (docs/BEACH.md), by the
// file that reads them; the reaches its renderer draws to are constants.ts', its layers' codes
// stay with their shaders. Metres unless said.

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

// --- smoke.ts ---

/** A ball's bands and slices: its outline fades to nothing in the shader, so few are enough. */
export const [BANDS, SLICES] = [4, 5];
/** Metres the top of a column has drifted inland for each metre it rose: the sea breeze. */
export const LEAN = 0.45;
/** The most a column's balls stand apart: a thin column needs no more to look round. */
export const GAP = 0.7;
/** The flames round a column's foot. */
export const FLAMES = 3;
