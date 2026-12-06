// Landfall's forest in numbers (docs/BEACH.md): the far canopy's rows, the islets' feet and the
// plants' colours, by the file that reads them. The line the forest starts at and its burn are
// constants.ts'. Metres unless said.

// --- canopy.ts ---

/** How far behind the line the far canopy's rows of points are. */
export const SPARSE = [
  0, 0.4, 0.8, 1.2, 1.7, 2.3, 3, 3.7, 4.5, 5.5, 6.5, 7.7, 9, 10.2, 11.5, 12.8, 14.2, 15.6, 17, 18.5,
  20, 21.6, 23.2, 25, 27, 29, 31.5, 34, 37, 40, 44, 49, 57, 65, 76, 88, 104, 120,
];

// --- islet.ts ---

/**
 * Where the foot starts to swell, over the water: a little above it, so the swell reads from a
 * runner's eye. Under the water it is drawn only, as the flare was (the swimmer goes through it).
 */
export const FOOT = 0.5;
/** How far down the foot swells to its full width (m). */
export const SWELL = 1.6;
/** The foot's rings, by their height over the water. */
export const FALL = [0.2, -0.2, -0.8, -1.7, -3];

// --- models.ts ---

export const BARK = [0.4, 0.33, 0.24];
export const HUSK = [0.3, 0.2, 0.08];
/** Fronds: young, grown, old. */
export const FROND = [
  [0.16, 0.34, 0.07],
  [0.1, 0.26, 0.06],
  [0.22, 0.29, 0.08],
];
