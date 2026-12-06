// The bunker's numbers as drawn once, with Landfall's chunk (docs/BEACH.md): the colours, sizes
// and counts its builders read, by the file that reads them. Its plan (walls, stair, rooms) is the map's (shared/beach/bunker.ts).
// Metres unless said.

// --- hatch.ts ---

export const CONCRETE = [0.3, 0.3, 0.28];
export const HATCH_OLIVE = [0.26, 0.29, 0.19];
export const RIB = [0.3, 0.33, 0.23];
export const RUST = [0.26, 0.13, 0.06];
export const HATCH_STEEL = [0.27, 0.27, 0.26];
export const IRON = [0.14, 0.14, 0.15];
export const STENCIL = [0.44, 0.43, 0.37];
/** The numbers, small and faded on the east leaf. */
export const NUMBERS = '4 8 15 16 23 42';
/** How far past upright the leaves fell open, radians. */
export const OPEN = 0.35;
/** The worn paint's grid on each face, metres. */
export const CELL = 0.1;
/** The ribs across a leaf's outer face: how far up it from the hinge. */
export const RIBS = [0.35, 0.95, 1.55];
/** The hand wheel's radius on the inner face of the west leaf. */
export const WHEEL_R = 0.24;
/** The stencilled numbers' dot. */
export const STENCIL_DOT = 0.022;

// --- rooms.ts ---

export const OLIVE = [0.27, 0.33, 0.24];
export const CREAM = [0.66, 0.62, 0.5];
export const LINE = [0.75, 0.58, 0.12];
export const TUBE = [1.8, 1.8, 1.55];
export const HOUSING = [0.55, 0.55, 0.52];
export const STEEL = [0.32, 0.33, 0.33];
export const PIPE = [0.38, 0.22, 0.12];
export const MATTRESS = [0.58, 0.55, 0.45];
/** The blankets, a colour a bunk: orange, teal, mustard, brown, brick and avocado. */
export const BLANKETS = [
  [0.62, 0.25, 0.07],
  [0.08, 0.32, 0.33],
  [0.62, 0.48, 0.1],
  [0.3, 0.18, 0.09],
  [0.5, 0.14, 0.08],
  [0.33, 0.38, 0.12],
];
export const LOCKERS = [
  [0.2, 0.32, 0.45],
  [0.52, 0.18, 0.1],
  [0.25, 0.36, 0.2],
  [0.6, 0.45, 0.12],
];
export const WOOD = [0.36, 0.24, 0.13];
export const GUN = [0.08, 0.08, 0.09];
export const STOCK = [0.3, 0.17, 0.08];
export const CRATE = [0.25, 0.29, 0.16];

// --- shaft.ts ---

export const WALL = [0.4, 0.4, 0.38];
export const SEAM = [0.25, 0.25, 0.24];
export const TREAD = [0.44, 0.44, 0.42];
export const NOSE = [0.22, 0.22, 0.21];
/** The yellow nosing of the steps down into the computer room, as the floor's edge above. */
export const DOWN_NOSE = [0.85, 0.65, 0.1];

// --- terminal.ts ---

export const DESK = [0.34, 0.36, 0.35];
export const TOP = [0.5, 0.48, 0.42];
export const BEIGE = [0.58, 0.53, 0.42];
export const DARK = [0.04, 0.05, 0.05];
export const GLASS = [0.01, 0.05, 0.03];
export const KEY = [0.52, 0.48, 0.38];
export const YELLOW = [0.95, 0.72, 0.08];
export const CABINET = [0.55, 0.53, 0.47];
export const REEL = [0.12, 0.12, 0.13];
export const LAMPS = [
  [1.6, 0.15, 0.08],
  [0.2, 1.4, 0.35],
  [1.6, 0.9, 0.12],
];

// --- corpse.ts ---

/** His jumpsuit, white gone grey with the years; its legs and belt the same cloth. */
export const SUIT = [0.78, 0.77, 0.7];
/** His skin: pale, not white (the user, 2026-11-30). */
export const SKIN = [0.72, 0.6, 0.52];
/** His hair, grey gone white (the thin of it on his scalp shows half the skin through, corpse.ts). */
export const HAIR = [0.6, 0.61, 0.63];
export const INK = [0.05, 0.06, 0.07];
export const TAG = [0.85, 0.82, 0.7];
/** The jumpsuit's trimmings (its stitching is the cloth darkened, corpse.ts): its zip's steel, its webbing belt, an old stain. */
export const ZIP = [0.42, 0.42, 0.4];
export const BELT = [0.3, 0.27, 0.2];
export const STAIN = [0.56, 0.5, 0.36];
/** The name on his tag. */
export const NAME = 'DESMOND';
/** Where the chair stands in the plan, x from the computer room's far wall and z from the centre line, and its seat's height. */
export const SEAT = [-3.0, 1.4, 0.55];
/** The chair's back: how far behind the seat's middle its front is, its half width and its top over the floor. */
export const [CHAIR_BACK, CHAIR_HALF, CHAIR_TOP] = [0.22, 0.26, 1.07];
/** How far over the seat point the rider's pose sits on its cushion (gait/rover.test.ts' CUSHION). */
export const CUSHION = 0.13;
/** The skin's level of detail: the near one, as the wreck's captain. */
export const LOD = 1;
/** The prints' dot on his chest, metres: the emblem's and the tag's. */
export const [DOT, FINE] = [0.003, 0.0017];
/** The layer of an unlit glow: the light in his eyes, dropped. */
export const GLOW = -2;
/**
 * Where he lies (the user, 2026-11-30: on the floor by his chair, not in it), in the plan: on his
 * back, his feet this far west of the chair's middle, his hips this far along z from it. Clear of
 * the console east of the chair, where a runner presses the button.
 */
export const LIE = [0.4, 0.35];

// --- round.ts ---

/** Under this thickness, metres, a box stays square. */
export const MIN = 0.025;
/** The largest fillet, metres. */
export const MAX = 0.08;
