// The numbers of the jails' light and far scenery (client/cells/), drawn only: what stands is in
// shared/cells/data.ts. A blockout (docs/ESCAPE.md, lot 2): lamps that show each room's way on, no dressing.
import { AIR, ARMOURY, FLOOR, HEAD, SHUTTLE, TOWERS } from '../../shared/cells/data';
import { TOWERS as TOWER } from '../../shared/fort/data';
import type { LampAt } from '../fort/data';
import type { Vec3 } from '../mesh';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
const { block: B, court: K, terrace: T } = FLOOR;
/** A lamp of a low hall, wide: floor, walls and guard told apart to its corners. */
const HALL_LIGHT = { cone: 0.3, range: 8.5, color: [3.4, 2.4, 1.4] as Vec3 };
/** Over what he must go to: the brightest of its room, and white. */
const GOAL_LIGHT = { cone: 0.5, range: 6.5, color: [6, 5.6, 4.6] as Vec3 };
/** On the ramparts and the terrace: a floodlight. */
const FLOOD = { cone: 0.35, range: 16, color: [5, 4.6, 3.8] as Vec3 };
/** Under the ceiling of a room. */
const under = (x: number, y: number, z: number, light = HALL_LIGHT): LampAt => ({
  at: [x, y, z],
  room: true,
  light,
});
const JAIL = B + 3;

/** The lamps, in the order of his way: one over what he must see next, the dark left to hide in between. */
export const LAMPS: LampAt[] = [
  // The cell, over the grate's side; the sump; the first guard, seen from the mouth; the door he watches.
  under(-25.4, AIR.cell[3], 38.2),
  under(-15.2, AIR.sump[3], 36.8),
  under(-10.6, AIR.hall[3], 28),
  under(-8, AIR.hall[3], 23.5, GOAL_LIGHT),
  // The corridor: its two ends and its middle, the open cells dark.
  under(-3.6, JAIL, 23.5),
  under(5.8, JAIL, 23),
  under(15.6, JAIL, 23.5, GOAL_LIGHT),
  // The guard's table, the first weapon, the stair's foot.
  under(21, JAIL, 29.4),
  under(24, JAIL, 23.5, GOAL_LIGHT),
  under(27.7, JAIL, 21.6),
  // The stair's head; the nook beside it, where the step up to the roofs is.
  under(28, HEAD.in[3], 10.4),
  { at: [23, 3.3, 13], yaw: N },
  // The yard: the armoury's door, seen from the far end; the palace's foot between the stores.
  { at: [ARMOURY.out[1], 3.4, -6.2], yaw: E, light: FLOOD },
  { at: [9.5, 5, 13], yaw: N },
  { at: [-3.5, 5, 13], yaw: N },
  ...TOWERS.map(({ x, z }) => under(x, TOWER.eaves + 0.06, z)),
  // The armoury: the second weapon, then the way out.
  under(-24.4, ARMOURY.in[3], -6.2, GOAL_LIGHT),
  under(-28, ARMOURY.in[3], -6.2),
  under(-28.2, ARMOURY.in[3], -13.6),
  // The ramparts: outside the way out, on the turret, by the breach; the lodge; the court's stair and its guards' door.
  { at: [-28.2, 4.2, -17], yaw: N },
  { at: [-27, 3.4, -48.6], yaw: E },
  { at: [28, 4.6, -26], yaw: N, light: FLOOD },
  { at: [21, T + 5, -43.6], yaw: S, light: FLOOD },
  { at: [27, T + 5, -43.6], yaw: S, light: FLOOD },
  { at: [19.5, T + 5, -47], yaw: W, light: FLOOD },
  { at: [-9, K + 3.4, -17], yaw: N },
  { at: [4.4, T + 2.6, -17], yaw: N },
  // The shuttle's hold.
  under(24, SHUTTLE.hold[3], -45, GOAL_LIGHT),
];

/** Lights that show themselves and light nothing: [x0, x1, y0, y1, z0, z1], colour. */
export const BEACONS: [box: readonly number[], rgb: Vec3][] = [
  // The shuttle's hold, its far wall; the landing's marks either side of the way to its ramp.
  [
    [22.6, 25.4, T + 0.9, T + 3.2, -47.38, -47.3],
    [1.5, 1.65, 1.7],
  ],
  ...[-41, -37.6, -34.2].flatMap(z =>
    [21.6, 26.2].map((x): [number[], Vec3] => [
      [x, x + 0.2, T, T + 0.12, z, z + 0.6],
      [0.5, 1.7, 1.5],
    ]),
  ),
  // Where each weapon lies, on the floor of its opening.
  [
    [24.62, 24.98, B, B + 0.03, 22.6, 24.4],
    [2, 1.7, 0.9],
  ],
  [
    [-25.38, -25.02, 0, 0.03, -7.1, -5.3],
    [2, 1.7, 0.9],
  ],
  // The armoury's front, seen over all that stands in the yard: his red, either side of the door.
  [
    [-19.5, -19.44, 3.7, 6.6, -4.9, -4.3],
    [2.2, 0.3, 0.16],
  ],
  [
    [-19.5, -19.44, 3.7, 6.6, -8.1, -7.5],
    [2.2, 0.3, 0.16],
  ],
  // The shuttle's masts, seen from the way out of the armoury.
  ...[18.4, 29.4].map((x): [number[], Vec3] => [
    [x, x + 0.2, T + 2.2, T + 9, -44.6, -44.4],
    [0.5, 1.9, 1.7],
  ]),
  // Along the ramparts' outer edge, on the parapet: the way round, from its start.
  ...[-22, -30, -38].map((z): [number[], Vec3] => [
    [-32.3, -32.1, 1.1, 1.7, z, z + 0.5],
    [1.7, 0.7, 0.2],
  ]),
  ...[-20, -12, -4, 4].map((x): [number[], Vec3] => [
    [x, x + 0.5, 1.1, 1.7, -53.3, -53.1],
    [1.7, 0.7, 0.2],
  ]),
  // The palace's windows over the yard.
  ...[-26, -10, -5, 5, 10, 26].map((x): [number[], Vec3] => [
    [x - 0.5, x + 0.5, 8.6, 11.4, 12.94, 13],
    [0.9, 0.2, 0.08],
  ]),
];

/** The lava far under the ramparts, and the volcano's rim behind it: a ring of rocks round the map. */
export const LAVA = { box: [-420, 420, -32, -30, -300, -70], rgb: [1.7, 0.36, 0.06] as Vec3 };
/** The glow over the lava, behind the rim: what the ramparts run toward, its rocks black before it. */
export const GLOW = { box: [-330, 330, -30, 40, -302, -300], rgb: [0.75, 0.13, 0.03] as Vec3 };
export const RING = { n: 26, r: 250, r2: 45, w: 44, foot: -30, h: 24, light: 0.12 } as const;
