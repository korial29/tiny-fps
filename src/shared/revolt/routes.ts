// The leaps over the insurgent city's streets (docs/UPRISING.md): the loop of roofs that links the three
// quarters, its spurs, and the steps up to it. The bots' mesh links them (WorldDef.jumps) and the tests fly
// them with the real physics, both ways.
import { leap } from '../routes/legs';
import type { Leg } from '../routes/legs';
import type { Vec3 } from './data';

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
];

/** Onto something higher that it touches: from the floor before it, over its edge. */
export interface Hop {
  from: Vec3;
  at: [number, number];
  to: Vec3;
}
export const HOPS: Record<string, Hop[]> = {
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

/** What the bots' mesh links: every gap both ways, every hop up (down is a drop, the mesh's own). */
export const JUMPS = [
  ...[...LOOP, ...SPURS].flatMap(g => [across(g), across(back(g))]),
  ...Object.values(HOPS).flat().map(hop),
];
