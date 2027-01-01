// What stops a body in the insurgent city where one plain box would stand out of what is drawn, or where what is
// drawn had none (the user, 2027-01-01: "another pass on the collision boxes, which sometimes stick out"). Each
// follows its piece to 10 cm where a player touches it or stands on it: client/revolt/solid.test.ts measures it.
// Boxes are data.ts's: [x0, x1, y0, y1, z0, z1].
import { CAMP, FLIGHTS, FOOTBRIDGE, HALL, LOBBY, SIDE, STATION } from './data';
import type { Box } from './data';
import { MACHINES } from './site';
import { on } from './wall';
import type { Wall } from './wall';
import { CLIMBS } from './climbs';

/** The garrison's yard: its stretchers and its drums, each row apart; the rest as its plan says. */
const camp: Box[] = [
  ...Object.entries(CAMP)
    .filter(([k]) => k !== 'beds' && k !== 'drums')
    .map(([, b]) => b),
  [-7.86, -7.04, 0, 0.7, 41.95, 44],
  [-7.04, -5.94, 0, 0.62, 41.95, 44],
  [-14, -12.2, 0, 0.92, 41, 41.65],
  [-14, -12.45, 0, 0.92, 41.65, 42.15],
];

/** The site's digger, mixer, pipes and drum of cable; its cement and its cabin fill their plan. */
const site: Box[] = [
  // The digger: its tracks, its house, its engine, its cab, its arm and its bucket.
  [39.6, 41.4, 0, 0.58, 2.6, 4.88],
  [39.72, 41.3, 0.58, 1.2, 2.95, 4.88],
  [39.8, 41.2, 1.2, 1.56, 4.05, 4.8],
  [39.7, 40.72, 1.2, 2.2, 2.95, 4.05],
  [40.72, 41.12, 0, 2.1, 1.85, 2.6],
  [40.72, 41.12, 0.58, 1.6, 2.6, 2.95],
  [40.58, 41.26, 0, 0.65, 1.38, 1.7],
  [40.72, 41.12, 0, 1.15, 1.7, 1.85],
  // The mixer, its drum askew, its engine.
  [25.9, 26.85, 0, 1.2, -12.4, -12],
  [25.8, 26.75, 0, 1.48, -12, -11.5],
  [25.75, 26.45, 0, 1.25, -11.5, -11.2],
  [26.75, 27.15, 0, 0.52, -12, -11.5],
  // The pipes, heaped.
  [32.52, 36.2, 0, 0.5, -12.36, -12.08],
  [32.52, 36.2, 0, 0.93, -12.08, -11.3],
  [32.6, 36.1, 0, 0.5, -11.3, -11.04],
  // The drum of cable, turned a little.
  [26.8, 27.15, 0, 1, 2.55, 2.85],
  [26.25, 27.25, 0, 1.14, 2.85, 3.5],
  [26.42, 26.9, 0, 1, 3.5, 3.82],
  MACHINES.cement,
  MACHINES.cabin,
];

/** The leader's hall: cots as low as they are, the sofa's back and its seat, the chandelier's ring and its heart. */
const lobby: Box[] = [
  LOBBY.desk,
  LOBBY.crates,
  [-8.2, -6.84, 0, 0.42, -19.1, -15.05],
  [-8.2, -7.74, 0, 0.92, -11.2, -8.8],
  [-7.74, -7.05, 0, 0.56, -11.2, -8.8],
  [2.35, 3.6, 0, 0.6, -11.88, -11.45],
  [2.14, 2.5, 0, 0.36, -11.45, -10.6],
  [2.5, 3.6, 0, 0.82, -11.45, -10.5],
  [3.6, 3.96, 0, 0.5, -11.45, -10.6],
  [2.4, 3.55, 0, 0.3, -10.5, -10.15],
];

/** Trolleys: where each stands, the way it points (a quarter turn or none, a touch off). */
export const TROLLEYS = [
  [6.2, 0, -38.9, Math.PI / 2 + 0.04],
  [-30.3, -0.1, 5.5, 0.05],
] as const;
const trolleys = TROLLEYS.map(([x, y, z, yaw]): Box => {
  const [a, b] = yaw > 1 ? [0.48, 0.28] : [0.28, 0.48];
  return [x - a, x + a, y, y + 0.98, z - b, z + b];
});
/** One on its side: its middle on the ground. */
export const TIPPED_TROLLEY = [-37.5, -17.4, 0.04] as const;
{
  const [x, z] = TIPPED_TROLLEY;
  trolleys.push([x - 0.5, x + 0.5, 0, 0.56, z - 0.48, z + 0.48]);
}

/** Heaps of refuse sacks: x, z, how many. A foot steps on them. */
export const SACKS: readonly (readonly [number, number, number])[] = [
  [-25.42, -14.1, 5],
  [-37.58, 16.9, 7],
  [-37.58, -5.4, 5],
  [-25.42, 12.1, 4],
  [-15.9, 20.6, 6],
];
/** The station's own heap. */
export const HEAP = [-13.05, -35.1, 3] as const;
const heaps = [...SACKS, HEAP].map(([x, z]): Box => [
  x - 0.42,
  x + 0.42,
  0,
  0.49,
  z - 0.42,
  z + 0.42,
]);

/** The shops' dummies still on their feet: x, z, yaw, how the arm is held. */
export const DUMMIES = [
  [-24.42, 0.42, 0, 1.9],
  [-12.58, -6.42, 0, -1.2],
] as const;
/** And one in the street, by the wall. */
export const OUTSIDE = [-25.3, 1.6, 1.1] as const;
const stood = ([x, z]: readonly number[], x1 = x + 0.18): Box => [
  x - 0.18,
  x1,
  0,
  1.72,
  z - 0.18,
  z + 0.18,
];
const dummies = [...DUMMIES.map(p => stood(p)), stood(OUTSIDE, -25)];

/**
 * The shops' awnings, which hold a man (the user, 2027-01-01: "we can't climb on some scenery"): their wall, from, to.
 * None hangs over a car one climbs by. Each is a shop's bay (client/revolt/shops/data.ts).
 */
export const AWNINGS: readonly (readonly [Wall, number, number])[] = [
  // The avenue's west side and its east.
  [['e', -38], 10.3, 13.1],
  [['e', -38], 16.9, 19.7],
  [['w', -25], -13.3, -10.3],
  [['w', -25], 4.3, 7.4],
  // The south street.
  [['s', 20], -24.7, -21.2],
  [['s', 20], 17.3, 20.9],
  [['s', 20], 21.3, 24.4],
  // North: the avenue's head, the station's street.
  [['s', -19.5], -24, -20.9],
  [['e', -17.5], -30.5, -27.4],
  [['s', -19.5], 25.2, 28.1],
  // East: the site's lane, the square's far side.
  [['e', 18.5], 5.2, 8.6],
  [['w', 12], -4.3, -0.6],
];
/** Their cloth: from the wall to its fall, then its fall; how far out. Low enough to hang from a roof's edge over it (HANG_H). */
export const CLOTH = { top: 3.15, low: 2.96, under: 2.66, hem: 2.47, bend: 0.44, out: 1.06 };
const awnings = AWNINGS.flatMap(([w, a, b]): Box[] => [
  on(w, a + 0.05, b - 0.05, CLOTH.under, CLOTH.top, 0, CLOTH.bend),
  on(w, a + 0.05, b - 0.05, CLOTH.hem, CLOTH.low, CLOTH.bend, CLOTH.out),
]);

/** Air units on the walls: their wall, along it, their foot. None over an awning, where one climbs. */
export const UNITS: readonly (readonly [Wall, number, number])[] = [
  [['e', -38], 9.68, 3.87],
  [['n', 4], -23.12, 2.42],
  [['n', 4], -13.76, 2.67],
  [['s', 11], -17, 2.35],
  [['n', -7], -17.56, 2.52],
  [['n', -17], -23.12, 2.68],
  [['n', -17], -16.92, 2.78],
  [['n', -17], -14.31, 2.76],
  [['s', -10], -20.41, 2.5],
  [['n', 13.5], -23.12, 2.64],
  [['n', 13.5], -20.27, 2.38],
  [['n', 13.5], 24.71, 2.41],
  [['s', 20], -42.12, 2.55],
  [['s', -19.5], -30.42, 3.87],
  [['s', -19.5], -28.32, 3.87],
  [['e', -17.5], -25.22, 3.87],
  [['e', -17.5], -23.12, 3.87],
  [['s', -19.5], 19.08, 3.87],
  [['s', -19.5], 21.18, 3.87],
  [['s', -19.5], 23.28, 3.87],
  [['w', 17.5], -23.13, 2.7],
  [['s', 1], 13.88, 2.71],
  [['e', 18.5], -11.22, 3.87],
  [['e', 18.5], -4.92, 3.87],
  [['e', -17.5], -33.73, 2.75],
];
const units = UNITS.map(([w, a, y]) => on(w, a - 0.42, a + 0.42, y, y + 0.6, 0, 0.42));

/** The signs that stand out of the walls: their wall, along it, their middle's height, how large. */
export const BLADES: readonly (readonly [Wall, number, number, number])[] = [
  [['e', -38], -17.6, 4.5, 1],
  [['e', -38], -7.3, 4.4, 0.8],
  [['e', -38], 8.1, 4.45, 1],
  [['e', -38], 11.7, 4.45, 0.85],
  [['w', -25], -15.2, 4, 0.7],
  [['w', -25], 5.85, 3.9, 0.62],
  [['w', -25], 14.2, 4.4, 0.8],
  [['s', 20], -8.4, 3.7, 0.45],
  [['s', 20], -23, 4.4, 0.8],
  [['s', 20], 5.2, 3.7, 0.45],
  [['s', 20], 22.8, 4.4, 0.8],
  [['w', -25], -3.1, 4.35, 0.9],
  [['e', -12], -3.1, 4.35, 0.9],
];
const blades = BLADES.map(([w, a, y, k]) =>
  on(w, a - 0.09, a + 0.09, y - 0.62 * k, y + 0.62 * k, 0, 0.18 + 0.95 * k),
);

/** The handrails: a bar at the hand's height, under which a shot goes; jumped over, never through. */
const BAR = { r: 0.05, y0: 0.9, y1: 1.03 };
const [near, far] = FOOTBRIDGE;
const rail = (x0: number, x1: number, y: number, z: number): Box => [
  x0,
  x1,
  y + BAR.y0,
  y + BAR.y1,
  z - BAR.r,
  z + BAR.r,
];
const [stair] = FLIGHTS;
/** The footbridge's stair: a length of rail each two steps, on the street's side all the way, on the wall's until it meets it. */
const banister = (x: number, last: number): Box[] =>
  Array.from({ length: last / 2 }, (_, i): Box => {
    const [rise, run] = [(stair.to - stair.from) / stair.n, (stair.z1 - stair.z0) / stair.n];
    const y = stair.from + rise * (2 * i + 1);
    const z = stair.z1 - run * 2 * i;
    return [x - BAR.r, x + BAR.r, y + 0.72, y + rise + BAR.y1, z - 2 * run, z];
  });
const rails: Box[] = [
  rail(near[0], near[1], near[3], near[4] + BAR.r),
  rail(near[0], stair.x0 - 0.1, near[3], near[5] - BAR.r),
  rail(far[0], far[1], far[3], far[4] + BAR.r),
  rail(far[0], far[1], far[3], far[5] - BAR.r),
  ...banister(stair.x0 + 0.03, 16),
  ...banister(stair.x1 - 0.05, 10),
];

/** The leader's tower: a pillar on each side of its gate, and a round pier on each of its corners. */
const { x: X, z0: Z0, z1: Z1, gate: GAP, lintel: LINTEL } = HALL;
const side =
  (s: number) =>
  (a: number, b: number, y: number, z0: number, z1: number): Box => [
    Math.min(s * a, s * b),
    Math.max(s * a, s * b),
    0,
    y,
    z0,
    z1,
  ];
const pillars = [-1, 1].map(s => side(s)(GAP + 0.35, GAP + 0.75, LINTEL, Z1, Z1 + 0.48));
export const PIERS: Box[] = [-1, 1].flatMap(s => [
  side(s)(X - 0.3, X + 0.28, SIDE.top, Z0 - 0.3, Z0),
  side(s)(X, X + 0.28, SIDE.top, Z0, Z0 + 0.35),
  side(s)(X - 0.3, X + 0.28, SIDE.top, Z1, Z1 + 0.3),
  side(s)(X, X + 0.28, SIDE.top, Z1 - 0.55, Z1),
]);
/** The floodlights' stands in the yard, and the net's outer pole. */
const stands = [
  [7.9, 41.4],
  [-7.9, 40.87],
].map(([x, z]): Box => [x - 0.16, x + 0.16, 0, 2.1, z - 0.16, z + 0.16]);

/** All of it, collided with here and drawn by its own pieces. */
export const SOLIDS: Box[] = [
  ...camp,
  ...site,
  ...lobby,
  ...Object.values(STATION).flat(),
  ...trolleys,
  ...heaps,
  ...dummies,
  ...awnings,
  ...CLIMBS,
  ...units,
  ...blades,
  ...rails,
  ...stands,
  [7.05, 7.35, 0, 2.3, 33.62, 34.02],
  ...pillars,
];
