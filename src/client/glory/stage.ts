// Where a glory kill is played: the foe's feet and the way to him, taken again on each frame of its lock.
import type { PlayerState } from '../../shared/types';
import type { Stage } from './figure';

/** Closer than this (metres) the two have no way from one to the other: the last one stays. */
const CLOSE = 0.2;
/** A stage that moved less than this (metres, radians) is where it was. */
const STILL = 1e-4;

type Feet = Pick<PlayerState, 'x' | 'y' | 'z'>;

/**
 * The stage of the kill of `on` by `by` as both are drawn now, `was` the last frame's. The snapshots draw
 * the others late: a foe caught at a run still runs up to where the host stopped him over the lock's first
 * ticks, and one caught in the air falls. Kept from the first frame, the blows met the place he had left
 * (the user, 2026-12-28). The same object as `was` while nothing moved.
 */
export const stageOn = (by: Feet, on: Feet, was?: Stage): Stage => {
  const [dx, dz] = [on.x - by.x, on.z - by.z];
  const yaw = was && Math.hypot(dx, dz) < CLOSE ? was.yaw : Math.atan2(-dx, -dz);
  const o: Stage['o'] = [on.x, on.y, on.z];
  const same =
    was &&
    Math.abs(Math.sin((yaw - was.yaw) / 2)) < STILL &&
    o.every((c, i) => Math.abs(c - was.o[i]) < STILL);
  return same ? was : { o, yaw };
};
