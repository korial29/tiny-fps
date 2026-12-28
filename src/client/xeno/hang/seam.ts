// From one way of moving to the next without a snap: what the last pose drawn was off the new one's first is kept,
// joint by joint, and let die away over the new one's motion. No DOM.
import { inv } from '../../body/constants';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, RESTS, axis, mul, slerp, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { LIMBS, SEAM } from './data';

const ID: Quat = [0, 0, 0, 1];
const TRUNK = new Set<number>([J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD]);
/** 1 to 0 over the first unit, gone after. */
const fade = (u: number) => (u < 1 ? 1 - u * u * u * (u * (6 * u - 15) + 10) : 0);

export interface Seam {
  /** The way of moving changes: the next pose goes on from the last one. */
  cut(): void;
  update(dt: number): void;
  /** `pose` with what is left of the last way's laid over it, and kept as the last drawn. */
  join(pose: Pose): Pose;
}

export const createSeam = (): Seam => {
  /** The last pose: the pelvis in the world, the other joints in their parent's frame. */
  let last: { at: Vec3; rot: Quat[] } | undefined;
  let off: { at: Vec3; rot: Quat[] } | undefined;
  let [cutting, t] = [false, 0];
  return {
    cut() {
      cutting = !!last;
    },
    update(dt) {
      t += dt;
      off = t < SEAM ? off : undefined;
    },
    join(pose) {
      const root = axis([0, 1, 0], pose.yaw);
      const rest = (pose.rest ?? RESTS[0])[0];
      const hip = turn(root, pose.hips.map((v, i) => v + rest[i]) as Vec3).map(
        (v, i) => v + pose.at[i],
      ) as Vec3;
      const rot = pose.rot.map((q, j) => (j ? q : mul(root, q)));
      if (cutting && last) {
        off = { at: sub(last.at, hip), rot: rot.map((q, j) => mul(last!.rot[j], inv(q))) };
        [cutting, t] = [false, 0];
      }
      if (off) {
        const w = fade(t / SEAM);
        for (let i = 0; i < 3; i++) {
          hip[i] += off.at[i] * w;
        }
        const l = fade(t / LIMBS);
        off.rot.forEach((d, j) => (rot[j] = mul(slerp(ID, d, TRUNK.has(j) ? w : l), rot[j])));
      }
      last = { at: hip, rot };
      if (!off) {
        return pose;
      }
      const hips = sub(turn(inv(root), sub(hip, pose.at)), rest);
      return { ...pose, hips, rot: rot.map((q, j) => (j ? q : mul(inv(root), q))) };
    },
  };
};
