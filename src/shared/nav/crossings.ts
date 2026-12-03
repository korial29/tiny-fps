import { HIGH, LOW, MID } from '../routes/highline';
import { leap } from '../routes/legs';
import type { Leg } from '../routes/legs';
import type { Vec3 } from './types';

/** The routes, fastest first: the Spine, Midtown, the Lowline. */
export const ROUTES = [HIGH, MID, LOW];

/**
 * MOON's walks across the rille, x0 and x1 and the route each is a crossing of: the bridge (the
 * first), and round the rille's two closed ends (the west with the long jump, the east with the
 * stones). The jumps are links of their own.
 */
export const ACROSS: [x0: number, x1: number, route: number][] = [
  [74, 86, 0],
  [-60, 0, 1],
  [160, 220, 2],
];

/**
 * The jumps over MOON's rille from red's side, as moon/crossings.test.ts flies them: the west long jump (a
 * sprint jumped at the lip, a dash late in the air), and the east stones at 1.2, 2.4 and 1.2 m,
 * each a jump that comes down on the stone. Blue's are their mirror. With the bridge, they are the
 * moon's three routes, an index of ROUTES each, so that bots spread over them.
 */
export const CROSSINGS: [route: number, start: Vec3, legs: Leg[]][] = [
  [1, [18, 0, 169], [leap([18, 147], [18, 125], 0, { dash: 20 })]],
  [
    2,
    [128.5, 0, 150],
    [
      [128.5, 150, 128.5, 145, 1.2],
      [128.5, 145, 132.5, 140, 2.4],
      [132.5, 140, 128.5, 135, 1.2],
      [128.5, 135, 128.5, 130, 0],
    ].map(([ax, az, tx, tz, y]) => leap([ax, az], [tx, tz], y, { sprint: false, land: true })),
  ],
];

/** Where a leg ends: a jump steers for its `to`, which is on the roof it lands on. */
export const end = (l: Leg): Vec3 => [l.to[0], l.y, l.to[1]];
