// The insurgent city's brushes (data.ts has the numbers): plain volumes, the first playable version
// (docs/UPRISING.md). Nothing stands in the relays' boxes nor in the hall's gate: src/shared/weak closes them.
import { TEX } from '../types';
import type { Brush } from '../world';
import {
  BARRICADES,
  BRIDGE,
  CANOPY,
  COLUMN,
  COLUMNS,
  CRATES,
  DENS,
  DOOR,
  FAR,
  FITTINGS,
  FLIGHTS,
  FOOTBRIDGE,
  FRONTS,
  GARRISON,
  GROUND,
  HALL,
  SIDE,
  HOUSES,
  MARKET_POSTS,
  MARQUEE,
  PLAZA,
  RELAYS,
  SHOP,
  STALLS,
  T,
  TANKS,
} from './data';
import { CRANE, DECKS, HOIST, RAILS, RISERS, SITE_POSTS, SLABS, UPPER } from './site';
import type { Box, Den, Flight, Vec3 } from './data';
import { CARS, boxesOf } from './cars';
import { PIERS, SOLIDS } from './solids';
import { PROPS } from './street';
import { TINT } from './tints';

/** A surface: its top's and its sides' textures, its tint. */
type Skin = readonly [top: number, side: number, tint: Vec3];
const SKIN = {
  street: [TEX.STONE, TEX.STONE, TINT.street],
  terrace: [TEX.STEEL, TEX.STEEL, TINT.terrace],
  west: [TEX.CONCRETE, TEX.CONCRETE, TINT.west],
  north: [TEX.CONCRETE, TEX.BRICK, TINT.north],
  east: [TEX.CONCRETE, TEX.CONCRETE, TINT.east],
  far: [TEX.CONCRETE, TEX.GLASS, TINT.far],
  base: [TEX.CONCRETE, TEX.CONCRETE, TINT.base],
  hall: [TEX.CONCRETE, TEX.CONCRETE, TINT.hall],
  plank: [TEX.WOOD, TEX.WOOD, TINT.plank],
  // A lamp's light takes the texture's own colour, not the tint: a dark one, or the barricades shine white under it.
  scrap: [TEX.ROCK, TEX.ROCK, TINT.scrap],
  mast: [TEX.STEEL, TEX.STEEL, TINT.mast],
  crane: [TEX.PAINT, TEX.PAINT, TINT.crane],
  awning: [TEX.METAL, TEX.METAL, TINT.awning],
} satisfies Record<string, Skin>;

const box = ([x0, x1, y0, y1, z0, z1]: Box, [top, side, tint]: Skin): Brush => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  top,
  side,
  tint,
});
const all = (boxes: readonly Box[], skin: Skin): Brush[] => boxes.map(b => box(b, skin));

/** What no body gets over and nothing holds on. */
const bound = (b: Brush): Brush => ({ ...b, sheer: true, slick: true });

/** The steps of a flight, the lowest first. */
export const steps = ({ x0, x1, z0, z1, from, to, dir, n, hung }: Flight): Box[] =>
  Array.from({ length: n }, (_, k): Box => {
    const rise = (to - from) / n;
    const top = from + rise * (k + 1);
    const [y0, y1] = [hung ? from + rise * k : from, top];
    const along = dir === 'n' || dir === 's' ? z1 - z0 : x1 - x0;
    const [a, b] = [(along * k) / n, (along * (k + 1)) / n];
    return dir === 'n'
      ? [x0, x1, y0, y1, z1 - b, z1 - a]
      : dir === 's'
        ? [x0, x1, y0, y1, z0 + a, z0 + b]
        : dir === 'w'
          ? [x1 - b, x1 - a, y0, y1, z0, z1]
          : [x0 + a, x0 + b, y0, y1, z0, z1];
  });

/** Collided with here, drawn by the client alone. */
const ghosts = (b: Brush): Brush => ({ ...b, ghost: true });

/** A den: four walls, one pierced by its door, under a flat roof. */
const den = ({ x0, x1, z0, z1, y, top, side, a, b }: Den): Box[] => {
  const ceil = top - T;
  const walls: Record<Den['side'], Box> = {
    n: [x0, x1, y, ceil, z0, z0 + T],
    s: [x0, x1, y, ceil, z1 - T, z1],
    w: [x0, x0 + T, y, ceil, z0 + T, z1 - T],
    e: [x1 - T, x1, y, ceil, z0 + T, z1 - T],
  };
  const pierced = ([p0, p1, q0, q1, r0, r1]: Box): Box[] => {
    const lintel = y + DOOR;
    return side === 'n' || side === 's'
      ? [
          [p0, a, q0, q1, r0, r1],
          [b, p1, q0, q1, r0, r1],
          [a, b, lintel, q1, r0, r1],
        ]
      : [
          [p0, p1, q0, q1, r0, a],
          [p0, p1, q0, q1, b, r1],
          [p0, p1, lintel, q1, a, b],
        ];
  };
  return [
    ...(Object.keys(walls) as Den['side'][]).flatMap(s =>
      s === side ? pierced(walls[s]) : [walls[s]],
    ),
    [x0, x1, ceil, top, z0, z1],
  ];
};

const { x, z0, z1, t, top, tower, gate, lintel } = HALL;
const ceil = top - 0.5;
const [X0, X1] = [-x + SIDE.t, x - SIDE.t];
const hall: Brush[] = all(
  [
    [X0, X1, 0, ceil, z0, z0 + t],
    [X0, -x + t, 0, ceil, z0 + t, z1 - t],
    [x - t, X1, 0, ceil, z0 + t, z1 - t],
    [X0, -gate, 0, ceil, z1 - t, z1],
    [gate, X1, 0, ceil, z1 - t, z1],
    [-gate, gate, lintel, ceil, z1 - t, z1],
    [X0, X1, ceil, top, z0, z1],
    [X0, X1, top, tower, z0 + 0.6, z1 - 0.6],
  ],
  SKIN.hall,
).map(bound);
/** Its two sides, one piece each, and its corners' piers, which one runs along (no bound is run along): their tops are out of every reach. */
const sides = all(
  [[-x, X0, 0, SIDE.top, z0, z1], [X1, x, 0, SIDE.top, z0, z1], ...PIERS],
  SKIN.hall,
).map(b => ghosts({ ...b, slick: true }));

/** The shop one runs through: its two fronts pierced, its side walls, its roof. */
const shop = ({ x0, x1, z0, z1, t, top, ceil, sill, head, door, windows }: typeof SHOP): Box[] => {
  const front = (a: number, b: number): Box[] => {
    const open = [windows[0], door, windows[1]];
    const ends = [z0, ...open.flat(), z1];
    return [
      ...[0, 2, 4, 6].map((i): Box => [a, b, 0, head, ends[i], ends[i + 1]]),
      ...windows.map(([c, d]): Box => [a, b, 0, sill, c, d]),
      [a, b, head, ceil, z0, z1],
    ];
  };
  return [
    ...front(x0, x0 + t),
    ...front(x1 - t, x1),
    [x0 + t, x1 - t, 0, ceil, z0, z0 + t],
    [x0 + t, x1 - t, 0, ceil, z1 - t, z1],
    [x0, x1, ceil, top, z0, z1],
  ];
};

const { w1, w3, sw1, sw2, n1, n2, se1, se2, e1, e2 } = HOUSES;

/** The hall's round columns, to its ceiling. */
const PILLARS = COLUMNS.map(([a, b]): Box => [
  a - COLUMN,
  a + COLUMN,
  0,
  ceil,
  b - COLUMN,
  b + COLUMN,
]);

/** Every brush of the city, in a fixed order. */
export const BRUSHES: Brush[] = [
  ...all(GROUND, SKIN.street),
  ...all(FAR, SKIN.far).map(bound),
  ...all(GARRISON, SKIN.base).map(bound),
  ...all([w1, w3, sw1, sw2, ...FRONTS, ...shop(SHOP)], SKIN.west),
  ...all([n1, n2], SKIN.north),
  ...all([se1, se2, e1, e2], SKIN.east),
  ...all(FITTINGS, SKIN.plank),
  ...all([MARQUEE, ...FOOTBRIDGE], SKIN.terrace),
  ...all(TANKS, SKIN.scrap),
  ...DENS.flatMap(d => all(den(d), SKIN[d.quarter])),
  ...FLIGHTS.flatMap(f => all(steps(f), f.x0 < 0 ? SKIN.terrace : SKIN.plank)),
  ...all(CANOPY, SKIN.awning),
  ...all(MARKET_POSTS, SKIN.plank),
  ...all(STALLS, SKIN.plank),
  ...all(SLABS, SKIN.east),
  ...all(SITE_POSTS, SKIN.east),
  ...all([...DECKS, ...RAILS], SKIN.plank),
  ...all(CRANE, SKIN.crane).map(bound),
  ...hall,
  box(BRIDGE, SKIN.plank),
  ...all(CRATES, SKIN.plank),
  ...all(BARRICADES, SKIN.scrap),
  ...all([...CARS.flatMap(boxesOf), ...PROPS, ...PLAZA, ...SOLIDS, ...PILLARS], SKIN.scrap).map(
    ghosts,
  ),
  ...sides,
  ...all([...UPPER, ...RISERS, ...HOIST], SKIN.east)
    .map(bound)
    .map(ghosts),
  // Drawn with their relays (client/uprising/relays.ts), whose lights go out.
  ...all(
    RELAYS.map(r => r.mast),
    SKIN.mast,
  ).map(b => ({ ...b, slick: true, ghost: true })),
];
