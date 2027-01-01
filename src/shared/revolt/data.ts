// The insurgent city's numbers (docs/UPRISING.md): metres, x east, z south, y up, the square in the middle.
// The garrison is to the south, the terraced lanes to the west, the covered market to the north, the
// building site to the east. Boxes are [x0, x1, y0, y1, z0, z1].

export type Vec3 = [number, number, number];
export type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

/** Feet under it have fallen out of the map. */
export const KILL = -8;
/** The streets' slab. */
export const GROUND: Box = [-48, 48, -2, 0, -48, 48];
/** A slab's, a roof's and a wall's thickness. */
export const SLAB = 0.3;
export const T = 0.4;

/** The houses round the city: nobody gets on or over them. Uneven tops make the skyline. */
export const FAR: Box[] = [
  [-20, 20, 0, 9, 44, 48],
  [-48, -20, 0, 10, 23, 48],
  [20, 48, 0, 11, 23, 48],
  [-20, -14, 0, 7, 30, 44],
  [14, 20, 0, 7, 30, 44],
  [-48, -44, 0, 12, 0, 23],
  [-48, -44, 0, 9.5, -19.5, 0],
  [44, 48, 0, 10, -19.5, 4],
  [44, 48, 0, 8.5, 4, 23],
  [-48, -32, 0, 10, -48, -19.5],
  [32, 48, 0, 9, -48, -19.5],
  [-32, 4, 0, 9, -48, -41],
  [4, 32, 0, 11, -48, -41],
  [-32, -26, 0, 8, -41, -31],
  [26, 32, 0, 8, -41, -31],
];

/** The garrison's front wall with its gate, and the gate's two posts. */
export const GATE = { half: 3, z: 30 };
export const GARRISON: Box[] = [
  [-14, -GATE.half, 0, 4, GATE.z, 30.8],
  [GATE.half, 14, 0, 4, GATE.z, 30.8],
  [-5, -GATE.half, 0, 5.5, 28.6, GATE.z],
  [GATE.half, 5, 0, 5.5, 28.6, GATE.z],
  // Its huts.
  [-14, -9, 0, 2.8, 35, 41],
  [9, 14, 0, 2.8, 37, 44],
];

/** A solid house, its roof walked: every one of the loop but the dens, the market and the site. */
export const HOUSES = {
  sw1: [-14, -3.5, 0, 4, 13.5, 20],
  sw2: [-25, -17, 0, 5.2, 13.5, 20],
  w1: [-25, -12, 0, 4.4, 4, 11],
  w2: [-25, -12, 0, 5.2, -7, 1],
  w3: [-25, -12, 0, 4.8, -17, -10],
  /** On the terrace, over its south stair. */
  w4: [-31, -28, 2.4, 5.6, 7, 17],
  w4foot: [-31, -28, 0, 5.6, 17, 20],
  w5foot: [-44, -34, 0, 6.4, 17, 23],
  n1: [-32, -17.5, 0, 5.4, -31, -19.5],
  n2: [17.5, 32, 0, 5.8, -31, -19.5],
  se1: [3.5, 14, 0, 4, 13.5, 20],
  se2: [17, 28, 0, 5.2, 13.5, 20],
  e1: [12, 18.5, 0, 4.6, 4, 11],
  e2: [12, 18.5, 0, 6, -17, 1],
} satisfies Record<string, Box>;

/** Chimneys and water tanks on the roofs: cover, off the lines of the leaps. */
export const TANKS: Box[] = [
  [-17, -15.6, 5.2, 6.5, -4, -2.6],
  [-15, -13.6, 4.8, 6.1, -14.6, -13.2],
  [-28, -26.4, 5.4, 6.9, -26, -24.4],
  [25, 26.6, 5.8, 7.2, -27, -25.4],
  [22, 23.4, 5.2, 6.4, 15, 16.4],
  [-9.5, -8.1, 4, 5.3, 14.4, 15.8],
  [14.4, 15.8, 4.6, 5.9, 6.6, 8],
];

/** A hollow house the rebels come out of: its floor, its roof's top, and its door in one side, from `a` to `b` along it. */
export interface Den {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  top: number;
  side: 'n' | 's' | 'w' | 'e';
  a: number;
  b: number;
  quarter: 'west' | 'north' | 'east';
}
export const DOOR = 2.3;
export const DENS: Den[] = [
  {
    x0: -44,
    x1: -34,
    z0: 7,
    z1: 17,
    y: 2.4,
    top: 6.4,
    side: 'n',
    a: -43.4,
    b: -41.6,
    quarter: 'west',
  },
  {
    x0: -41,
    x1: -28,
    z0: -17,
    z1: -5,
    y: 2.4,
    top: 6.4,
    side: 's',
    a: -40.4,
    b: -38.6,
    quarter: 'west',
  },
  {
    x0: -26,
    x1: -17.5,
    z0: -41,
    z1: -31,
    y: 0,
    top: 5.4,
    side: 'e',
    a: -40.4,
    b: -38.6,
    quarter: 'north',
  },
  {
    x0: 17.5,
    x1: 26,
    z0: -41,
    z1: -31,
    y: 0,
    top: 5.8,
    side: 'w',
    a: -40.4,
    b: -38.6,
    quarter: 'north',
  },
  {
    x0: 39.6,
    x1: 44,
    z0: -9,
    z1: -1,
    y: 0,
    top: 3.2,
    side: 'n',
    a: 41.8,
    b: 43.4,
    quarter: 'east',
  },
  {
    x0: 37,
    x1: 44,
    z0: 14,
    z1: 20.5,
    y: 0,
    top: 3.2,
    side: 'n',
    a: 41.8,
    b: 43.4,
    quarter: 'east',
  },
];

/** The western terrace, less the two stairs cut in it. */
export const TERRACE = 2.4;
export const TERRACES: Box[] = [
  [-44, -31, 0, TERRACE, -14, 17],
  [-41, -31, 0, TERRACE, -17, -14],
  [-31, -28, 0, TERRACE, -17, 1],
  [-31, -28, 0, TERRACE, 4, 17],
];
/** The low walls on its edge over the lane, and in its court. */
export const PARAPETS: Box[] = [
  [-28.4, -28, TERRACE, 3.4, 4, 7],
  [-28.4, -28, TERRACE, 3.4, -5, 1],
  [-34.4, -33.6, TERRACE, 3.5, -3.2, -0.4],
  [-40.4, -38.4, TERRACE, 3.5, 3.6, 4.4],
];

/**
 * A flight of steps over the footprint, rising from `from` to `to` the way `dir` goes; `hung` steps are
 * planks with nothing under them.
 */
export interface Flight {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  from: number;
  to: number;
  dir: 'n' | 's' | 'w' | 'e';
  n: number;
  hung?: true;
}
export const FLIGHTS: Flight[] = [
  // The terrace's: from the south lane, from the square's lane, from the north lane.
  { x0: -34, x1: -31, z0: 17, z1: 20, from: 0, to: TERRACE, dir: 'n', n: 8 },
  { x0: -31, x1: -28, z0: 1, z1: 4, from: 0, to: TERRACE, dir: 'w', n: 8 },
  { x0: -44, x1: -41, z0: -17, z1: -14, from: 0, to: TERRACE, dir: 's', n: 8 },
  // The site's: the builders' ramp to the first floor, the scaffolding's two flights to the first and the second.
  { x0: 33, x1: 35.6, z0: 8, z1: 14, from: 0, to: 3.6, dir: 'n', n: 12 },
  { x0: 21.8, x1: 24, z0: 2.6, z1: 8, from: 0, to: 3.6, dir: 'n', n: 12, hung: true },
  { x0: 21.8, x1: 24, z0: -4.6, z1: 0.8, from: 3.6, to: 7.2, dir: 'n', n: 12, hung: true },
];

/** The covered market: two aisles, a nave a hop higher, a skylight over the relay. */
const [AISLE, NAVE] = [4.8, 6.2];
export const MARKET = { aisle: AISLE, nave: NAVE };
export const CANOPY: Box[] = [
  [-14, -5, AISLE - SLAB, AISLE, -40, -25],
  [5, 14, AISLE - SLAB, AISLE, -40, -25],
  [-5, -2.5, NAVE - SLAB, NAVE, -40, -25],
  [2.5, 5, NAVE - SLAB, NAVE, -40, -25],
  [-2.5, 2.5, NAVE - SLAB, NAVE, -40, -38.5],
  [-2.5, 2.5, NAVE - SLAB, NAVE, -29.5, -25],
];
export const MARKET_POSTS: Box[] = [-25.5, -32.75, -40].flatMap((z): Box[] => [
  [-14, -13.5, 0, AISLE - SLAB, z, z + 0.5],
  [-5, -4.5, 0, NAVE - SLAB, z, z + 0.5],
  [4.5, 5, 0, NAVE - SLAB, z, z + 0.5],
  [13.5, 14, 0, AISLE - SLAB, z, z + 0.5],
]);
/** The stalls' counters. */
export const STALLS: Box[] = [
  [-11.5, -7.5, 0, 1.1, -38, -37],
  [-11.5, -7.5, 0, 1.1, -34.5, -33.5],
  [-11.5, -7.5, 0, 1.1, -30, -29],
  [7.5, 11.5, 0, 1.1, -36.5, -35.5],
  [7.5, 11.5, 0, 1.1, -32.5, -31.5],
  [-3.4, -1.6, 0, 1.1, -29, -28],
];

/** The building site: a first floor open to the sky over its south half, a second over the north. */
export const SITE = { first: 3.6, second: 7.2 };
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
  [14, 43.9, 24, 25, -16.7, -15.7],
  [39.8, 41.8, 25, 28, -17.2, -15.2],
  [38, 40, 22, 24, -17, -15.4],
  [41.6, 43.9, 22.4, 24, -17.2, -15.2],
  [20, 20.15, 15, 24, -16.3, -16.15],
  [18.8, 21.4, 14, 15, -16.9, -15.5],
];

/** The leader's hall: shut walls, a roof nobody gets on, four low towers, one opening to the square (its gate). */
export const HALL = { x: 9, z0: -20, z1: -6, t: 0.8, top: 8, tower: 10, gate: 2, lintel: 3.4 };

/** Planks over the south street: the loop's south side. */
export const BRIDGE: Box = [-3.5, 3.5, 3.7, 4, 15.4, 17];

/** Crates in steps up to a roof. */
export const CRATES: Box[] = [
  // From the garrison's forecourt to the south-west house.
  [-8.6, -6, 0, 1.4, 20, 22.6],
  [-11.2, -8.6, 0, 2.7, 20, 22.6],
  // From the market's street to its east aisle.
  [14, 17.5, 0, 1.4, -24, -21.4],
  [14, 17.5, 0, 2.8, -26.6, -24],
  [14, 17.5, 0, 4.2, -29.2, -26.6],
  // From the square to the western quarter's first roof.
  [-12, -9.4, 0, 1.4, 6, 8.6],
  [-12, -9.4, 0, 2.8, 8.6, 11],
];

/** Barricades: cover a man looks over, or a wall across a street that bends the way. */
export const BARRICADES: Box[] = [
  // The south street: past it on the east side, under the bridge.
  [-3.5, 1, 0, 1.9, 17.6, 18.8],
  // Across the two passages between the south houses, and the hall's west side: shut to a runner.
  [-17, -14, 0, 1.5, 16, 17.2],
  [14, 17, 0, 3, 16, 17.4],
  [-12, -9, 0, 3, -13.4, -12],
  // The square.
  [-7.5, -3.8, 0, 1.2, -0.6, 0.6],
  [5, 9, 0, 1.2, 8.4, 9.6],
  [5.5, 9.5, 0, 1.2, -1.6, -0.4],
  // The lanes: half across.
  [-20, -18.8, 0, 1.5, 2.5, 4],
  [-27, -25, 0, 1.5, -5, -3.8],
  [-23, -21.8, 0, 1.5, -18.1, -17],
  [18.5, 20.1, 0, 1.5, -6, -4.8],
  [9, 10.5, 0, 1.5, -15, -13.8],
  [25, 26.2, 0, 1.5, 21.6, 23],
  // The garrison's own, before its gate.
  [-7, -3.6, 0, 1.1, 24.6, 25.6],
  [7, 10.4, 0, 1.2, 23.4, 24.6],
  // The site's yard: two containers.
  [29.6, 32, 0, 2.6, 14, 20],
  [25, 31, 0, 1.2, -1, 0.2],
];

/** The statue that hides the hall's gate from the south street. */
export const STATUE: Box[] = [
  [-1.6, 1.6, 0, 1.2, 3, 6.2],
  [-0.5, 0.5, 1.2, 5, 4.1, 5.1],
];

/**
 * The three relays: the box broken by blows, the mast that stands behind it and the height of its light. Each is
 * past where a runner comes down from the roofs over it, a ninja's roll included: nobody lands on the box.
 */
export const RELAYS: { quarter: Den['quarter']; box: Box; mast: Box }[] = [
  {
    quarter: 'west',
    box: [-37, -36, TERRACE, 4.4, 0.5, 1.5],
    mast: [-37.6, -37, TERRACE, 20, 0.7, 1.3],
  },
  // At the far end of the skylight.
  {
    quarter: 'north',
    box: [-0.5, 0.5, 0, 2, -37.3, -36.3],
    mast: [-0.3, 0.3, 0, 20, -37.9, -37.3],
  },
  // Against the second floor's middle column, under its edge.
  {
    quarter: 'east',
    box: [30.5, 31.5, SITE.first, 5.6, -2.4, -1.4],
    mast: [30.7, 31.3, SITE.first, 25, -3, -2.4],
  },
];
