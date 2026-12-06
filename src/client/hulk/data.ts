// The wreck's numbers (docs/BEACH.md): the hull's rows and stations, the nose and canopy, the
// tail's marks, the engine, the wings' foil, the hold, the seats and the trim, by the file that
// reads them. Its materials are in common.ts and beside the pieces that use them; the map's
// shapes (sections, tears, holes) are shared/beach's. Metres unless said.

// --- hull.ts ---

/** The heights over the axis the loft's rows run at, up a flank; then the edge of the back, the edge of a hole in it and its middle: half width, height. */
export const ROWS = [
  -7, -6.6, -6, -5, -4, -3, -2.05, -1.75, -0.9, 0, 1, 1.95, 2.25, 2.9, 3.6, 4.3, 5, 5.5, 6, 6.5,
];
export const BACK = [
  [2.75, 6.72],
  [2.5, 6.93],
  [2.3, 7],
  [0, 7],
  [0, 7],
];
/** The nose, x: where its canopy's rear arch stands, where the windscreen's foot is, its sensor's tip; and how far the tip droops. */
export const [ARCH, FOOT, TIP, DROOP] = [92, 104, 114, 2.4];
/** The nose's stations past the arch: narrow ones are the canopy's frame. */
export const AHEAD = [93.5, 95, 95.3, 98, 98.3, 101, 101.3, FOOT, 106.5, 109, 111.5, 113, TIP];
/**
 * The canopy's panes the crash broke, past the wall in the trees where nobody reaches: x0, x1
 * (stations of AHEAD), the heights over the axis (rows of ROWS) and the flank. The flight deck
 * shows through them.
 */
export const SHATTER = [
  [98.3, 101, 2.9, 5, 1],
  [98.3, 101, 3.6, 5.5, -1],
];
/**
 * How far a fairing's cap at a broken end stands back into its section: in the end's plane it
 * lay on the ring of the skin's thickness, and the two fought for the depth (2026-11-27).
 */
export const SET_BACK = 0.03;
/** The light left on burnt skin: dark, yet its panels' lines still read (at 0.1 it was a flat black void). */
export const BURNT = 0.22;

// --- marks.ts ---

/** The seven segments of a figure in a cell 1 by 2 (x0, y0, x1, y1), and the hull number's figures as bits of them. */
export const SEG = [
  [0, 1.75, 1, 2],
  [0.75, 1, 1, 2],
  [0.75, 0, 1, 1],
  [0, 0, 1, 0.25],
  [0, 0, 0.25, 1],
  [0, 1, 0.25, 2],
  [0, 0.875, 1, 1.125],
];
export const NUMBER = [63, 102, 91, 7];
/** A fin's outline, chord by height from its root's trailing end; and the one that snapped half way up. */
export const FIN = [
  [0, 0],
  [11, 0],
  [12.5, 1.2],
  [10.5, 8.5],
  [9.2, 10],
  [6.4, 10],
  [5.2, 8.8],
];
export const SNAPPED = [
  ...FIN.slice(0, 3),
  [11.6, 4.4],
  [10.2, 3.5],
  [9, 5.2],
  [7.4, 4],
  [5.9, 5.6],
  [3.3, 5.5],
];

/** An engine bell's profile ([radius, length] from its throat: 1.8 m long and 1.7 m at the lip), its sides round and its colour, dark (marks.ts). */
export const BELL_PROFILE: [number, number][] = [
  [0, -0.1],
  [0.7, -0.1],
  [1, 0.6],
  [1.5, 1.4],
  [1.7, 1.8],
  [1.5, 1.72],
  [0.6, 0.3],
  [0, 0.3],
];
export const BELL_SIDES = 14;
export const BELL_RGB = [0.15, 0.14, 0.14];

// --- engine.ts ---

/** The nacelle's radius, metres: its collision box is 2.5 m to each side and its back 2.5 m over its axis. */
export const NACELLE_R = 2.5;
/** Its points round: the seam at the bottom, under the water. */
export const ENGINE_ROUND = 24;
/** Where the fan stands along the axis, from the middle toward the intake; its blades, their hub's and their tips' radius. */
export const [FAN, BLADES, HUB, FAN_TIP] = [3.05, 22, 0.58, 1.97];
/** The fire stands on its back near the intake (FIRES in shared/beach/camp.ts): across, along. */
export const ENGINE_FIRE = [-1.5, 3.5];
/**
 * The nacelle from the nozzle's inside, out over its trailing edge, along the cowl, round the
 * intake's lip and into the duct to behind the fan: along the axis toward the intake, scale, how
 * flat its back is (1 the cowl's superellipse, 0 a circle) and how far its axis is raised. The
 * cowl's back stays at NACELLE_R over the axis: it is walked on, the armour lies on it.
 */
export const ENGINE_ROWS = [
  [-3.5, 0.72, 0.2, 0.3],
  [-4.2, 0.8, 0.5, 0.33],
  [-4.5, 0.84, 0.8, 0.35],
  [-4.5, 0.86, 1, 0.35],
  [-3.9, 0.92, 1, 0.2],
  [-3, 0.98, 1, 0.05],
  [2.2, 1, 1, 0],
  [2.75, 1, 1, 0],
  [3.75, 1, 1, 0],
  [4.15, 0.985, 0.9, 0],
  [4.4, 0.95, 0.7, 0],
  [4.5, 0.9, 0.5, 0],
  [4.45, 0.855, 0.3, 0],
  [4.25, 0.83, 0.1, 0],
  [3.8, 0.82, 0, 0],
  [FAN + 0.05, 0.82, 0, 0],
  [2.5, 0.82, 0, 0],
];
/** Each row's light, from the nozzle's inside to behind the fan: the rest of the cowl's is 1. */
export const ENGINE_LIGHT = [
  0.3, 0.45, 0.6, 0.85, 0.95, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.6, 0.45, 0.3, 0.2,
];
/** The rows of the outer cowl, of the team's band, the lip's front and the duct. */
export const [COWL, BAND, LIP, DUCT] = [3, 6, 9, 13];

// --- wings.ts ---

/** The aerofoil along the chord, from the trailing edge to the leading one: the chord's share, and how much of the wing's thickness is under the top there. Both edges are sharp. */
export const FOIL = [
  [0, 0],
  [0.08, 0.3],
  [0.3, 0.8],
  [0.55, 1],
  [0.8, 0.75],
  [0.95, 0.3],
  [1, 0],
];

// --- hold.ts ---

/** Where the luggage lies in each section's hold: x0 and x1 (the tail's is awash). */
export const LUGGAGE = [
  [1, 44.6, 73.4],
  [2, 82.6, 94.5],
];

// --- chair.ts ---

/** Heights of the shell's rings, closer together where the top rounds off. */
export const CHAIR_RINGS = [0, 0.2, 0.4, 0.55, 0.66, 0.78, 0.9, 0.98, 1.04, 1.08, 1.11, 1.12];
/** Points across each face of a ring, -1 to 1. */
export const ACROSS = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1];

// --- pilot.ts ---

/** His shirt, white; navy cap, its black peak and gold badge. */
export const SHIRT = [0.8, 0.81, 0.83];
/** How far over the seat point the rider's pose sits on its cushion (gait/rover.test.ts' CUSHION). */
export const CUSHION = 0.13;
/** A sixtieth of a second: a second of them settles the gait's springs. */
export const DT = 1 / 60;
export const GLOW = -2;

// --- scorch.ts ---

/** How far over the carpet's top the char lies: it hides the carpet under it, near and far. */
export const SCORCH_LIFT = 0.012;

// --- soot.ts ---

/** How far off the skin it lies, along its normal. */
export const SOOT_LIFT = 0.025;
/** How far it reaches past the edge for one metre of scorch.ts's bites. */
export const SOOT_REACH = 1.2;

// --- common.ts ---

export const STRIPE = [0.8, 0.3, 0.04];
/** How far a drift runs out from its box's foot, metres; and its rings across that, its points round each corner. */
export const [DRIFT_REACH, DRIFT_RINGS, DRIFT_ARC] = [1.3, 3, 3];

// --- seats.ts ---

/** The aisle's half width: nothing drawn only is nearer the line. */
export const AISLE = 2.9;
/** Where the rows stop: the galleys at the stern's bulkhead and before the nose's. */
export const GALLEY = 1.7;

// --- trim.ts ---

/** The bins' profile over the main deck's floor: their underside, the curved door, then a cove up to the ceiling. */
export const BIN = [
  [0, 2.05],
  [0.6, 2.0],
  [0.68, 2.12],
  [0.72, 2.45],
  [0.66, 2.78],
  [0.9, 3.25],
  [1.3, 3.58],
  [1.75, 3.7],
];
