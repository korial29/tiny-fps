// How the dropship's ramp turns on its hinge, for whatever draws it.
import type { Vec3 } from '../mesh';
import { RAMP_L, RAMP_Y } from '../../shared/tactics/dropship/data';

/** The ramp's angle about its hinge down from level: shut it stands up (-90°), down it rests its lip on the ground. */
const SHUT = -Math.PI / 2;
const DOWN = Math.asin(Math.min(1, RAMP_Y / RAMP_L));

/** The ramp's own y and z in the ship's space, `k` of the way down (0 shut, 1 on the ground). */
export const rampAxes = (k: number): [y: Vec3, z: Vec3] => {
  const a = SHUT + (DOWN - SHUT) * k;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    [0, c, s],
    [0, -s, c],
  ];
};
