// The evacuation ship as bodies and shots meet it (docs/CAVES.md, The way out): the same boxes for the three factions'
// ships (client/caves/ship/), which stand on one footprint. Its own space, metres: x its right, y up from its soles,
// z toward its stern, where its ramp is down.
import { TEX } from '../types';
import type { Brush } from '../world';
import type { CavesDef, Vec3, Zone } from './types';

type Berth = CavesDef['ship'];

/** The bay: half its width, its floor, its ceiling, from its end wall to the ramp's hinge. */
const BAY = { x: 1.23, y: 1.04, top: 2.96, z: [0.1, 4.6] } as const;
/** The ramp: half its width, its lip on the ground, and its steps, too low to be felt. */
const RAMP = { x: 1.25, z: 6.89, steps: 10 } as const;

/** A leg, on the right and ahead or behind: round the stood shin and foot of the three ships (client/dropship/legs.ts), up to its thigh. */
const LEG = { x: [2.45, 3.05], z: 1.95, half: 0.3, top: 1.9 } as const;

/** Each from its low corner to its high one. Nothing passes under the hull: it hangs under a metre from the ground. */
const BOXES: readonly (readonly [Vec3, Vec3])[] = [
  // The bay's floor and all under it, its sides, its roof; then the nose.
  [
    [-1.85, 0, 0],
    [1.85, BAY.y, BAY.z[1]],
  ],
  [
    [-1.85, BAY.y, 0],
    [-BAY.x, 3.3, BAY.z[1]],
  ],
  [
    [BAY.x, BAY.y, 0],
    [1.85, 3.3, BAY.z[1]],
  ],
  [
    [-1.4, BAY.top, 0],
    [1.4, 3.8, BAY.z[1]],
  ],
  [
    [-1.85, 0, -4.6],
    [1.85, 3.3, BAY.z[0]],
  ],
  [
    [-1.1, 0.9, -6.4],
    [1.1, 2.4, -4.6],
  ],
  // The four rotors' ducts: he walks under them.
  ...[-3.85, 4].flatMap(z =>
    [-1, 1].map((s): [Vec3, Vec3] => [
      [Math.min(s * 1.85, s * 4.2), 2.3, z - 1.1],
      [Math.max(s * 1.85, s * 4.2), 3.2, z + 1.1],
    ]),
  ),
  // The four legs it stands on.
  ...[-LEG.z, LEG.z].flatMap(z =>
    [-1, 1].map((s): [Vec3, Vec3] => [
      [Math.min(s * LEG.x[0], s * LEG.x[1]), 0, z - LEG.half],
      [Math.max(s * LEG.x[0], s * LEG.x[1]), LEG.top, z + LEG.half],
    ]),
  ),
  ...Array.from({ length: RAMP.steps }, (_, i): [Vec3, Vec3] => {
    const long = (RAMP.z - BAY.z[1]) / RAMP.steps;
    return [
      [-RAMP.x, 0, BAY.z[1] + i * long],
      [RAMP.x, BAY.y * (1 - (i + 0.5) / RAMP.steps), BAY.z[1] + (i + 1) * long],
    ];
  }),
];

/** A point of the ship's space on the map; its yaw is a quarter turn's, so a box stays a box. */
export const onShip = ({ at, yaw }: Berth, [x, y, z]: Vec3): Vec3 => {
  const [c, s] = [Math.round(Math.cos(yaw)), Math.round(Math.sin(yaw))];
  return [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c];
};
const boxed = (ship: Berth, a: Vec3, b: Vec3): Zone => {
  const [p, q] = [onShip(ship, a), onShip(ship, b)];
  const by = (f: typeof Math.min) => p.map((v, i) => f(v, q[i])) as Vec3;
  return { min: by(Math.min), max: by(Math.max) };
};

/** Where he stands in the bay: on its floor, half way in. */
export const bayOf = (ship: Berth): Vec3 => onShip(ship, [0, BAY.y, 2.8]);
/** The bay, from a step past the ramp's hinge. */
export const insideOf = (ship: Berth): Zone =>
  boxed(ship, [-BAY.x, BAY.y - 0.2, BAY.z[0]], [BAY.x, BAY.top, BAY.z[1] - 0.5]);

/** What is solid of it; the page draws the ship itself (Brush.ghost), and no chain holds on it. It is there once it has touched down (land.ts settle()). */
export const shipBrushes = (ship: Berth): Brush[] =>
  BOXES.map(([a, b]) => ({
    ...boxed(ship, a, b),
    top: TEX.STEEL,
    side: TEX.STEEL,
    ghost: true,
    slick: true,
    lands: true,
  }));
