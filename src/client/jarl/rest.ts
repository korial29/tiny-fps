// The Jarl's joints: at rest, as he is sculpted (the arms out), and posed from the runner's.
import { JOINT as J, JOINTS, PARENT, axis, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { CLAVICLE, FORE, HIP, LEG, OUT, SHOULDER, TRUNK, UPPER } from './data/rest';

const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

/** His joints' places at rest, the arms hanging: every rotation the identity. */
export const JARL_REST: Vec3[] = (() => {
  const man = solve(rest()).pos;
  const at: Vec3[] = [...TRUNK];
  const elbow = add(SHOULDER, UPPER);
  const arm = [CLAVICLE, SHOULDER, elbow, add(elbow, FORE)];
  arm.forEach((p, i) => {
    at[J.CLAVICLE_R + i] = p;
    at[J.CLAVICLE_L + i] = flip(p);
  });
  for (let i = 0; i < 4; i++) {
    const [, y, z] = man[J.THIGH_R + i];
    at[J.THIGH_R + i] = [HIP, y * LEG, z * LEG];
    at[J.THIGH_L + i] = [-HIP, y * LEG, z * LEG];
  }
  return at;
})();

/** Each joint's offset from its parent, for a pose solved on his own bones (Pose.rest). */
export const JARL_BONES: Vec3[] = JARL_REST.map((p, j) =>
  j ? sub(p, JARL_REST[PARENT[j]]) : [...p],
);

/** As he is sculpted: his joints' places and turns with the arms OUT. */
export const BIND: { pos: Vec3[]; rot: Quat[] } = (() => {
  const pose = { ...rest(), rest: JARL_BONES };
  pose.rot[J.ARM_R] = axis([0, 0, 1], OUT);
  pose.rot[J.ARM_L] = axis([0, 0, 1], -OUT);
  return solve(pose);
})();

const MAN = solve(rest()).pos[J.PELVIS];

/**
 * Where his joints stand on the posed runner `pos`, `rot` (solve()), whose feet are at `at` and who
 * faces `yaw`: his own bones turned as the runner's, from a pelvis that moves as the runner's, LEG as far.
 */
export const jarlPose = (
  pos: Vec3[],
  rot: Quat[],
  at: Vec3,
  yaw: number,
  out: Vec3[] = [],
): Vec3[] => {
  const off = turn(
    axis([0, 1, 0], yaw),
    sub(JARL_REST[J.PELVIS], MAN.map(v => v * LEG) as Vec3),
  );
  out[J.PELVIS] = pos[J.PELVIS].map((v, k) => at[k] + LEG * (v - at[k]) + off[k]) as Vec3;
  for (let j = 1; j < JOINTS; j++) {
    out[j] = add(out[PARENT[j]], turn(rot[PARENT[j]], JARL_BONES[j]));
  }
  return out;
};

/** A point of the hanging right arm, from the shoulder, where it is as he is sculpted. */
export const onArm = (p: Vec3): Vec3 => add(BIND.pos[J.ARM_R], turn(BIND.rot[J.ARM_R], p));

/** `q` the other way round. */
export const inverse = ([x, y, z, w]: Quat): Quat => [-x, -y, -z, w];

/** The joint across from `j`. */
export const across = (j: number) =>
  j >= J.THIGH_L
    ? j >= J.THIGH_R
      ? j - 4
      : j + 4
    : j >= J.CLAVICLE_L
      ? j >= J.CLAVICLE_R
        ? j - 4
        : j + 4
      : j;
