// He goes up the ramp as the scene `leave` starts, turns in the bay for a last look out, and the ramp shuts on him
// (flight.data.ts CUES): the game's own runner of him, moved along these keys. Seconds; metres in the ship's space
// (its stern at +z), radians off its heading.
import type { CavesDef } from '../../../shared/caves/types';
import { onShip } from '../../../shared/caves/ship';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { through } from '../cast/track';
import type { Key } from '../cast/track';
import { CUES } from './flight.data';
import { CABIN, RAMP } from './data';

/** Right, back, his heading, how high he looks. */
const GOES: readonly Key[] = [
  [-0.35, 0.22, 7.7, 0.05, 0.02],
  [0.05, 0.1, 6.15, 0.02, 0],
  [0.42, 0.02, 4.85, -0.05, -0.04],
  [0.8, 0.1, 3.75, 0.25, -0.05],
  [1.08, 0.16, 3.4, 2.1, 0],
  [1.36, 0.13, 3.42, 3.02, 0.06],
];
const STEP = 1 / 60;

/** Him at `t`, as `me` is but for where he goes; none once the ramp has shut on him. */
export const boards = (
  stand: CavesDef['ship'],
  t: number,
  me: PlayerState,
): PlayerState | undefined => {
  if (t > CUES.shut + 0.05) {
    return undefined;
  }
  const at = (s: number) => {
    const [x, z] = through(GOES, s);
    // Up the ramp, then the bay's floor.
    const y =
      CABIN.y * Math.min(1, Math.max(0, 1 - (z - RAMP.z) / (RAMP.l * Math.cos(RAMP.slope))));
    return onShip(stand, [x, y, z]);
  };
  const [p, a, b] = [at(t), at(t - STEP), at(t + STEP)];
  const [, , yaw, pitch] = through(GOES, t);
  const { hp, armor, ammo, mag, cap } = me;
  return {
    ...me,
    ...STILL,
    ...{ hp, armor, ammo, mag, cap, x: p[0], y: p[1], z: p[2], yaw: stand.yaw + yaw, pitch },
    ...{ vx: (b[0] - a[0]) / (2 * STEP), vy: 0, vz: (b[2] - a[2]) / (2 * STEP), ground: true },
  };
};
