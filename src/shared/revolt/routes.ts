// The leaps over the insurgent city's streets (docs/UPRISING.md): the loop of roofs that links the three
// quarters, its spurs, and the steps up to it. The bots' mesh links them (WorldDef.jumps) and the tests fly
// them with the real physics, both ways.
import { leap } from '../routes/legs';
import type { Leg } from '../routes/legs';
import type { Vec3 } from './data';
import { ESCAPES, SCAFFOLD } from './climbs';
import type { Escape } from './climbs';
import { AWNINGS, CLOTH } from './solids';
import { spot } from './wall';
import type { Wall } from './wall';

/** A leap between two roofs: where it takes off on each, at the edges that face each other. */
export interface Gap {
  name: string;
  a: Vec3;
  b: Vec3;
  /** Metres of run-up on each side and past the far edge to where it lands. */
  run?: number;
  on?: number;
  /** Jumped at a run, not a sprint: a narrow landing a ninja would fly past. */
  calm?: true;
}

/** Clockwise from the garrison: west, north, east, and back over the bridge. */
export const LOOP: Gap[] = [
  { name: 'south-west houses', a: [-13.8, 4, 18.5], b: [-17.2, 5.2, 18.5] },
  { name: 'the broken footbridge', a: [-29.8, 5, 16.1], b: [-33.4, 5, 16.1], calm: true },
  { name: 'onto the bus', a: [-38.2, 5.4, 8.85], b: [-36.8, 3.2, 8.85], run: 1.2, calm: true },
  { name: 'off the bus', a: [-27.1, 3.2, 8.85], b: [-24.8, 4.2, 8.85] },
  { name: 'over the square’s lane', a: [-21, 4.2, 4.2], b: [-21, 5.2, 0.8] },
  { name: 'over the second lane', a: [-21, 5.2, -6.8], b: [-21, 4.8, -10.2] },
  { name: 'to the north', a: [-20, 4.8, -16.8], b: [-20, 5.4, -19.7] },
  { name: 'onto the market', a: [-17.7, 5.4, -28], b: [-13.8, 4.8, -28] },
  { name: 'off the market', a: [13.8, 4.8, -33], b: [17.7, 5.8, -33] },
  { name: 'to the scaffolding', a: [26, 5.8, -19.7], b: [26, 5.8, -16.8], run: 2, calm: true },
  { name: 'off the first floor', a: [26, 3.6, 8], b: [26, 4.4, 11], run: 2, on: 0.6, calm: true },
  { name: 'south-east houses', a: [17.2, 5.2, 18.5], b: [13.8, 4, 18.5] },
];

/** Short cuts off it: between the first row's houses. */
export const SPURS: Gap[] = [
  { name: 'south to the first house', a: [-13, 4, 13.7], b: [-13, 4.2, 10.8] },
  { name: 'south to the east house', a: [13, 4, 13.7], b: [13, 4.6, 10.8] },
  // East (the user, 2027-01-01: more ways over the roofs): from the east house into the scaffolding, from the
  // second house to its high deck and over the north lane.
  {
    name: 'into the scaffolding',
    a: [18.3, 4.6, 4.5],
    b: [21.9, 3.6, 2.4],
    on: 0.3,
    run: 2,
    calm: true,
  },
  { name: 'to its high deck', a: [18.3, 6, -5.6], b: [22, 7.2, -5.6], on: 1.4 },
  { name: 'over the north lane', a: [18, 6, -16.8], b: [18, 5.8, -19.7] },
];

/** Onto something higher that it touches: from the floor before it, over its edge. */
export interface Hop {
  from: Vec3;
  at: [number, number];
  to: Vec3;
}
const lift = (wall: Wall, u: number, [o0, o1, o2]: readonly number[], y0: number, y1: number) => {
  const [[fx, fz], at, [x, z]] = [spot(wall, u, o0), spot(wall, u, o1), spot(wall, u, o2)];
  return { from: [fx, y0, fz], at, to: [x, y1, z] } satisfies Hop;
};
/** Each awning's way: where along it, clear of its blade and of the street's cars, and the roof over it; the run-up's start and its jump. */
const LIFTS: readonly (readonly [number, number, number?, number?])[] = [
  [12.7, 5.4, 2.6, 2.3],
  [18.3, 5.4],
  [-11.8, 4.8],
  [4.8, 4.2],
  [-21.8, 5.2],
  [19.1, 5.2],
  [23.9, 5.2],
  [-21.3, 5.4, 2.1, 1.9],
  [-28.95, 5.4],
  [26.65, 5.8],
  [6.9, 4.6],
  [-2.45, 6],
];
/** Before a fire escape: where the run-up starts and where one jumps, out of the wall. A man who comes at a run takes off farther, or his head meets the landing. */
const STILL = [2.3, 2.1] as const;
const RUNNING = [4.1, 2.8] as const;
const escapes = (from: (e: Escape) => readonly [number, number]): Hop[] =>
  ESCAPES.flatMap(e => {
    const { wall, a, b, y, roof, open } = e;
    const u = open === 'a' ? a + 0.7 : b - 0.7;
    return [lift(wall, u, [...from(e), 0.6], 0, y), lift(wall, u, [0.95, 0.75, -1.2], y, roof)];
  });
const [x0, x1, , high, z0, z1] = SCAFFOLD.deck;
const mid = (z0 + z1) / 2;
export const HOPS: Record<string, Hop[]> = {
  // From the pavement onto an awning, and from it to the roof.
  awnings: LIFTS.flatMap(([u, roof, o0 = 4, o1 = 2.7], i) => [
    lift(AWNINGS[i][0], u, [o0, o1, 0.75], 0, (CLOTH.top + CLOTH.low) / 2),
    lift(AWNINGS[i][0], u, [0.8, 0.7, -1.2], CLOTH.top, roof),
  ]),
  // Up a fire escape, by the end that has no rail.
  escapes: escapes(() => STILL),
  // Out of the station by its broken skylight.
  skylight: [
    { from: [-1.4, 0, mid], at: [-1.1, mid], to: [0.3, SCAFFOLD.crates[3], mid] },
    { from: [0, SCAFFOLD.crates[3], mid], at: [0.4, mid], to: [(x0 + x1) / 2, high, mid] },
  ],
  east: [{ from: [15.5, 4.6, 7], at: [15.5, 4.2], to: [15.5, 6, -0.4] }],
  forecourt: [
    { from: [-6.6, 0, 23.4], at: [-6.6, 22.3], to: [-6.9, 1.5, 21.2] },
    { from: [-6.9, 1.5, 21.2], at: [-7.8, 21.2], to: [-10.6, 2.6, 21.2] },
    { from: [-10.6, 2.6, 21.6], at: [-10.6, 20.6], to: [-10.6, 4, 18.4] },
  ],
  market: [
    { from: [15.7, 0, -19], at: [15.7, -20.6], to: [15.7, 1.4, -22.7] },
    { from: [15.7, 1.4, -22], at: [15.7, -23], to: [15.7, 2.8, -25.3] },
    { from: [15.7, 2.8, -24.6], at: [15.7, -25.6], to: [15.7, 4.2, -27.8] },
    { from: [16.4, 4.2, -28], at: [15, -28], to: [12.6, 4.8, -28] },
  ],
  square: [
    { from: [-9, 0, 4.8], at: [-9.9, 4.8], to: [-11, 1.5, 4.8] },
    { from: [-11, 1.5, 5], at: [-11, 5.9], to: [-11, 2.6, 9] },
    { from: [-10.6, 2.6, 9], at: [-11.6, 9], to: [-13.8, 4.2, 9] },
  ],
  marquee: [
    { from: [-32.4, -0.1, -6.8], at: [-33.5, -6.8], to: [-34.6, 1.34, -6.8] },
    { from: [-34.6, 1.34, -7.2], at: [-34.6, -8.1], to: [-34.6, 2.5, -12.4] },
    { from: [-34.2, 2.5, -12.8], at: [-35.3, -12.8], to: [-37, 4.1, -12.8] },
    { from: [-36.6, 4.1, -12.8], at: [-37.6, -12.8], to: [-39.4, 5.4, -12.8] },
  ],
  nave: [
    { from: [-8, 4.8, -27], at: [-5.8, -27], to: [-3.8, 6.2, -27] },
    { from: [8, 4.8, -27], at: [5.8, -27], to: [3.8, 6.2, -27] },
  ],
  site: [
    { from: [26, 5.8, -16.4], at: [26, -14.9], to: [26, 7.2, -12.6] },
    { from: [26, 4.4, 11.3], at: [26, 12.6], to: [26, 5.2, 15] },
  ],
};

/** The fast way north, for who dares: along the leader's tower's side, from a roof to the market's over a lane and a street. */
const alongside = (x: number, y: number, z: number, to: number): { from: Vec3; legs: Leg[] } => ({
  from: [x + Math.sign(x) * 1.6, y, z + 4],
  legs: [leap([x, z], [to, -26], 4.8, { run: true, double: 10, sprint: true })],
});
export const RUNS = { west: alongside(-12.4, 4.8, -14, -8.2), east: alongside(12.4, 6, -12, 8.2) };

/** A gap's leap from `a` to `b`, with its run-up. */
export const across = ({ a, b, run = 3, on = 1.2, calm }: Gap): { from: Vec3; legs: Leg[] } => {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const l = Math.hypot(dx, dz);
  const [ux, uz] = [dx / l, dz / l];
  return {
    from: [a[0] - ux * run, a[1], a[2] - uz * run],
    legs: [leap([a[0], a[2]], [b[0] + ux * on, b[2] + uz * on], b[1], { sprint: !calm })],
  };
};
export const back = (g: Gap): Gap => ({ ...g, a: g.b, b: g.a });
export const hop = ({ from, at, to }: Hop): { from: Vec3; legs: Leg[] } => ({
  from,
  legs: [leap(at, [to[0], to[2]], to[1], { sprint: false })],
});

/** Capture the flag's: no room to run at the one in the leader's lane, 3 m wide. */
const RUN_UPS = [
  ...escapes(({ wall: [side, at] }) => (side === 'e' && at === -12 ? STILL : RUNNING)),
  // The back lane's east one, from blue's side: a bench stands in the way of a straight run, so along the wall.
  { from: [10.4, 0, 10.8], at: [8.7, 11.3], to: [7.5, 2.75, 13.1] },
] satisfies Hop[];
const jumps = (hops: readonly Hop[]) => [
  ...[...LOOP, ...SPURS].flatMap(g => [across(g), across(back(g))]),
  ...hops.map(hop),
  ...Object.values(RUNS),
];

/** What the bots' mesh links: every gap both ways, every hop up (down is a drop, the mesh's own). */
export const JUMPS = jumps(Object.values(HOPS).flat());
/** The same with the fire escapes taken at a run, as bots come to them from a flag (ctf.ts). */
export const RUN_JUMPS = jumps(Object.values({ ...HOPS, escapes: RUN_UPS }).flat());
