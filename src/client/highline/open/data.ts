// The drawn-only dressing of an open tactics map on the roofs (the shared gen/open/, the user,
// 2026-12-22): its tuned numbers. Metres and linear RGB unless said.
import type { Vec3 } from '../../mesh';

/** Paint on the floors, over them by LIFT: a lane's edge, its dashes, a plaza's inlay, a landing pad's, a parking bay's. */
export const LIFT = 0.02;
export const PAINT: Record<'edge' | 'dash' | 'inlay' | 'pad' | 'bay', Vec3> = {
  edge: [0.62, 0.62, 0.58],
  dash: [0.7, 0.66, 0.5],
  inlay: [0.1, 0.42, 0.4],
  pad: [0.75, 0.6, 0.16],
  bay: [0.62, 0.62, 0.58],
};
/** A plane's pad: its ring's radius, width and sides, the H's half height, half width and stroke. */
export const PAD = { R: 6.2, W: 0.35, SIDES: 32, H: 2, HW: 1.2, T: 0.45 };
/** A jeep's bay: half its width, half its length, its lines' width. */
export const BAY = { W: 1.7, L: 2.9, T: 0.16 };

/** A bridge's deck, thick, as its box (gen/open/highline/data.ts DECK). */
export const DECK_T = 0.9;

/** The parapets' coping: how far it stands out each side and up. */
export const COPING = { OUT: 0.07, UP: 0.09 };
/** The bands of the walls down to the street: the cornice under the floor, then a sill a storey down to DEEP. */
export const BAND = { OUT: 0.32, HIGH: 0.7, STOREY: 4, SILL: 0.3, SILL_OUT: 0.16, DEEP: -42 };
/** The pilasters down those walls: their pitch, width and depth. */
export const PIER = { PITCH: 6, W: 0.7, OUT: 0.24 };
/** The light strip along the foot of a deck's side and under a well's coping: its height, thickness and colour. */
export const STRIP = { H: 0.12, T: 0.04, RGB: [1.4, 0.8, 0.3] as Vec3 };
/** The lamp posts on the parapets: a pitch along a wall, the wall's least length, a post's height and arm, the lamp's colour. */
export const LAMP = { PITCH: 18, LEAST: 8, HIGH: 3.4, ARM: 0.9, RGB: [1.5, 1.05, 0.55] as Vec3 };

/** The leaves' greens, and the trunks'. */
export const GREENS: Vec3[] = [
  [0.13, 0.27, 0.07],
  [0.18, 0.32, 0.09],
  [0.1, 0.23, 0.08],
];
export const BARK: Vec3 = [0.24, 0.16, 0.1];
/** A hedge's tufts: the step between two and their radius over half its depth. */
export const TUFT = { STEP: 0.62, R: 1.12 };
/** A grove's trees: their least and most height. */
export const TREE = { LOW: 5, HIGH: 7 };
/** A container's ribs: pitch, width, how far proud. */
export const RIB = { PITCH: 0.45, W: 0.18, OUT: 0.05 };
/** A bridge's girders under its deck, deep and wide. */
export const GIRDER = { DEEP: 1.5, W: 0.5 };
