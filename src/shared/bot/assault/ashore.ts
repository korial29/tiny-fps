// A bot's way off a grounded barge: straight out over the ramp, and past whoever stands in its way.
// The barge waits for its last rider (assault/lanes.ts), so an idle player must not keep a bot in.
import { onHull } from '../../assault/barge';
import type { BargeLane } from '../../assault/types';
import type { PlayerState } from '../../types';
import { toward } from '../geometry';
import { ASHORE_LOOK, ASHORE_SLOW, ASHORE_WAYS, ASHORE_WIDE } from './data';

/** The yaw `p` runs at to get off the barge aground on `lane`, `others` the bodies up around it. */
export const ashoreYaw = (
  lane: BargeLane,
  p: Pick<PlayerState, 'x' | 'z'>,
  others: readonly Pick<PlayerState, 'x' | 'z' | 'vx' | 'vz'>[],
): number => {
  const { from, to } = lane;
  const [across, back] = onHull(lane, p.x, p.z);
  const inWay = others
    .filter(o => Math.hypot(o.vx, o.vz) < ASHORE_SLOW)
    .map(o => onHull(lane, o.x, o.z))
    .filter(([, b]) => b < back && b > back - ASHORE_LOOK)
    .map(([a]) => a);
  const room = (c: number) =>
    Math.min(ASHORE_WIDE, ...inWay.map(a => Math.abs(a - c))) - Math.abs(c - across) / 10;
  const way = ASHORE_WAYS.reduce((best, c) => (room(c) > room(best) ? c : best), across);
  if (way === across) {
    return toward(from[0], from[2], to[0], to[2]);
  }
  // A step aside is taken over a metre ahead: a slant, not a stop.
  const run = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const [hx, hz] = [(to[0] - from[0]) / run, (to[2] - from[2]) / run];
  const side = way - across;
  return toward(p.x, p.z, p.x + hx - hz * side, p.z + hz + hx * side);
};
