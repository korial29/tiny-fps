// The landing's scenery's tuned numbers (docs/ASSAULT.md, the user, 2026-12-19: no cubes or boxes on
// this map, every piece round or bevelled). Colours are linear RGB.

/** The hedgehogs' rusty steel, and how much a beam's shade wanders either way. */
export const RUST = [0.3, 0.13, 0.07];
export const RUST_WANDER = 0.25;
/** A hedgehog's beams: their half width across and their sides round (rounded square tubes). */
export const BEAM = { half: 0.11, sides: 8, e: 0.45 };

/** The sandbags' burlap, wet and darker at the foot, and how much a bag's shade wanders. */
export const BURLAP = [0.5, 0.42, 0.27];
export const BURLAP_WANDER = 0.22;

/**
 * The concrete's light: the seawall's, the casemates' and the tower's, darker where the sea wets
 * the seawall (up to `wet` m over the sand), and a little darker at a wall's foot.
 */
export const CONCRETE = {
  seawall: 0.4,
  casemate: 0.36,
  tower: 0.4,
  wet: 0.9,
  /** Metres a repeat of the texture, its panels (the main session, 2026-12-19: the 1 m grid read as tiles). */
  panel: 2.5,
  wallPanel: 3,
};

/** The ring of points round a swept section: how many, and its squareness (sweep.ts section()'s exponent). */
export const SECTION = { n: 16, e: 0.35 };

/**
 * The seawall's wave-return profile across it, from the sea's side to the land's: x from the line
 * (SEAWALL.x), y over the sand at its foot. The face curls out toward the sea at the top, a rounded
 * lip, a level top, a bevel, the back plumb.
 */
export const PROFILE: [number, number][] = [
  [-0.62, -0.6],
  [-0.62, 0.5],
  [-0.65, 1.05],
  [-0.73, 1.55],
  [-0.88, 2.0],
  [-1.06, 2.36],
  [-1.22, 2.6],
  [-1.2, 2.75],
  [-1.04, 2.82],
  [0.48, 2.82],
  [0.6, 2.72],
  [0.6, -0.6],
];
/** Metres along the seawall between two of its rings, and the rings round a run's rounded end. */
export const WALL_RING = 0.8;
export const WALL_END = 8;

/** The sod over a casemate's roof: the hill's grass grown back on the earth thrown over it. */
export const SOD = [0.17, 0.21, 0.08];

/** The flag on the command post's mast: its cloth, its size, its rows and columns. */
export const FLAG = { rgb: [0.24, 0.27, 0.16], long: 1.6, high: 1, cols: 8, rows: 4 };
/** The mast's and the dish's steel. */
export const STEEL = [0.42, 0.43, 0.45];
/** A slit's dark (a casemate's, the tower's). */
export const DARK = [0.03, 0.03, 0.035];
