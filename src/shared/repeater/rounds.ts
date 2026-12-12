// What the Hunter's wrist laser fires, made the same by the host and the shooter's client. No DOM,
// no Node API.
import { REPEATER_HOLD, REPEATER_RELOAD } from './constants';
import { RIFLE_DRIFT } from '../constants/guns';
import { eyeHeight } from '../physics';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';

/** The round `p` has just fired: the laser rifle's ball, down his look. */
export const round = (p: PlayerState, team = 0): Flying => launch(asRifle(p), team);

/** `p` as a marine who fired the same shot from his laser rifle. */
export const asRifle = (p: PlayerState): PlayerState => ({
  ...p,
  rifled: true,
  power: 1,
  stray: RIFLE_DRIFT,
});

/** The look of `p` from his eye to `point`: where his shots go once he is locked on. */
export const lookAt = (
  p: PlayerState,
  point: readonly number[],
): Pick<PlayerState, 'yaw' | 'pitch'> => {
  const [x, y, z] = [point[0] - p.x, point[1] - p.y - eyeHeight(p), point[2] - p.z];
  return { yaw: Math.atan2(-x, -z), pitch: Math.asin(y / (Math.hypot(x, y, z) || 1)) };
};

/** Whether the last shot of `p`, the wrist laser in hand, was its rocket: no round leaves for REPEATER_HOLD ticks after it. */
export const rocketed = (p: PlayerState): boolean =>
  !!p.flaked && (p.loading ?? 0) > REPEATER_RELOAD - REPEATER_HOLD;
