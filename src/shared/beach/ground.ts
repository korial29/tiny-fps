import { noise } from '../maths/noise';
import { MID } from './constants';
import { CAMP, FRAME, HOLD } from './frame';

// ---------------------------------------------------------------------------------------------
// The relief: the sand and the seabed.

const c1 = (t: number) => Math.min(Math.max(t, 0), 1);
export const sm = (t: number) => c1(t) * c1(t) * (3 - 2 * c1(t));
const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

/** Metres between two nodes of the lattice. */
export const CELL = 4;
/** Where its rows of nodes lie along z: one on the centre line, so that every node has its twin (ZED / CELL is not whole). */
export const NODE = MID % CELL;
/**
 * Where the ground is level, x0, z0, x1, z1 (z in red's half) and the height: the way in to the
 * hold's door through the bank, the sand under the tip of the wing, the bunker's roof, the camp. Level for 6 m round each, so that
 * the lattice's triangles are, and back to the sand 6 m further; none within 12 m of the next.
 */
export const FLATS = [
  [57, 132, 61, 138, HOLD.floor - 0.95],
  [56, 171, 66, 175, 1.3],
  // The bunker's roof under the forest's glade and the trees east of it (FOOT in beach/bunker.ts),
  // both sides of the centre line.
  [148, MID, 192, MID + 12, 6],
  [44, 209, 76, 229, CAMP],
];
/** The furrow the hull ploughed: how deep on its line, and how high the bank of sand thrown up on each side, 12 m off it. */
export const FURROW = [1.5, 1.2];

/**
 * The height of the ground at a lattice node. The beach: the water's surface is y 0 and the sand
 * meets it at x 30, rises to 2.5 m at the trees and goes on up under them; the bed falls a metre
 * in ten, 3 m down at x 0, and keeps falling. Low dunes on the upper beach. The furrow along the
 * centre line from the waterline to the nose, a mound pushed up before the nose. The same on both
 * sides of the centre line. Only + - * /, Math.sqrt and the integer hash.
 */
export const at = (x: number, z: number): number => {
  const d = Math.abs(z - MID);
  let h = slope(x);
  // Dunes, from mid beach up: half a metre at most, none on the wet sand.
  h += dune(x, d);
  // The furrow and its banks, fading out into the water; the sand piled before the nose.
  h += furrow(x, d);
  h += mound(x, d);
  return level(h, x, d, FLATS);
};

/** The beach's slope across x: the sand from the waterline up to the trees, the bed falling out to sea. */
export const slope = (x: number): number => {
  const { shore, trees } = FRAME;
  return x > shore ? (2.5 * (x - shore)) / (trees - shore) : (x - shore) / 10;
};
/** The hand-made map's dunes at x and `d` from the centre line. */
export const dune = (x: number, d: number): number =>
  0.9 * sm((x - 46) / 24) * (noise(x / 13, d / 13, 5) - 0.45) * sm((d - 14) / 10);
/** The hull's furrow and its banks at x and `d` from the centre line. */
export const furrow = (x: number, d: number): number =>
  sm((x - FRAME.shore) / 14) *
  (1 - sm((x - 102) / 8)) *
  (FURROW[1] * c1(1 - Math.abs(d - 12) / 5) - FURROW[0] * (1 - sm((d - 2) / 7)));
/** The sand piled before the nose. */
export const mound = (x: number, d: number): number => 1.8 * c1(1 - far(x - 110, d) / 9);
/** The height `h` at x and `d` from the centre line brought level on each of `flats` (FLATS' form) and round it. */
export const level = (h: number, x: number, d: number, flats: readonly number[][]): number => {
  for (const [x0, z0, x1, z1, y] of flats) {
    const off = far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - MID - d, MID + d - z1, 0));
    h = y + (h - y) * sm((off - 6) / 6);
  }
  return h;
};

/** The ground walked on a relief of heights `f` (at()'s form), as walked() reads at(). */
export const walkedOn =
  (f: (x: number, z: number) => number) =>
  (x: number, z: number): number => {
    const [i, j] = [Math.floor(x / CELL), Math.floor((z - NODE) / CELL)];
    const [fu, fv] = [x / CELL - i, (z - NODE) / CELL - j];
    const h = (u: number, v: number) => Math.fround(f(CELL * (i + u), NODE + CELL * (j + v)));
    const [a, e] = [h(0, 0), h(1, 1)];
    return fu >= fv
      ? a + (h(1, 0) - a) * fu + (e - h(1, 0)) * fv
      : a + (h(0, 1) - a) * fv + (e - h(0, 1)) * fu;
  };

/** The ground as it is walked on: at()'s lattice in float32, each square two triangles, as ground() in relief.ts reads it. */
export const walked = walkedOn(at);
