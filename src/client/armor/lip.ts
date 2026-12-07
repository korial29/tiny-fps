import { RIM } from '../ninja/data/pads';
// The profile of the steel rims and the size of the rivets on the ninja's armour: the breastplate's
// and back plate's (rim.ts) and, smaller, the face guard's (ninja/bezel.ts). Constants alone, so the
// guard takes them without the plates' code (which reads the guard's ideogram: an import cycle).

/**
 * The rim: how far in from the plate's edge it reaches and how high it stands over the plate (m).
 * Its profile across, from the edge in, each row [share of the width in, share of the height, its
 * slope's tangent (+ facing out of the plate), the shade of the band up to it]: off the top of the
 * plate's wall, its crest, and down onto the plate, darker. Its normals round it: two rows more
 * close up cost 8 000 vertices and looked the same.
 */
export const LIP = { w: 0.0085, h: 0.0024 };
export const ROWS: [number, number, number, number][] = [
  [0, 0, 2.5, 0],
  [0.32, 1, 0, RIM * 0.92],
  [1, 0.35, -0.25, 0.7],
];

/**
 * The rivets, close up only: their head's radius and height (m), how far in from the plate's edge
 * (past the rim), every how many degrees along its top and bottom (from `from` degrees off the
 * middle), and at its corners.
 */
export const RIVET = { r: 0.0026, h: 0.0016, in: LIP.w + 0.0045, step: 22, from: 11, sides: 6 };
