// The insurgent city's numbers (docs/UPRISING.md): metres, x east, z south, y up, the square in the middle.
// The garrison is to the south, the shopping street to the west, the covered market to the north, the
// building site to the east. Boxes are [x0, x1, y0, y1, z0, z1].

export type Vec3 = [number, number, number];
export type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

/** Feet under it have fallen out of the map. */
export const KILL = -8;
/** The roads, [x0, x1, z0, z1], a kerb lower than the pavements, which lie at 0. */
export const ROAD_LOW = -0.1;
export const ROADS: readonly (readonly [number, number, number, number])[] = [
  [-35.6, -27.4, -19.5, 25.1],
  [-27.4, 28, 22, 25.1],
];
/** The streets' slab, and the pavements over it, round the roads. */
export const GROUND: Box[] = [
  [-48, 48, -2, ROAD_LOW, -48, 48],
  [-48, 48, ROAD_LOW, 0, -48, -19.5],
  [-48, -35.6, ROAD_LOW, 0, -19.5, 25.1],
  [-27.4, 48, ROAD_LOW, 0, -19.5, 22],
  [28, 48, ROAD_LOW, 0, 22, 25.1],
  [-48, 48, ROAD_LOW, 0, 25.1, 48],
];
/** A slab's, a roof's and a wall's thickness. */
export const SLAB = 0.3;
export const T = 0.4;

/**
 * The towers that close the city (the user, 2027-01-01: "Highline, but seen from below"): nobody gets on or
 * over them. What rises on each is drawn round its box and inside its plan (client/revolt/towers/).
 */
export const FAR: Box[] = [
  [-20, 20, 0, 52, 44, 48],
  [-48, -20, 0, 44, 27, 48],
  [20, 48, 0, 60, 27, 48],
  [-20, -14, 0, 9, 30, 44],
  [14, 20, 0, 9, 30, 44],
  [-48, -44, 0, 58, 3, 27],
  [-48, -44, 0, 72, -19.5, 3],
  [44, 48, 0, 48, -19.5, 4],
  [44, 48, 0, 62, 4, 27],
  [-48, -32, 0, 64, -48, -19.5],
  [32, 48, 0, 56, -48, -19.5],
  [-32, 4, 0, 46, -48, -41],
  [4, 32, 0, 68, -48, -41],
  [-32, -26, 0, 12, -41, -31],
  [26, 32, 0, 12, -41, -31],
];

/** The garrison's front wall with its gate, and the gate's two posts. */
/** Wide enough that the street and the leader's tower show from the start (2027-01-01). */
export const GATE = { half: 4.2, post: 5.8, z: 30 };
export const GARRISON: Box[] = [
  [-14, -GATE.half, 0, 4, GATE.z, 30.8],
  [GATE.half, 14, 0, 4, GATE.z, 30.8],
  [-GATE.post, -GATE.half, 0, 5.5, 28.6, GATE.z],
  [GATE.half, GATE.post, 0, 5.5, 28.6, GATE.z],
  // Its huts.
  [-14, -9, 0, 2.8, 35, 41],
  [9, 14, 0, 2.8, 37, 44],
];

/** What fills its yard, along its walls: a map table, sandbags, crates, drums, two stretchers on trestles, a generator. */
export const CAMP = {
  table: [8.4, 11.2, 0, 0.95, 30.8, 31.9],
  bags: [-10.4, -7, 0, 1.05, 30.8, 31.5],
  crates: [-14, -12.5, 0, 1.3, 33.6, 35],
  high: [-14, -12.9, 1.3, 2.1, 33.8, 35],
  drums: [-14, -12.2, 0, 0.92, 41, 42.2],
  generator: [5.6, 7.8, 0, 1.25, 42.6, 44],
  beds: [-8, -5.9, 0, 0.8, 41.9, 44],
} satisfies Record<string, Box>;

/** A solid house, its roof walked: every one of the loop but the dens, the market and the site. */
export const HOUSES = {
  sw1: [-14, -3.5, 0, 4, 13.5, 20],
  sw2: [-25, -17, 0, 5.2, 13.5, 20],
  w1: [-25, -12, 0, 4.2, 4, 11],
  w2: [-25, -12, 0, 5.2, -7, 1],
  w3: [-25, -12, 0, 4.8, -17, -10],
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
  // Behind the shops of the avenue's far side, each a door on the relay's court.
  {
    x0: -44,
    x1: -40,
    z0: 6,
    z1: 20,
    y: 0,
    top: 5.4,
    side: 'n',
    a: -43.4,
    b: -41.6,
    quarter: 'west',
  },
  {
    x0: -44,
    x1: -40,
    z0: -19.5,
    z1: -4.5,
    y: 0,
    top: 5.4,
    side: 's',
    a: -43.4,
    b: -41.6,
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

/**
 * The shopping street, from x -38 to -25: its far side's shops, before the dens, whose windows are drawn in
 * the box; the cinema's canopy; the footbridge whose middle fell.
 */
export const AVENUE = { x0: -38, x1: -25, z0: -19.5, z1: 27 };
export const FRONTS: Box[] = [
  [-40, -38, 0, 5.4, 6, 20],
  [-40, -38, 0, 5.4, -19.5, -4.5],
];
export const MARQUEE: Box = [-38, -36.2, 3.5, 4.1, -15.4, -9];
const DECK = 5;
export const FOOTBRIDGE: Box[] = [
  [-30, -25, DECK - SLAB, DECK, 15, 17.2],
  [-38, -33.2, DECK - SLAB, DECK, 15, 17.2],
];

/**
 * The clothes shop one runs through, from the avenue to the square: its walls round w2, a door and two smashed
 * windows over a sill on both fronts, `a` to `b` along z.
 */
export const SHOP = {
  x0: -25,
  x1: -12,
  z0: -7,
  z1: 1,
  t: 0.4,
  top: 5.2,
  ceil: 3.4,
  sill: 0.45,
  head: 2.9,
  door: [-4.4, -1.8] as const,
  windows: [
    [-6.4, -4.8],
    [-1.4, 0.4],
  ] as const,
};
/** What stands in it: its racks and its counter, a way between them. */
export const FITTINGS: Box[] = [
  [-22.6, -20.2, 0, 1.3, -5.6, -5],
  [-22.6, -20.2, 0, 1.3, -1.2, -0.6],
  [-17.4, -15, 0, 1.3, -5.6, -5],
  [-19, -16.6, 0, 1.05, -0.6, 0.6],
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
  // Up to the footbridge, along the avenue's pavement.
  { x0: -27, x1: -25, z0: 17.2, z1: 24, from: 0, to: 5, dir: 'n', n: 16, hung: true },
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

/** What else stands in it: benches, and ticket machines along its back wall. */
export const STATION = {
  benches: [
    [-11.2, -8.6, 0, 0.48, -26.9, -26.3],
    [8.6, 11.2, 0, 0.48, -28, -27.4],
  ],
  machines: [
    [-8.6, -5.8, 0, 1.95, -41, -40.4],
    [5.8, 7.6, 0, 1.95, -41, -40.4],
  ],
} satisfies Record<string, Box[]>;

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

/** The leader's hall: shut walls, the tallest tower over it, seen from everywhere, one opening to the square (its gate). */
export const HALL = { x: 9, z0: -20, z1: -6, t: 0.8, top: 8, tower: 96, gate: 2, lintel: 3.4 };

/** Planks over the south street: the loop's south side. */
export const BRIDGE: Box = [-3.5, 3.5, 3.7, 4, 15.4, 17];

/** Crates in steps up to a roof. */
export const CRATES: Box[] = [
  // From the market's street to its east aisle.
  [14, 17.5, 0, 1.4, -24, -21.4],
  [14, 17.5, 0, 2.8, -26.6, -24],
  [14, 17.5, 0, 4.2, -29.2, -26.6],
];

/** Barricades: cover a man looks over, or a wall across a street that bends the way. */
export const BARRICADES: Box[] = [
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

/** A round piece as it stops a body: strips across it, each as long as it is there. */
export const disc = (x: number, z: number, r: number, y0: number, y1: number, n = 6): Box[] =>
  Array.from({ length: n }, (_, i): Box => {
    const [a, b] = [-r + (2 * r * i) / n, -r + (2 * r * (i + 1)) / n];
    const h = Math.sqrt(r * r - ((a + b) / 2) ** 2);
    return [x - h, x + h, y0, y1, z + a, z + b];
  });
/**
 * The square's monument: a round basin one steps into, a drum in its middle that hides the hall's gate from the
 * south street, and the statue the revolt pulled off it, lying in two pieces.
 */
export const BASIN = { x: 0, z: 4.6, r: 3, top: 0.5 };
export const PLINTH = { r: 1.5, top: 3 };
export const FALLEN: Box[] = [
  [4, 7.6, 0, 0.8, 2.9, 4.1],
  [-4.55, -3.85, 0, 0.3, 1.65, 2.35],
];
/** The square's round planters: x, z, and their size. */
export const PLANTERS = [
  [-7.4, 11.2],
  [10, 6.2],
] as const;
export const PLANTER = { r: 0.95, top: 0.62 };
/** By the tower's side and the house's: a crate, a drum. */
export const PICKETS: Box[] = [
  [-9.84, -9, 0, 0.62, -7.8, -7.1],
  [11.4, 12, 0, 0.9, -5.2, -4.6],
];
export const PLAZA: Box[] = [
  ...PICKETS,
  ...disc(BASIN.x, BASIN.z, BASIN.r, 0, BASIN.top, 8),
  ...disc(BASIN.x, BASIN.z, PLINTH.r, BASIN.top, PLINTH.top, 4),
  ...FALLEN,
  ...PLANTERS.flatMap(([x, z]) => disc(x, z, PLANTER.r, 0, PLANTER.top, 4)),
];

/** The leader's hall inside: its columns (x, z, radius), its desk, what his people dragged in. */
export const COLUMNS = [-16.4, -12.9, -9.4].flatMap(z => [-5.3, 5.3].map(x => [x, z] as const));
export const COLUMN = 0.42;
export const LOBBY = {
  desk: [-2.7, 2.7, 0, 1.1, -18.2, -17.2],
  cots: [-8.2, -6.7, 0, 0.5, -19.2, -15],
  crates: [6.9, 8.2, 0, 1.3, -18, -15.4],
  chandelier: [2.1, 3.9, 0, 0.9, -11.9, -10.1],
  sofa: [-8.2, -7.1, 0, 0.9, -11.2, -8.8],
} satisfies Record<string, Box>;

/**
 * The three relays: the box broken by blows, the mast that stands behind it and the height of its light. Each is
 * past where a runner comes down from the roofs over it, a ninja's roll included: nobody lands on the box.
 */
export const RELAYS: { quarter: Den['quarter']; box: Box; mast: Box }[] = [
  {
    quarter: 'west',
    box: [-41.6, -40.6, 0, 2, 0.5, 1.5],
    mast: [-42.2, -41.6, 0, 22, 0.7, 1.3],
  },
  // At the far end of the skylight; its mast on the roof east of it, where the leader's tower does not hide it.
  {
    quarter: 'north',
    box: [-0.5, 0.5, 0, 2, -37.3, -36.3],
    mast: [18, 18.6, 5.8, 24, -30.9, -30.3],
  },
  // Against the second floor's middle column, under its edge.
  {
    quarter: 'east',
    box: [30.5, 31.5, SITE.first, 5.6, -2.4, -1.4],
    mast: [30.7, 31.3, SITE.first, 25, -3, -2.4],
  },
];
