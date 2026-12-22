// The drawing of Tranquility's open tactics maps in numbers (the shared gen/open/moon/, the user,
// 2026-12-22): the levelled ground, the banks and bowls of its craters, its plates, its gear and
// the plain round it. Metres and linear RGB unless said.
import type { Vec3 } from '../../mesh';

// --- field.ts ---

/** The cells kept round the map in the field, and how many times its distances are softened: the outline the banks follow. */
export const FIELD = { pad: 40, soften: 5 };

// --- ground.ts ---

/** The ground's tiles, and how light it is: its mean, its slow swells, its mottle, the packed ways, the paler patches, what a crater threw out. */
export const GROUND_TILE = 2.5;
export const TONE = { mean: 0.98, swell: 0.16, mottle: 0.1, way: -0.36, patch: 0.14, thrown: 0.2 };
/** The stone's texture on the ground: its scale, its turn, how far it is pulled about and how slowly. */
export const WEAVE = { scale: 0.62, turn: 0.45, pull: 3.4, slow: 0.11 };
/** How far from a crater's lip its ejecta lie. */
export const THROWN = 9;
/** The bank round every opening and the site's edge: how far out over it from the wall's line, how high. The wall itself is a metre high and half a metre thick, inside that line (gen/open/walls.ts); before it a low skirt a boot sinks into, so that the ridge grows out of the ground. */
export const BANK: [out: number, up: number][] = [
  [-3.1, -0.03],
  [-2, 0.13],
  [-1.2, 0.42],
  [-0.66, 1],
  [-0.15, 1.2],
  [0.35, 1.04],
  [1, 0.35],
  [1.9, -0.9],
];
/** Where a bank without its skirt starts. */
export const SKIRT = -0.72;
/** What a bank's points stray by, up and out, and its light by point. */
export const STRAY = { up: 0.12, out: 0.16, skirt: 0.8 };
export const BANK_LIGHT = [1, 1.02, 1.06, 1.14, 1.2, 1.1, 0.95, 0.8];
/** The fall past the bank: how steep it starts, how deep a crater goes and the plain lies under the ground. */
export const BOWL = { from: 0.9, at: 0.35, steep: 1.35, crater: 7.5, plain: 12 };
/** The light of a bowl's bottom, of the plain. */
export const DEEP = 0.62;
export const FAR = 0.8;
/** The outline's points, one every so many metres. */
export const STEP = 1.4;
/** The tiles past the site: how far they go and their side, near, middle and far. */
export const RINGS: [out: number, side: number][] = [
  [20, 2],
  [120, 8],
  [560, 24],
];
/** The plain: its swells, its craters, the great crater's wall round it (from, to: metres past the site) and its height. */
export const PLAINS = { swell: 5, wall: [130, 330], high: 52, clear: 30 };
/** The stones along the banks: one every so many metres, their sizes. */
export const STONES = { every: 7, r: [0.16, 0.55] };

// --- plates.ts ---

/** Paint and lights on the plates and the ground, over them by LIFT. */
export const LIFT = 0.025;
export const [WHITE, AMBER, ORANGE]: Vec3[] = [
  [0.86, 0.87, 0.9],
  [0.95, 0.6, 0.14],
  [0.85, 0.3, 0.06],
];
/** The lights along a way: one every so many metres, half their side, their glow. */
export const BEACON = { every: 7, half: 0.17, rgb: [1.5, 1.15, 0.6] as Vec3 };
/** A square's kerb of steel round its plates. */
export const KERB: Vec3 = [0.34, 0.35, 0.38];
/** A plane's pad: its radius, its rings, its lamps; a jeep's bay: half its width and length, its lines. */
export const PAD = { r: 7, sides: 40, rings: [6.3, 3.6], w: 0.28, lamps: 16 };
export const BAY = { w: 1.8, l: 3, t: 0.16 };
export const DARK: Vec3 = [0.13, 0.135, 0.15];

// --- edges.ts ---

/** The raised pads' and the bridges' guard: its panel, its coping, the dark strip at its foot, the light under the coping. */
export const GUARD: Vec3 = [0.62, 0.64, 0.68];
export const COPING: Vec3 = [0.85, 0.86, 0.89];
export const LAMP: Vec3 = [0.55, 1.05, 1.5];
export const CAP = { out: 0.07, up: 0.1, cut: 0.05 };
/** The guards' panels: their pitch, the gap between two. */
export const PANEL = { pitch: 3, gap: 0.12 };
/** The struts under a raised pad's side and down a bridge's. */
export const STRUT = { pitch: 6, w: 0.45, out: 0.28 };
export const STEEL: Vec3 = [0.3, 0.31, 0.34];

// --- clumps.ts ---

/** The base's coats: a module's hull, its dark bands, gold foil, the solar cells, the cargo's paints. */
export const HULL: Vec3 = [0.8, 0.81, 0.84];
export const FOIL: Vec3 = [0.72, 0.45, 0.1];
export const CELLS: Vec3 = [0.035, 0.06, 0.2];
export const CARGO: Vec3[] = [
  [0.72, 0.32, 0.08],
  [0.7, 0.71, 0.74],
  [0.16, 0.3, 0.45],
];
/** A lit window's glow. */
export const WINDOW: Vec3 = [1.25, 0.95, 0.5];

// --- around.ts ---

/** The base's domes past each end, off the site: across and out from the site's edge, their radius; no higher than 13 m over the ground (the planes fly from 20). */
export const DOMES: [across: number, out: number, r: number][] = [
  [-27, 25, 15],
  [22, 22, 11],
];
