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
/** Crates against the builders' shed: onto them, and from them onto its roof. */
export const STACK: Box = [38, 39.6, 0, 1.3, 12.4, 14];
export const YARD: Box[] = [...PLINTHS, STACK];

const [x, top] = [(STACK[0] + STACK[1]) / 2, STACK[3]];
/** From blue's yard to the south-east houses: the crates, the shed, the container in the street, the roof. */
export const STEPS_UP: Hop[] = [
  { from: [x, 0, 10.8], at: [x, 11.6], to: [x, top, 13] },
  { from: [x, top, 13], at: [x, 13.5], to: [x, 3.2, 15] },
  { from: [31.6, 2.6, 17], at: [30.1, 17], to: [26.6, 5.2, 17] },
];
export const OVER: Gap = {
  name: 'from the shed onto the container',
  a: [37.3, 3.2, 17],
  b: [31.7, 2.6, 17],
  run: 2.5,
  on: 0.9,
};
