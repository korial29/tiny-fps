// The routes of a generated Seraphfall, a lane each (the user, 2026-12-16: bots only captured on
// generated maps once they had route legs with rush): out of the camp to the lane's start, over its
// gaps to its floor on the centre line; and home the same way back, to the flag. A gated gap's leap
// starts from a run-up (data.ts STONE.back). Blue's are their mirror. The bots' mesh links each as
// its route's (nav/build.ts), so a team's bots spread over the lanes. No DOM, no Node API.
import { leap, mirror } from '../../routes/legs';
import type { Leg } from '../../routes/legs';
import { MID, ZED } from '../../seraph/constants';
import { LEVEL, PERCH } from '../../seraph/frame';
import { GAPS, STONE } from './data';
import { gated } from './lane';
import type { Lane, Vec3 } from './types';

/** A route's run: rushed, the bot running it does not stop to fight (Leg.rush). */
const go = (x: number, z: number, y: number): Leg => ({
  k: 'go',
  to: [x, z],
  y,
  sprint: true,
  rush: true,
});

/** A route's chain of legs from `from`, as the mesh links it. */
export interface Chain {
  from: Vec3;
  legs: Leg[];
}

/** Where a run down the low lane's stair ends on the anchor: clear of its last step by a body. */
const FOOT = 1.5;

/** Where a lane leaves the perch: a step in from its front edge. */
const START = PERCH.z[0] + 2;

/** The legs over each gap of a lane, toward the centre line. */
const out = ({ stones, gaps }: Lane): Leg[] =>
  gaps.flatMap(({ kind }, i) => {
    const [a, b] = [stones[i], stones[i + 1]];
    const off = a.z[0] + STONE.edge;
    return [
      ...(gated(kind) ? [go(a.x, off + STONE.back, a.y)] : []),
      leap([a.x, off], [b.x, b.z[1] - STONE.land], b.y, GAPS[kind].air),
    ];
  });

/** The legs over each gap of a lane, from the centre line home. */
const home = ({ stones, gaps }: Lane): Leg[] =>
  gaps
    .flatMap(({ kind }, i) => {
      const [a, b] = [stones[i], stones[i + 1]];
      const off = b.z[1] - STONE.edge;
      return [
        ...(gated(kind) ? [go(b.x, off - STONE.back, b.y)] : []),
        leap([b.x, off], [a.x, a.z[0] + STONE.land], a.y, GAPS[kind].air),
      ].reverse();
    })
    .reverse();

/** By lane: red's way out and home, then blue's, their mirror across the centre line. */
export const routes = (lanes: Lane[], base: Vec3): Chain[][] =>
  lanes.map(lane => {
    const { x, stones, stair } = lane;
    const end = stones.at(-1)!;
    // Onto the low lane's anchor down the stair, and back up it.
    const down = stair ? [go(x, stair.foot - FOOT, stones[0].y)] : [];
    const up = stair ? [go(x, stair.foot - FOOT, stones[0].y), go(x, START, LEVEL.perch)] : [];
    const red: Chain[] = [
      {
        from: base,
        legs: [go(x, START, LEVEL.perch), ...down, ...out(lane), go(end.x, MID, end.y)],
      },
      {
        from: [end.x, end.y, MID],
        legs: [...home(lane), ...up, go(base[0], base[2], base[1])],
      },
    ];
    return [
      ...red,
      ...red.map(({ from: [fx, fy, fz], legs }) => ({
        from: [fx, fy, ZED - fz] as Vec3,
        legs: legs.map(l => mirror(l, ZED)),
      })),
    ];
  });
