// The Hunter's wrist computer as numbers (computer.ts builds it): metres in the forearm's frame unless said.
import type { Vec3 } from '../../mesh';

/** The cannon's shots each cell counts, from the elbow's to the wrist's: HUNTER_CELLS in all. */
export const SHOTS = [4, 4, 4, 3];

export const ACROSS = Math.PI / 2;

// Aged pewter, paler on what stands out of it, dark in its hollows; black glass, red light.
export const METAL = [0.26, 0.27, 0.29];
export const EDGE = [0.4, 0.41, 0.44];
export const PALE = [0.66, 0.67, 0.7];
export const DARK = [0.13, 0.13, 0.14];
export const GLASS = [0.07, 0.07, 0.075];
export const DIM = [0.012, 0.012, 0.014];
export const RED = [1, 0.1, 0.06];

/** Where it lies on the bracer: from the wrist up the forearm, across it, out of its back. */
export const [Y0, Y1, HALF, BACK, OUT] = [0.03, 0.215, 0.034, 0.048, 0.068];
/** How far the lid is open from shut over the deck, radians: past upright. */
export const LID = 1.95;
/** The cells: their side, the bar between two, the elbow end of the first, their near edge. */
export const [CELL, BAR, C1, CZ] = [0.025, 0.004, 0.176, -0.006];
/** The skirt's radius round the forearm's axis. */
export const SKIRT = 0.056;
/** The fire key, in the forearm's frame (the right hand presses it). */
export const FIRE_KEY: Vec3 = [-OUT - 0.003, 0.045, 0];

/** A glyph's dash: where its middle is in its cell (to the right, up, 0 to 1) and its angle. */
export type Dash = [number, number, number];

/** `n` dashes on a circle of radius `r` from the angle `from`, each turned `turn` off its radius. */
const round = (n: number, r: number, from: number, turn: (k: number) => number): Dash[] =>
  Array.from({ length: n }, (_, k) => {
    const a = from + (k * 2 * Math.PI) / n;
    return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a), a + turn(k)];
  });

/** The four glyphs, each its dashes in the order they are lit, two a shot: the last go out first. */
export const GLYPHS: Dash[][] = [
  [...round(6, 0.31, 0, () => ACROSS), [0.42, 0.5, 1], [0.58, 0.5, -1]],
  [...round(6, 0.31, 0.52, k => (k % 2 ? ACROSS : 0.5)), [0.5, 0.41, 0], [0.5, 0.59, 0]],
  [...round(4, 0.33, 0.79, () => ACROSS), ...round(4, 0.14, 0, () => 0)],
  round(6, 0.3, 0.26, k => (k % 2 ? 0 : ACROSS)),
];
