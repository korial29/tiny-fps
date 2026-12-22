// The drawing of Seraphfall's open tactics maps in numbers (the shared gen/open/seraph/, the user,
// 2026-12-22): the sanctuary's floor, its edges over the lava, its ruins and what lies round it.
// Metres and linear RGB unless said.
import type { Vec3 } from '../../mesh';
import { LAVA } from '../../../shared/gen/open/seraph/data';

// --- floor.ts ---

/**
 * A surface's flags by SURF: how long and wide, how much a flag's tone strays from the next, how
 * dark its joint is (0: none), and the share of them that are weathered (the stone's cracks and
 * stains per pixel); the others are plain, so that the floor stays calm from above.
 */
export const FLAGS = [
  { long: 4, wide: 3, stray: 0.16, joint: 0.66, old: 0.3 },
  { long: 3, wide: 2, stray: 0.16, joint: 0.6, old: 0.3 },
  { long: 4, wide: 4, stray: 0.1, joint: 0.7, old: 0.2 },
  { long: 3, wide: 2.5, stray: 0.14, joint: 0.62, old: 0.2 },
  { long: 3, wide: 2, stray: 0.14, joint: 0.5, old: 0.2 },
  { long: 5, wide: 5, stray: 0, joint: 0, old: 1 },
];
/** A joint's width. */
export const JOINT = 0.09;
/** Every so many courts' flags one is of a darker marble, a chequer's memory. */
export const CHEQUER = 0.8;
/** The basalt's heat (matter.ts basalt()): its cracks barely glow, so that it reads as floor and not as lava. */
export const ASH_HEAT = 0.2;

/** Inlays and lines on the floors, over them by LIFT. */
export const LIFT = 0.02;
export const [KERB, INLAY]: Vec3[] = [
  [0.62, 0.56, 0.45],
  [0.7, 0.46, 0.12],
];
/** A plane's pad: a wheel of gilt, its rings' radii, its spokes; a jeep's bay: half its width and length. */
export const PAD = { rings: [6.2, 4.4], w: 0.3, sides: 40, spokes: 8 };
export const BAY = { w: 1.7, l: 2.9, t: 0.18 };

// --- edges.ts ---

/** The walls' limestone, the parapets', their coping's, the dark of a blind arch, the bridges' iron. */
export const WALL: Vec3 = [0.36, 0.32, 0.27];
export const PARAPET: Vec3 = [0.5, 0.46, 0.39];
export const COPING: Vec3 = [0.74, 0.69, 0.59];
export const SHADE: Vec3 = [0.13, 0.11, 0.1];
export const IRON: Vec3 = [0.2, 0.19, 0.2];
/** The coping: how far out each side, how high, its chamfer. */
export const CAP = { out: 0.08, up: 0.14, cut: 0.07 };
/** The walls down to the lava by rows: the height, the tone, how much of the lava's glow they take. */
export const DROP: [y: number, tone: number, glow: number][] = [
  [0, 1, 0],
  [-3, 0.85, 0.04],
  [-8, 0.62, 0.25],
  [LAVA - 12 + 0.6, 0.5, 0.7],
  [LAVA - 12 - 0.6, 0.5, 1],
];
export const LICK: Vec3 = [0.85, 0.27, 0.06];
/** The buttresses down those walls: their pitch, width and depth, where their heads slope from and to under the floor. */
export const BUTTRESS = { pitch: 9, w: 1.5, out: 1.1, head: [-1.6, -3.6] };
export const CORNICE = { out: 0.3, from: -0.95, to: -0.35 };
/** The blind lancets along a parapet's floor side: their pitch, width, foot, springing and point. */
export const LANCET = { pitch: 1.7, w: 0.8, foot: 0.16, spring: 0.55, point: 0.86 };
/** The posts along a parapet: their pitch, the least wall with one, half a post's side, its height and its cap's; every other bears a flame. */
export const POST = { pitch: 11, least: 6, half: 0.38, high: 1.75, cap: 0.65 };
export const FLAME: Vec3[] = [
  [1.5, 0.62, 0.14],
  [1.6, 1.2, 0.5],
];
/** A bridge's arch under its deck: how far it hangs at its middle and at its feet. */
export const ARCH = { crown: 1.5, foot: 7, steps: 10 };

// --- clumps.ts ---

/** The glass of a shrine's blind windows, lit from within, and of a wall's: amber and wine. */
export const GLASS: Vec3[] = [
  [0.95, 0.5, 0.12],
  [0.5, 0.1, 0.2],
];
/** A basalt outcrop's columns: their radius, their heights in its middle, round it and at its rim, their colour. */
export const CRAG = {
  r: 0.62,
  tall: [2.7, 4.1],
  mid: [1.3, 2.1],
  low: [0.6, 1.4],
  rgb: [0.17, 0.15, 0.15],
};
/** The stacks that stand in the lava between the isles: the same columns, thicker, their heights over the floor. */
export const STACKS = { r: 0.95, tall: [3.3, 5.2], low: [2.4, 3.3] };
export const SLATE: Vec3 = [0.16, 0.17, 0.21];

// --- around.ts ---

/** The lake: how far past the map it runs, its tone; the crater's rim round it: its foot's distance past the map, its peaks' least and most, its points round. */
export const LAKE = { past: 150, tone: 0.5 };
export const CRATER = { from: 62, wide: 95, low: 10, high: 46, round: 72, rings: 7 };
/** Heaven's chains: how far off the map's side, how far their tops lean out and along, how high those are: past the clouds, no end seen. */
export const CHAIN = { at: 70, lean: [170, 70], rise: 300 };
