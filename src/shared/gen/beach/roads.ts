// The buggies' roads of a plain generated Landfall (the user, 2026-12-19): one a team from its
// buggy to the other camp, along one of the field's lanes (field.ts), which the field keeps clear
// of its rocks and debris; blue's is red's mirrored (the hand-made map's, beach/level.ts, is
// its own mirror, so its reverse). The bots drive them (valet.ts roadOf()). No DOM, no Node API.
import { BEACH } from '../../beach';
import { ZED, type Vec3 } from '../../beach/constants';
import { STEP_H } from '../../constants/core';
import type { Brush } from '../../world';
import { ROAD } from './data';
import { quadToSegment, type Quad } from './field';
import type { P2 } from './types';

type Ground = (x: number, z: number) => number;

/**
 * Red's road along `lane` (its camp front first): from the buggy, out past the crate (and along
 * the camp's front to the lane's start when its near turn is west of it: a bot cutting across
 * from `out` to a west turn slid past it into the field, seed 23758), the lane's turns, the line, the twin turns and the other camp's front, its flag a few metres on: the bot
 * gets out there (valet.ts RIDE.END), not after a detour round the camp.
 */
const along = (lane: P2[]): P2[] => {
  const [x, , z] = BEACH.rovers![0];
  const turns = lane.slice(1);
  const out: P2 = ROAD.out;
  const twin = ([a, b]: P2): P2 => [a, ZED - b];
  const west = turns[0][0] < lane[0][0] ? [lane[0]] : [];
  return [[x, z], out, ...west, ...turns, ...turns.slice(0, -1).reverse().map(twin), twin(lane[0])];
};

/**
 * The roads, red's then their mirrors, blue's: one along each lane whose road is no longer than
 * ROAD.long and no brush taller than a step comes within ROAD.clear of (the user, 2026-12-19: every clear lane, for variety; a
 * bot draws one a ride, valet.ts roadOf()); none when every lane's does.
 */
export const roadsOf = (lanes: P2[][], brushes: Brush[], gy: Ground): Vec3[][] | undefined => {
  const tall = brushes
    .filter(b => b.max[1] > gy((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2) + STEP_H)
    .map((b): Quad => [b.min[0], b.min[2], b.max[0], b.max[2]]);
  const red = lanes
    .map(along)
    .filter(
      road =>
        road
          .slice(1)
          .reduce((m, p, i) => m + Math.hypot(p[0] - road[i][0], p[1] - road[i][1]), 0) <=
          ROAD.long &&
        road.slice(1).every((p, i) => tall.every(q => quadToSegment(q, road[i], p) >= ROAD.clear)),
    )
    .map(road => road.map(([x, z]): Vec3 => [x, gy(x, z), z]));
  return red.length
    ? [...red, ...red.map(r => r.map(([x, y, z]): Vec3 => [x, y, ZED - z]))]
    : undefined;
};
