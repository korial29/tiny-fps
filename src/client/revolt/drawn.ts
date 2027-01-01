// Which of the city's brushes this chunk draws itself, piece by piece; the rest are drawn as they are, bevelled.
import {
  BARRICADES,
  BRIDGE,
  CANOPY,
  CRATES,
  FAR,
  FITTINGS,
  FLIGHTS,
  FOOTBRIDGE,
  FRONTS,
  GARRISON,
  GROUND,
  HALL,
  HOUSES,
  MARKET_POSTS,
  MARQUEE,
  SHOP,
  STALLS,
  TANKS,
} from '../../shared/revolt/data';
import { CRANE, DECKS, RAILS, SITE_POSTS, SLABS } from '../../shared/revolt/site';
import type { Box } from '../../shared/revolt/data';
import type { Brush } from '../../shared/world';

const key = ([x0, x1, y0, y1, z0, z1]: Box) => [x0, y0, z0, x1, y1, z1].join();
const { x, z0, z1, top, tower } = HALL;
const OWN = new Set(
  [
    ...GROUND.slice(1),
    ...FAR,
    ...FRONTS,
    ...FOOTBRIDGE,
    ...FITTINGS,
    ...GARRISON,
    ...BARRICADES,
    ...TANKS,
    BRIDGE,
    MARQUEE,
    ...CANOPY,
    ...CRANE,
    ...DECKS,
    ...RAILS,
    ...SITE_POSTS,
    ...SLABS,
    ...CRATES,
    ...MARKET_POSTS,
    ...STALLS,
    ...Object.entries(HOUSES)
      .filter(([k]) => k !== 'w2')
      .map(([, b]) => b),
    [-x + 0.6, x - 0.6, top, tower, z0 + 0.6, z1 - 0.6] as Box,
  ].map(key),
);

/** Whether a brush is inside a box. */
const inside = (b: Brush, [a0, a1, b0, b1, c0, c1]: Box) =>
  b.min[0] >= a0 &&
  b.max[0] <= a1 &&
  b.min[1] >= b0 &&
  b.max[1] <= b1 &&
  b.min[2] >= c0 &&
  b.max[2] <= c1;
/** Pieces of several brushes, drawn whole; the dens' and the hall's brushes stay, for their rooms, under what is drawn outside them. */
const WHOLE: Box[] = [
  [SHOP.x0, SHOP.x1, 0, SHOP.top, SHOP.z0, SHOP.z1],
  ...FLIGHTS.map((f): Box => [f.x0, f.x1, f.from, f.to, f.z0, f.z1]),
];

export const plain = (brushes: Brush[]) =>
  brushes.filter(
    b => !b.ghost && !OWN.has([...b.min, ...b.max].join()) && !WHOLE.some(w => inside(b, w)),
  );
