// The orbital station in numbers (docs/MOON.md): its colours, glows and sizes, which its builders
// read. Metres unless said.

// --- computer.ts ---

export const CASE = [0.2, 0.22, 0.26];

export const COMPUTER_TOP = [0.42, 0.45, 0.5];

export const KEY_DARK = [0.05, 0.05, 0.06];

export const KEY = [0.3, 0.32, 0.36];

export const YELLOW = [0.95, 0.72, 0.08];

/** Bright and unlit: the bloom makes them glow. */
export const SCREEN = [0.08, 0.35, 0.8];

export const TRACE = [0.35, 0.9, 1.4];

export const LAMPS = [
  [1.6, 0.12, 0.08],
  [0.15, 1.4, 0.35],
  [1.5, 0.8, 0.12],
  [0.3, 0.6, 1.6],
];

export const COMPUTER_SIDES = 24;

// --- button.ts ---

/** Beyond this from the eye the button and the beacons are not drawn, metres. */
export const BUTTON_FAR = 160;

export const BUTTON_SIDES = 20;

export const RED = [1, 0.08, 0.05];

export const DIM = [0.45, 0.03, 0.02];

export const BASE = [0.1, 0.1, 0.12];

/** The cap's radius, its height up and pressed (m), and the seconds it takes to go down or up. */
export const CAP = { R: 0.2, UP: 0.13, DOWN: 0.04, MOVE: 0.15 };

// --- lamps.ts ---

/** Metres from the station within which its lamps light anything. */
export const LAMP_NEAR = 160;

// --- hull.ts ---

/** The plated hull's greys: the wall's panels, lighter plates, darker blocks, the trenches' floor. */
export const PLATE = [0.5, 0.51, 0.53];

export const LIGHT = [0.62, 0.63, 0.64];

export const BLOCK = [0.36, 0.37, 0.4];

export const FLOOR = [0.16, 0.17, 0.19];

/** The windows' light: warm white, unlit and over 1 so the bloom takes it. */
export const WINDOW = [1.5, 1.4, 1.05];

/** Columns round the body, as the wall's (satellite.ts). */
export const COLS = 72;

// --- satellite.ts ---

export const SILVER = [0.78, 0.8, 0.84];

export const GOLD = [0.95, 0.68, 0.22];

export const DARK = [0.06, 0.06, 0.07];

export const WHITE = [0.9, 0.9, 0.88];

export const CELLS = [0.14, 0.24, 0.55];

export const COPPER = [0.75, 0.42, 0.2];

/** The lens: bright and unlit, so the bloom makes it glow. */
export const LENS = [3.2, 0.35, 0.15];

export const PIPE = [0.55, 0.57, 0.6];

export const VALVE = [0.9, 0.45, 0.08];

export const PAINT = [0.95, 0.75, 0.1];

export const EXIT = [0.4, 2.6, 1.6];

export const AMBER = [2.6, 1.3, 0.25];

export const LAMP = [2.2, 2.3, 2.6];

// --- command.ts ---

export const WALL = [0.2, 0.22, 0.26];

export const FRAME = [0.5, 0.53, 0.58];

export const RIB = [0.13, 0.14, 0.17];

export const RAIL = [0.62, 0.65, 0.7];

export const COLLARED = [0.42, 0.44, 0.48];

export const SEAT = [0.1, 0.1, 0.12];

/** Bright and unlit: the bloom makes them glow. */
export const GLOW = [0.3, 0.45, 0.9];

export const PANEL = [0.55, 0.7, 1.1];

/** Segments round the window. */
export const COMMAND_SIDES = 48;
