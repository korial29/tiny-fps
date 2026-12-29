// The ship leaving with him, at any moment of the scene `leave` (flight.data.ts): where it is, how it is turned, its
// ramp and its rotors; and the camera that watches it go.
import type { CavesDef } from '../../../shared/caves/types';
import type { Vec3 } from '../../mesh';
import { through } from '../cast/track';
import type { View } from '../cast/types';
import type { Berth, Motion } from './index';
import { FOLLOWS, HAND, LEAN, RAMP_SHUTS, SPIN, WATCH, WAY } from './flight.data';

type Stand = CavesDef['ship'];

/** The rotors' turns by `t`: at the pace they had, then faster and faster to full power. */
const turnsAt = (t: number): number => {
  const more = SPIN.full - SPIN.idle;
  const u = Math.min(t, SPIN.up);
  return SPIN.idle * t + more * ((u * u) / (2 * SPIN.up) + (t - u));
};

export const flightAt = (stand: Stand, t: number): { berth: Berth; motion: Motion } => {
  const [x, y, z] = through(WAY, t);
  const [yaw, pitch, roll] = through(LEAN, t);
  return {
    berth: {
      at: [stand.at[0] + x, stand.at[1] + y, stand.at[2] + z],
      yaw: stand.yaw + yaw,
      pitch,
      roll,
    },
    motion: { ramp: through(RAMP_SHUTS, t)[0], turns: turnsAt(t) },
  };
};

export const watchAt = (stand: Stand, t: number): View => {
  const [x, y, z, over] = through(WATCH, t);
  const { at } = flightAt(stand, through(FOLLOWS, t)[0]).berth;
  const sway = (k: number) => Math.sin(1.9 * t + 1.7 * k) + 0.5 * Math.sin(4.3 * t + 2.9 * k);
  const eye: Vec3 = [x + HAND.at * sway(0), y + HAND.at * sway(1), z + HAND.at * sway(2)];
  const to = [at[0] - eye[0], at[1] + over - eye[1], at[2] - eye[2]];
  return {
    at: eye,
    yaw: Math.atan2(-to[0], -to[2]) + HAND.turn * sway(3),
    pitch: Math.atan2(to[1], Math.hypot(to[0], to[2])) + HAND.turn * sway(4),
    roll: 0.6 * HAND.turn * sway(5),
    fov: HAND.fov,
  };
};
