// The Dreadnought's joints solved: the turns of a pose, in the world.
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { JOINT as J, JOINTS, POINTS, VENTING } from './data/joints';
import type { Point } from './data/joints';

/** A pose: each joint's own turn (absent: as it stands) and how far the pelvis is off its place. */
export interface DreadPose {
  rot: readonly (Quat | undefined)[];
  lift?: Vec3;
  /** The front plates that are off it (0 the right breast, 1 the left, 2 the prow), each round its middle, in the world. */
  shed?: readonly { plate: number; at: Vec3; rot: Quat }[];
}
export interface Posed {
  pos: Vec3[];
  rot: Quat[];
}

const BONES = JOINTS.map(({ at, parent }) => (parent < 0 ? at : sub(at, JOINTS[parent].at)));
const UP: Vec3 = [0, 1, 0];
const NONE: Quat = [0, 0, 0, 1];

/** The turn of the hinge `j` by `degrees`. */
export const hinged = (j: number, degrees: number): Quat =>
  axis(JOINTS[j].hinge ?? [1, 0, 0], (degrees * Math.PI) / 180);

/** As it stands; its vents up when `open`. */
export const standing = (open = false): DreadPose => {
  const rot: Quat[] = [];
  if (open) {
    rot[J.VENT_R] = hinged(J.VENT_R, VENTING);
    rot[J.VENT_L] = hinged(J.VENT_L, VENTING);
  }
  return { rot };
};

/** Its joints in the world, its feet at `at`, facing `yaw`. */
export const solveDread = (p: DreadPose, at: Vec3, yaw: number): Posed => {
  const root = axis(UP, yaw);
  const [pos, rot]: [Vec3[], Quat[]] = [[], []];
  JOINTS.forEach(({ parent }, j) => {
    const by = parent < 0 ? root : rot[parent];
    const from = parent < 0 ? add(at, turn(root, p.lift ?? [0, 0, 0])) : pos[parent];
    pos[j] = add(from, turn(by, BONES[j]));
    rot[j] = mul(by, p.rot[j] ?? NONE);
  });
  return { pos, rot };
};

/** Where `p`, a place on it as it stands, is once the joint `on` is posed. */
export const carried = (s: Posed, on: number, p: Vec3): Vec3 =>
  add(s.pos[on], turn(s.rot[on], sub(p, JOINTS[on].at)));

/** A named point of it (data/joints.ts POINTS) in the world. */
export const pointOf = (s: Posed, name: Point): Vec3 =>
  carried(s, POINTS[name].on, POINTS[name].at);
