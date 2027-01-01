// What capture the flag adds to the insurgent city (ctf.ts), to each side's yard alone: what its emblem stands on, and
// the crates blue climbs to the roofs by, as red does by the court's fire escapes. Drawn by client/revolt/bases.ts.
import type { Box, Vec3 } from './data';
import type { Gap, Hop } from './routes';

/** The flags: in the middle of each side's yard, a wall of the city's end behind. */
export const FLAGS: readonly [Vec3, Vec3] = [
  [-40.2, 0, 0.7],
  [40.6, 0, 8.6],
];
/** The emblems' plinths, at the side of each yard's way in. */
export const PLINTHS: readonly [Box, Box] = [
  [-37.6, -36.8, 0, 0.9, -4.3, -3.5],
  [38.2, 39, 0, 0.9, 6.6, 7.4],
];
/** Crates against the builders' shed: onto them, and from them onto its roof. No higher: a hand catches an edge 2 m over the feet, as they come down. */
export const STACK: Box = [38, 39.6, 0, 0.9, 12.4, 14];
/** A wall of sandbags on the open side of each, chest high: from behind it one holds the way in. */
export const WALLS: readonly [Box, Box] = [
  [-36.9, -36.2, 0, 1.05, -1.5, 0.7],
  [37.1, 37.8, 0, 1.05, -0.4, 2.6],
];
export const YARD: Box[] = [...PLINTHS, ...WALLS, STACK];

const [x, top] = [(STACK[0] + STACK[1]) / 2, STACK[3]];
/** From blue's yard to the south-east houses: the crates, the shed, the container in the street, the roof. */
export const STEPS_UP: Hop[] = [
  { from: [x, 0, 10.8], at: [x, 11.6], to: [x, top, 13] },
  { from: [x, top, 12.7], at: [x, 12.9], to: [x, 3.2, 15] },
  { from: [31.6, 2.6, 17], at: [30.1, 17], to: [26.6, 5.2, 17] },
];
export const OVER: Gap = {
  name: 'from the shed onto the container',
  a: [37.3, 3.2, 17],
  b: [31.7, 2.6, 17],
  run: 1.8,
  on: 0.9,
};
