// HIGHLINE's layout (map.ts): one half is written (red's, z 120 to 240) and flipped across the line
// z = 120 for the other; what stands on the line is written once, symmetric by hand. The order of
// the brushes is part of the map: the flip pairs them by index and the client counts them.
// No DOM, no Node API.
import { TEX } from '../types';
import type { Brush } from '../world';
import { box, ladder, pad, roof, stairs } from './brushes';
import { BASE, ORANGE, RED, TEAL } from './constants';

type Vec3 = [number, number, number];

/** Red's half: z from 120 to 240, then flipped. */
export const half: Brush[] = [
  // Red Spire: the base tower, 26 m, glass, trimmed and bannered in red; crates to hide behind.
  roof(12, 212, 52, 240, 26, TEX.GLASS),
  pad(12, 26, 212, 52, 26.12, 212.5, RED),
  pad(12, 26, 239.5, 52, 26.12, 240, RED),
  pad(12, 26, 212.5, 12.5, 26.12, 239.5, RED),
  pad(51.5, 26, 212.5, 52, 26.12, 239.5, RED),
  pad(11.6, 12, 222, 12, 25.8, 232, RED),
  pad(28, 12, 211.4, 31, 25.5, 212, RED),
  box([19, 26, 222], [22, 27.4, 225], TEX.STEEL),
  box([42, 26, 222], [45, 27.4, 225], TEX.STEEL),
  box([29, 26, 229], [35, 27.1, 229.6], TEX.CONCRETE),
  // The Spine (high route): roofs at 26 m, the viaduct with its wall to run along, a catch roof
  // under each gap and a ladder back up.
  roof(6, 164, 26, 201, 26, TEX.GLASS),
  roof(6, 134, 26, 147, 26, TEX.GLASS),
  roof(6, 201, 26, 212, 19),
  roof(15, 147, 26, 164, 19),
  box([14, 26, 164], [15, 32, 196], TEX.PAINT, TEX.PAINT, TEAL),
  box([14, 18, 147], [15, 32, 164], TEX.PAINT, TEX.PAINT, TEAL),
  box([14, 26, 134], [15, 32, 147], TEX.PAINT, TEX.PAINT, TEAL),
  ...ladder(6, 201, 7, 0, 4, 19, [21.2, 23.4, 25]),
  // Under the viaduct: three platforms up to the south face of the first roof.
  ...[
    [18, 152, 22, 156, 21.2],
    [18, 158, 22, 162, 23.4],
    [23, 160, 26, 164, 25],
  ].map(([x0, z0, x1, z1, top]) => box([x0, 19, z0], [x1, top, z1], TEX.STEEL, TEX.CONCRETE)),
  box([20, 26, 178], [23, 27.3, 181], TEX.STEEL),
  box([8, 26, 176], [11, 27.2, 179], TEX.STEEL),
  box([8, 26, 190], [11, 27.3, 193], TEX.STEEL),
  box([20, 26, 140], [23, 27.3, 143], TEX.STEEL),
  // Midtown (middle route): the forecourt under the tower, its ladder up the tower's face, then
  // two roofs across short gaps, and a ladder from the forecourt up to the first Spine roof.
  roof(32, 186, 76, 209, 19),
  pad(32, 19, 207.5, 76, 19.1, 209, RED),
  ...ladder(33, 209, 7, 0, 3, 19, [21.2, 23.4, 25]),
  ...[
    [28, 196, 32, 200, 21.2],
    [28, 190, 32, 194, 23.4],
    [26, 184, 30, 188, 25],
  ].map(([x0, z0, x1, z1, top]) => box([x0, BASE, z0], [x1, top, z1], TEX.STEEL, TEX.CONCRETE)),
  roof(32, 166, 64, 182, 21.2, TEX.GLASS),
  roof(32, 140, 64, 161, 19),
  box([40, 21.2, 172], [44, 22.6, 176], TEX.STEEL),
  box([52, 19, 148], [57, 20.3, 151], TEX.STEEL),
  box([38, 19, 196], [41, 20.4, 199], TEX.STEEL),
  box([60, 19, 200], [63, 20.4, 203], TEX.STEEL),
  box([52, 19, 190], [58, 20.6, 194], TEX.STEEL),
  box([66, 19, 204], [72, 20.2, 207], TEX.STEEL),
  box([56, 21.2, 170], [60, 22.4, 174], TEX.STEEL),
  box([34, 19, 152], [37, 20.3, 156], TEX.STEEL),
  ...ladder(36, 135, 18, 0, 3, 15, [17.2, 17.2]),
  // From the plaza to the first Spine roof, four platforms along its face.
  ...ladder(6.5, 129, 6, 0, 4, 15, [17.2, 19.4, 21.6, 23.8]),
  // The Lowline (low route): roofs at 14.5 m, short gaps, a sign to slide under, the stairs.
  roof(76, 213, 100, 240, 14.5, TEX.STEEL),
  pad(76, 14.5, 238.5, 100, 14.6, 240, RED),
  roof(76, 185, 100, 209, 14.5),
  roof(76, 138, 100, 181, 14.5, TEX.GLASS),
  box([80, 15.7, 158], [96, 17.7, 162], TEX.STEEL, TEX.PAINT, ORANGE),
  box([82, 14.5, 234], [85, 15.9, 237], TEX.STEEL),
  box([91, 14.5, 190], [94, 15.9, 193], TEX.STEEL),
  box([80, 14.5, 204], [83, 15.6, 207], TEX.STEEL),
  box([78, 14.5, 170], [81, 15.9, 173], TEX.STEEL),
  box([92, 14.5, 146], [95, 15.7, 149], TEX.STEEL),
  box([92, 14.5, 222], [96, 15.8, 226], TEX.STEEL),
  ...stairs(0, 76, 52, 226, 232, 14.5, 26),
  ...stairs(0, 85, 76, 196, 202, 14.5, 19, 14.5),
];

/** What stands on the centre line, symmetric as written: the plaza, its dais and canopy, the beam. */
export const centre: Brush[] = [
  roof(6, 106, 62, 134, 15),
  roof(62, 106, 100, 134, 14.5),
  box([34, 15, 112], [54, 17.2, 128], TEX.CONCRETE),
  pad(38, 17.2, 116, 50, 17.3, 124, ORANGE),
  ...[
    [35, 113],
    [35, 126.2],
    [51, 113],
    [51, 126.2],
  ].map(([x, z]) => box([x, 17.2, z], [x + 0.8, 21.5, z + 0.8], TEX.STEEL)),
  box([34.6, 21.5, 112.6], [52.2, 21.9, 127.4], TEX.GLASS),
  box([14, 15, 114], [17, 16.5, 117], TEX.STEEL),
  box([14, 15, 123], [17, 16.5, 126], TEX.STEEL),
  box([56, 15, 114], [59, 16.5, 117], TEX.STEEL),
  box([56, 15, 123], [59, 16.5, 126], TEX.STEEL),
  box([15.35, 25.5, 106], [15.85, 26, 134], TEX.STEEL),
  // Two masts on the east terrace, tall enough to find the middle from either base. Slick: their
  // tops are no perch.
  { ...box([70, 14.5, 108], [70.8, 38, 108.8], TEX.STEEL), slick: true },
  { ...box([70, 14.5, 131.2], [70.8, 38, 132], TEX.STEEL), slick: true },
  box([66, 14.5, 110], [69, 15.9, 113], TEX.STEEL),
  box([66, 14.5, 127], [69, 15.9, 130], TEX.STEEL),
];

/** Where a team starts (brushes.ts row()): the front row's x, the back row's, and the roof they stand on. */
export const FRONT = [16, 22, 28, 34, 40];
export const BACK = [19, 31, 43];
export const DECK = 26;

/**
 * Health packs in red's half, one per stretch of a route: the Spine, the Midtown roofs (two) and
 * the Lowline, each away from the edges and the cover. Their twins are across the line, and the
 * plaza has a pair of its own.
 */
export const PACKS: Vec3[] = [
  [20, 26, 190],
  [48, 21.2, 172],
  [48, 19, 200],
  [88, 14.5, 198],
];

/** Ammo packs in red's half: two on the Spine, four in Midtown, three on the Lowline. Their twins are across the line, and the plaza has a pair. */
export const AMMO: Vec3[] = [
  [21, 26, 168],
  [16, 26, 140],
  [46, 19, 144],
  [36, 21.2, 178],
  [58, 19, 156],
  [64, 19, 196],
  [88, 14.5, 216],
  [88, 14.5, 172],
  [90, 14.5, 150],
];

/**
 * Rail cells in red's half, between the packs on every route: the Spine, two in Midtown, two on the
 * Lowline. Their twins are across the line, and one stands in the middle of the plaza.
 */
export const CELLS: Vec3[] = [
  [19.5, 26, 179],
  [46, 19, 152],
  [39.5, 21.2, 172],
  [88, 14.5, 186],
  [88, 14.5, 207],
];
