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
  { name: 'to the terrace', a: [-24.8, 5.2, 15.5], b: [-28.2, 5.6, 15.5], run: 2, calm: true },
  { name: 'off the terrace', a: [-28.2, 5.6, 9], b: [-24.8, 4.4, 9], run: 2 },
  { name: 'over the square’s lane', a: [-21, 4.4, 4.2], b: [-21, 5.2, 0.8] },
  { name: 'over the second lane', a: [-21, 5.2, -6.8], b: [-21, 4.8, -10.2] },
  { name: 'to the north', a: [-20, 4.8, -16.8], b: [-20, 5.4, -19.7] },
  { name: 'onto the market', a: [-17.7, 5.4, -28], b: [-13.8, 4.8, -28] },
  { name: 'off the market', a: [13.8, 4.8, -33], b: [17.7, 5.8, -33] },
  { name: 'to the scaffolding', a: [26, 5.8, -19.7], b: [26, 5.8, -16.8], run: 2, calm: true },
  { name: 'off the first floor', a: [26, 3.6, 7.8], b: [26, 4.4, 11], run: 2, on: 0.6, calm: true },
  { name: 'south-east houses', a: [17.2, 5.2, 18.5], b: [13.8, 4, 18.5] },
];

/** Short cuts off it: the western houses between them, the site's first row. */
export const SPURS: Gap[] = [
  { name: 'terrace roofs', a: [-30.8, 5.6, 12], b: [-34.2, 6.4, 12], run: 2, calm: true },
  { name: 'third house to the terrace', a: [-24.8, 4.8, -12], b: [-28.2, 6.4, -12] },
  { name: 'terrace to the north', a: [-30, 6.4, -16.8], b: [-30, 5.4, -19.7] },
  { name: 'south to the first house', a: [-13, 4, 13.7], b: [-13, 4.4, 10.8] },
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
    { from: [-4.4, 0, 21.3], at: [-5.2, 21.3], to: [-7.2, 1.4, 21.3] },
    { from: [-6.6, 1.4, 21.3], at: [-7.6, 21.3], to: [-9.9, 2.7, 21.3] },
    { from: [-9.9, 2.7, 21.9], at: [-9.9, 21], to: [-9.9, 4, 18.6] },
  ],
  market: [
    { from: [15.7, 0, -19], at: [15.7, -20.6], to: [15.7, 1.4, -22.7] },
    { from: [15.7, 1.4, -22], at: [15.7, -23], to: [15.7, 2.8, -25.3] },
    { from: [15.7, 2.8, -24.6], at: [15.7, -25.6], to: [15.7, 4.2, -27.8] },
    { from: [16.4, 4.2, -28], at: [15, -28], to: [12.6, 4.8, -28] },
  ],
  square: [
    { from: [-10.7, 0, 4], at: [-10.7, 5.2], to: [-10.7, 1.4, 7.3] },
    { from: [-10.7, 1.4, 6.6], at: [-10.7, 7.6], to: [-10.7, 2.8, 9.8] },
    { from: [-10, 2.8, 9.8], at: [-11, 9.8], to: [-13.6, 4.4, 9.8] },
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
