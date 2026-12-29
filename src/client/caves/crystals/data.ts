// The great crystals of the CRYSTALS part (the user, 2026-12-28: "crystals of every colour"; the level's finest sight),
// drawn only: clusters 1 to 5 m tall, each a light of its hue (light.ts). They stand where nobody walks: at a wall's
// foot, on the walls and the ceiling out of reach, off the brood's way over it (crystals.test.ts).
import type { Vec3 } from '../../mesh';
import type { Hue } from '../data';
import type { Pool } from '../rock/pools';

export interface Cluster {
  /** `foot`: at the foot of the wall nearest to `at`. `rock`: where the way from `at` to `to` meets the rock. */
  on: 'foot' | 'rock';
  at: Vec3;
  to?: Vec3;
  /** Its hue, and that of one crystal in four. */
  hue: Hue;
  mix: Hue;
  /** Metres of its tallest. */
  h: number;
  /** How many of its tall ones are snapped. */
  broken?: number;
  /** How strong its light is among the frame's: 0, none. */
  power: number;
  /** How strong in the rock's own, BAKE without it. */
  bake?: number;
}

/** A cluster's light: how strong among the frame's, metres it carries, and how strong it is in the rock's own. */
export const LIGHT = 2.8;
export const REACH = 12;
export const BAKE = 1.3;

const foot = (hue: Hue, mix: Hue, at: Vec3, h: number, broken = 0, power = LIGHT): Cluster => ({
  on: 'foot',
  ...{ at, hue, mix, h, broken, power },
});
const rock = (
  hue: Hue,
  mix: Hue,
  at: Vec3,
  to: Vec3,
  h: number,
  broken = 0,
  power = LIGHT,
): Cluster => ({ on: 'rock', ...{ at, to, hue, mix, h, broken, power } });

/** The hall's middle at a height: what the ways to the walls start from. */
const mid = (y: number): Vec3 => [17, y, -45];

/** The first dozen light the frame (data.ts LIT); a `0` at the end is one that only shines itself, by another's light. */
// Ice and violet where he comes in, embers to the south, green to the east where the gallery starts: one or two hues a
// side, as in "Revenant" (the user, 2026-12-28), not every one everywhere.
export const CLUSTERS: readonly Cluster[] = [
  // At the walls' feet: north, before him as he comes in, then south under the gallery's end.
  foot('ice', 'blue', [17.5, 9, -54.6], 5, 1),
  foot('violet', 'blue', [8.4, 9, -53], 4.6, 1, 1.8),
  foot('amber', 'red', [6, 9, -37], 4, 1),
  foot('red', 'amber', [14.6, 9, -30], 4.4, 1),
  // Tall by the ramp's foot (the user, 2026-12-29: the place itself has to show the way on).
  foot('green', 'teal', [21, 9, -53], 4.8, 1),
  // The walls, all round, over a leap's reach.
  rock('blue', 'violet', mid(14), [5, 16, -53], 4, 1),
  rock('ice', 'blue', mid(15), [13, 18, -57], 3.4, 0, 0),
  rock('green', 'teal', mid(16), [26, 18, -55], 4.6, 1),
  rock('green', 'teal', mid(17), [32, 20, -46], 4.8),
  rock('teal', 'green', [17, 17, -38], [31, 20.4, -35], 3),
  rock('amber', 'pink', [17, 15, -37], [3, 18.4, -36], 3.8, 1),
  rock('amber', 'red', [17, 14, -37], [11, 18.6, -26], 3.4),
  rock('violet', 'blue', [12, 15, -43], [2, 17.4, -43], 4, 0, 0),
  rock('green', 'teal', [17, 17, -38], [22, 25, -27], 2.4, 0, 0),
  // The ceiling: long ones between the stalactites, none over the way the brood crosses.
  rock('red', 'amber', [12.6, 15, -38], [12.6, 26, -38], 5, 1),
  rock('amber', 'pink', [21, 15, -37.6], [21, 26, -37.6], 4.6, 0, 0),
  rock('amber', 'red', [5.8, 14, -39.4], [5.4, 26, -39.4], 3, 0, 0),
  rock('blue', 'violet', [11, 15, -52], [10.8, 26, -52.6], 3.4, 0, 0),
  // Out of the pillar's flanks.
  rock('ice', 'blue', [10.4, 13.4, -45], [15.6, 13.6, -41.6], 2.2, 0, 0),
  rock('violet', 'blue', [20.4, 15.4, -40], [15.6, 15.6, -41.6], 2.4, 0, 0),
];

/** Still water on their floor, for them to shine in. */
export const MIRRORS: readonly Pool[] = [
  { p: [8.4, 9, -44.6], r: 1.05, long: 0.6, a: 1, b: 2 },
  { p: [14.6, 9, -51.6], r: 1.2, long: 2, a: 4, b: 1 },
  { p: [15.4, 9, -34.6], r: 1, long: 1, a: 2, b: 5 },
];

/**
 * One crystal: its rings along it (0 to 1), its edges' bevel (a share of a side), how bright it is from its root, lit
 * from within, up to its point, the tone from a face to the next, how bright its edges are, and how pale the hottest get.
 */
export const CUT = {
  rings: [-0.08, 0.1, 0.3, 0.52, 0.74],
  bright: [1.05, 0.8, 0.5, 0.42, 0.55, 0.85],
  bevel: 0.16,
  face: [0.45, 1],
  edge: 1.5,
  pale: 0.42,
} as const;
