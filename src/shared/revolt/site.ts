// The skyscraper being built, to the city's east: its floors, its crane, its hoist, its machines. As in data.ts,
// boxes are [x0, x1, y0, y1, z0, z1].
import { SITE, SLAB } from './data';
import type { Box } from './data';

export const SLABS: Box[] = [
  [24, 38, SITE.first - SLAB, SITE.first, -14, 8],
  [24, 38, SITE.second - SLAB, SITE.second, -14, -3],
  // The scaffolding's landings.
  [21.8, 24, SITE.first - SLAB, SITE.first, 0.8, 2.6],
  [21.8, 24, SITE.second - SLAB, SITE.second, -6.6, -4.6],
];
/** The guard-rails of the first floor: a roll out of the drop from the second ends 5 m on, and not over the edge. */
export const RAILS: Box[] = [
  [37.85, 38, SITE.first, 4.6, -3, 7.4],
  [28, 33, SITE.first, 4.6, 7.85, 8],
  [35.6, 37.4, SITE.first, 4.6, 7.85, 8],
];
/** Scaffolding decks: to the houses south and north of it. */
export const DECKS: Box[] = [
  // The first floor's south edge where one leaps, drawn out past the end of a roll.
  [24, 28, SITE.first - SLAB, SITE.first, 8, 9.2],
  [24, 28, 4.1, 4.4, 10.8, 13.5],
  [24, 28, 5.5, 5.8, -17, -14],
];
export const SITE_POSTS: Box[] = [
  ...[24, 30.7, 37.4].flatMap((x): Box[] => [
    [x, x + 0.6, 0, SITE.first - SLAB, -14, -13.4],
    [x, x + 0.6, 0, SITE.first - SLAB, -3.6, -3],
    [x, x + 0.6, 0, SITE.first - SLAB, 7.4, 8],
    [x, x + 0.6, SITE.first, SITE.second - SLAB, -14, -13.4],
    [x, x + 0.6, SITE.first, SITE.second - SLAB, -3.6, -3],
  ]),
  // The third floor's columns, begun.
  [37.4, 38, SITE.second, 9.4, -14, -13.4],
  [30.7, 31.3, SITE.second, 9.8, -14, -13.4],
  [37.4, 38, SITE.second, 9, -3.6, -3],
  [37.4, 38, SITE.first, 6.4, 7.4, 8],
  // The decks' poles.
  [24, 24.2, 0, 4.1, 10.8, 11],
  [27.8, 28, 0, 4.1, 10.8, 11],
  [24, 24.2, 0, 5.5, -17, -16.8],
  [27.8, 28, 0, 5.5, -17, -16.8],
  // The scaffolding's.
  [21.8, 22, 0, SITE.first - SLAB, 0.8, 1],
  [21.8, 22, 0, SITE.second - SLAB, -6.6, -6.4],
];
/** The tower crane, seen from the whole city: its mast, its jib over the quarter, its cab, its weight, its hook. */
export const CRANE: Box[] = [
  [40, 41.6, 0, 24, -17, -15.4],
  [14, 44, 24, 25, -16.7, -15.7],
  [39.8, 41.8, 25, 28, -17.2, -15.2],
  [38, 40, 22, 24, -17, -15.4],
  [41.6, 44, 22.4, 24, -17.2, -15.2],
  [20, 20.15, 15, 24, -16.3, -16.15],
  [18.8, 21.4, 14, 15, -16.9, -15.5],
];

/**
 * The skyscraper going on over the site, out of reach: its next floors, each smaller, on the columns begun under them;
 * and the hoist that serves them, its mast and its cage.
 */
export const UPPER: Box[] = [
  [27.5, 38, 12.2, 12.5, -14, -3.6],
  [29, 38, 16.2, 16.5, -14, -5],
  [30.6, 38, 20.2, 20.5, -14, -7],
];
export const RISERS: Box[] = [
  [37.4, 38, 9.4, 12.2, -14, -13.4],
  [30.7, 31.3, 9.8, 12.2, -14, -13.4],
  [37.4, 38, 9, 12.2, -3.6, -3],
  [37.4, 38, 12.5, 16.2, -14, -13.4],
  [30.7, 31.3, 12.5, 16.2, -14, -13.4],
  [37.4, 38, 16.5, 20.2, -14, -13.4],
  [30.7, 31.3, 16.5, 20.2, -14, -13.4],
];
export const HOIST: Box[] = [
  [38, 38.6, 0, 21, -12.3, -11.7],
  [38.6, 40, 0, 2.6, -12.8, -11.2],
];
/** What the builders left on the ground: a digger, a mixer, pipes, a drum of cable, cement, their cabin. */
export const MACHINES = {
  digger: [39.6, 41.4, 0, 2.2, 1.2, 4.9],
  mixer: [25.6, 27.2, 0, 1.7, -12.6, -11],
  pipes: [32.6, 36.2, 0, 0.95, -12.4, -11],
  spool: [26.2, 27.4, 0, 1.2, 2.6, 3.8],
  cement: [34.6, 35.9, 0, 0.85, 2.2, 3.5],
  cabin: [33.2, 34.3, 0, 2.3, 18.4, 19.5],
} satisfies Record<string, Box>;
