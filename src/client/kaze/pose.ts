// Kazehime's joints solved: the turns of a pose, in the world.
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { CHAINS, JOINT as J, JOINTS, POINTS } from './data/joints';
import type { Point } from './data/joints';

/** A pose: each joint's own turn (absent: at rest), how far she is off her place, her fans' opening. */
export interface KazePose {
  rot: readonly (Quat | undefined)[];
  lift?: Vec3;
  /** The right fan's opening and the left's, 0 shut to 1; both open when absent. */
  fan?: readonly [right: number, left: number];
  /** How far her circle and the wind in it float off their place, in her chest's frame. */
  ring?: Vec3;
}
export interface Posed {
  pos: Vec3[];
  rot: Quat[];
}

const BONES = JOINTS.map(({ at, parent }) => (parent < 0 ? at : sub(at, JOINTS[parent].at)));
const UP: Vec3 = [0, 1, 0];
const NONE: Quat = [0, 0, 0, 1];
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];

export const deg = (way: Vec3, degrees: number): Quat => axis(way, (degrees * Math.PI) / 180);
/** The turn of the hinge `j` by `degrees`: positive opens a finger. */
export const hinged = (j: number, degrees: number): Quat => deg(JOINTS[j].hinge ?? X, degrees);

/** As she hangs at rest. */
export const standing = (): KazePose => ({ rot: [] });

/** Fallen: down on the floor on her folded legs, bowed over her hands, her robes and her hair spread round her. */
export const fallen = (): KazePose => {
  const rot: Quat[] = [];
  const both = (r: number, l: number, x: number, y: number, z: number) => {
    rot[r] = mul(deg(Z, z), mul(deg(UP, y), deg(X, x)));
    rot[l] = mul(deg(Z, -z), mul(deg(UP, -y), deg(X, x)));
  };
  rot[J.PELVIS] = mul(deg(X, -16), deg(Z, 5));
  rot[J.CHEST] = mul(deg(X, -24), deg(UP, 8));
  rot[J.NECK] = deg(X, -16);
  rot[J.HEAD] = mul(deg(X, -20), deg(Z, -7));
  // The legs folded back under her: what is left of the robe lies on the floor behind and round her.
  CHAINS.under.j.forEach((j, i) => (rot[j] = deg(X, [-62, -14, 6][i])));
  CHAINS.panels.forEach(({ j }, n) => {
    const s = n < 3 ? 1 : -1;
    // Ahead, to the side, behind: each spread flat, a little under the level so that its end lies on the floor.
    const [x, z, more, side] = [
      [89, 34, 14, 6],
      [10, n < 3 ? 63 : 76, 0, n < 3 ? 8 : 12],
      [-44, 24, -10, 6],
    ][n % 3];
    rot[j[0]] = mul(deg(Z, z * s), deg(X, x));
    rot[j[1]] = mul(deg(Z, side * s), deg(X, more));
    rot[j[2]] = deg(X, [16, 0, 12][n % 3]);
  });
  both(J.SHOULDER_R, J.SHOULDER_L, 40, 0, 20);
  both(J.ELBOW_R, J.ELBOW_L, -30, 0, 0);
  CHAINS.sleeves.forEach(({ j }, n) =>
    j.forEach((k, i) => (rot[k] = deg(Z, [34, 8, -8][i] * (n ? -1 : 1)))),
  );
  CHAINS.hair.forEach(({ j }, n) =>
    j.forEach(
      (k, i) => (rot[k] = mul(deg(Z, [0, 12, -12][n] * +(i < 2)), deg(X, [40, 6, -14, -22][i]))),
    ),
  );
  CHAINS.locks.forEach(({ j }) => j.forEach((k, i) => (rot[k] = deg(X, [40, 14, 10][i]))));
  CHAINS.ribbons.forEach(({ j }, n) =>
    j.forEach((k, i) => (rot[k] = deg(Z, [-30, -14, 6, 10][i] * (n ? -1 : 1)))),
  );
  rot[J.CIRCLE] = deg(Z, 12);
  return { rot, lift: [0, -1.25, 0.1], fan: [0.75, 0.2] };
};

/** Her joints in the world, her feet's place at `at`, facing `yaw`. */
export const solveKaze = (p: KazePose, at: Vec3, yaw: number): Posed => {
  const root = axis(UP, yaw);
  const [pos, rot]: [Vec3[], Quat[]] = [[], []];
  JOINTS.forEach(({ parent }, j) => {
    const by = parent < 0 ? root : rot[parent];
    const from = parent < 0 ? add(at, turn(root, p.lift ?? [0, 0, 0])) : pos[parent];
    const loose = p.ring && (j === J.CIRCLE || j === J.GUSTS);
    pos[j] = add(from, turn(by, loose ? add(BONES[j], p.ring!) : BONES[j]));
    rot[j] = mul(by, p.rot[j] ?? NONE);
  });
  return { pos, rot };
};

/** Where `p`, a place on her at rest, is once the joint `on` is posed. */
export const carried = (s: Posed, on: number, p: Vec3): Vec3 =>
  add(s.pos[on], turn(s.rot[on], sub(p, JOINTS[on].at)));

/** A named point of her (data/joints.ts POINTS) in the world. */
export const pointOf = (s: Posed, name: Point): Vec3 =>
  carried(s, POINTS[name].on, POINTS[name].at);
