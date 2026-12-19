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
 * Red's road along `lane` (its camp front first): from the buggy, out past the crate, the lane's
 * turns, the line, the twin turns and the other camp's front, its flag a few metres on: the bot
 * gets out there (valet.ts RIDE.END), not after a detour round the camp.
 */
const along = (lane: P2[]): P2[] => {
  const [x, , z] = BEACH.rovers![0];
  const turns = lane.slice(1);
  const out = ROAD.out as unknown as P2;
  const twin = ([a, b]: P2): P2 => [a, ZED - b];
  return [[x, z], out, ...turns, ...turns.slice(0, -1).reverse().map(twin), twin(lane[0])];
};

/**
 * The two roads, red's then blue's, along the first of the lanes from the east whose road no brush
 * taller than a step comes within ROAD.clear of; none when every lane's does.
 */
export const roadsOf = (lanes: P2[][], brushes: Brush[], gy: Ground): Vec3[][] | undefined => {
  const tall = brushes
    .filter(b => b.max[1] > gy((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2) + STEP_H)
    .map((b): Quad => [b.min[0], b.min[2], b.max[0], b.max[2]]);
  for (const lane of [...lanes].reverse()) {
    const road = along(lane);
    const clear = road
      .slice(1)
      .every((p, i) => tall.every(q => quadToSegment(q, road[i], p) >= ROAD.clear));
    if (clear) {
      const red = road.map(([x, z]): Vec3 => [x, gy(x, z), z]);
      return [red, red.map(([x, y, z]): Vec3 => [x, y, ZED - z])];
    }
  }
  return undefined;
};
