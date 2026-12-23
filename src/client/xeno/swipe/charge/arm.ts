// The striking arm of a claw swipe kept from being wrung: its bones rolled about themselves, the
// elbow and the hand left where the stroke puts them.
import { cross, dot, unit } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { RESTS, axis, mul, turn } from '../../../rig';
import type { Pose, Quat } from '../../../rig';
import { WRUNG } from './data';

/** `v` slowed from `from` on so that it never passes `most`. */
export const capped = (v: number, [from, most]: readonly number[]): number =>
  v <= from ? v : from + (most - from) * (1 - Math.exp((from - v) / (most - from)));

/**
 * Rolls the upper arm `arm` of `rot` and its forearm about their own bones, so that the elbow bends no
 * further off the upper arm's frame than WRUNG: neither joint moves.
 */
export const unwrung = (pose: Pose, rot: Quat[], arm: number): void => {
  const rest = pose.rest ?? RESTS[0];
  const [upper, fore]: Vec3[] = [unit(rest[arm + 1]), unit(rest[arm + 2])];
  // In the upper arm's frame: the hinge the elbow bends about, against the frame's own (its x).
  const h = cross(upper, turn(rot[arm + 1], fore));
  const off = Math.atan2(dot(cross([1, 0, 0], h), upper), h[0] - upper[0] * dot(h, upper));
  const over = Math.abs(off) - capped(Math.abs(off), WRUNG);
  if (over > 0) {
    const roll = Math.sign(off) * over;
    rot[arm] = mul(rot[arm], axis(upper, roll));
    rot[arm + 1] = mul(mul(axis(upper, -roll), rot[arm + 1]), axis(fore, roll));
  }
};
