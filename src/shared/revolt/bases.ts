// What capture the flag adds to the insurgent city (ctf.ts), to each side's yard alone: what its emblem stands on, and
// the crates blue climbs to the roofs by, as red does by the court's fire escapes. Drawn by client/revolt/bases.ts.
import type { Box, Vec3 } from './data';
import type { Gap, Hop } from './routes';

/**
 * The flags: in the middle of each side's yard, a wall of the city's end behind. Red's stands aside from the main
 * street's line: a metre further south (z 0.7) the street sees it from 60 m, and its men were shot down from there.
 */
export const FLAGS: readonly [Vec3, Vec3] = [
  [-41, 0, -0.4],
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
/**
 * Sheets on a rope between the lamps of the court's street, over the heads: they hide its flag from the roofs, which
 * look down on it from twice as many places as on blue's. [z0, z1, the foot's height]
 */
export const ROPE = { a: [-36.6, -6.5], b: [-36, 3.2], y: 3.55, t: 0.06 } as const;
export const SHEETS: readonly (readonly [number, number, number])[] = [
  [-6.1, -3.95, 2.1],
  [-3.85, -1.5, 1.98],
  [-1.35, 0.95, 2.04],
  [1.1, 2.95, 1.96],
];
/** The rope's x at `z`. */
export const ropeX = (z: number): number =>
  ROPE.a[0] + ((z - ROPE.a[1]) / (ROPE.b[1] - ROPE.a[1])) * (ROPE.b[0] - ROPE.a[0]);
export const YARD: Box[] = [...PLINTHS, ...WALLS, STACK];
/** The sheets, as what stops a body and a shot. */
export const CLOTHS: Box[] = SHEETS.map(([z0, z1, y]) => [
  ropeX(z0) - ROPE.t,
  ropeX(z1) + ROPE.t,
  y,
  ROPE.y,
  z0,
  z1,
]);

const [x, top] = [(STACK[0] + STACK[1]) / 2, STACK[3]];
/** From blue's yard to the south-east houses: the crates, the shed, the container in the street, the roof. */
export const STEPS_UP: Hop[] = [
  { from: [x, 0, 10.8], at: [x, 11.6], to: [x, top, 13] },
  { from: [x, top, 12.7], at: [x, 12.9], to: [x, 3.2, 15] },
  { from: [31.8, 0, 11.6], at: [31.8, 12.9], to: [31.4, 2.6, 15] },
  { from: [31.6, 2.6, 17], at: [30.1, 17], to: [26.6, 5.2, 17] },
];
/**
 * From the avenue to the station's street and back: over the car across its north end, come at along the
 * street. The cars parked along the kerb are met sideways at a run, and missed.
 */
export const NOSE: Hop[] = [
  { from: [-27.2, 0, -18.1], at: [-28.9, -17.7], to: [-31.1, 1.33, -17.1] },
  { from: [-31.4, -0.1, -13.8], at: [-31.4, -15.3], to: [-31.1, 1.33, -17.1] },
];
/** Down from the houses by the bridge, along the back lane towards each flag: straight off the edge, one lands on its bench or its planters. */
export const DOWN: Hop[] = [-1, 1].map(e => ({
  from: [e * 8.9, 4, 14.1],
  at: [e * 11.5, 13.7],
  to: [e * 15.5, 0, 12.4],
}));
export const OVER: Gap = {
  name: 'from the shed onto the container',
  a: [37.3, 3.2, 17],
  b: [31.7, 2.6, 17],
  run: 1.8,
  on: 0.9,
};
