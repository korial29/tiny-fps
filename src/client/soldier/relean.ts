import { JOINT as J, mul, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Hold } from '../ninja/pose';

/** The inverse of the unit quaternion `q`. */
const conj = ([x, y, z, w]: Quat): Quat => [-x, -y, -z, w];

const TRUNK = [J.PELVIS, J.SPINE, J.CHEST];

/**
 * A hold laid on `upright` (a bump's stagger taken off the trunk, gait/stagger.ts unleaned()) with
 * the trunk's lean of `leaned` put back: the arms keep their turns on the chest, and the held
 * object (the ninja's yumi, `hold` in the world) goes over with it. Without that the yumi stayed
 * put in the world as the trunk leant 30 degrees, and the bow hand turned 30 degrees on its forearm.
 */
export const relean = (
  held: Pose,
  upright: Pose,
  leaned: Pose,
  hold: Hold,
): { pose: Pose; hold: Hold } => {
  const rot = held.rot.slice();
  TRUNK.forEach(j => {
    rot[j] = mul(held.rot[j], mul(conj(upright.rot[j]), leaned.rot[j]));
  });
  const pose = { ...held, rot };
  const [a, b] = [solve(held), solve(pose)];
  const q = mul(b.rot[J.CHEST], conj(a.rot[J.CHEST]));
  const at = (p: Vec3): Vec3 => add(b.pos[J.CHEST], turn(q, sub(p, a.pos[J.CHEST])));
  const moved = (h: Hold): Hold => ({
    ...h,
    at: at(h.at),
    axes: h.axes.map(v => turn(q, v)) as [Vec3, Vec3, Vec3],
    arrow: h.arrow ? moved(h.arrow) : h.arrow,
  });
  return { pose, hold: moved(hold) };
};
