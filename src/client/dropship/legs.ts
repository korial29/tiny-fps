// How a ship's four landing legs unfold, for whatever draws them: three pieces a leg (thigh, shin, foot), each built
// about its own joint as it stands on the right, turning about the ship's length; the foot stays level. The left's are
// the right's turned about, so a piece is alike before and behind.
import type { Vec3 } from '../mesh';
import { clamp } from '../../shared/maths/clamp';
import { GIVES, TUCK } from './data';
import type { Axes } from './parts';

/** A leg's joints on the right, stood: (x, y); the hips' z, before (-) and behind (+). */
export interface Joints {
  readonly hip: readonly [number, number];
  readonly knee: readonly [number, number];
  readonly ankle: readonly [number, number];
  readonly z: number;
}
/** What a ship has for legs: its joints and its thigh, shin and foot, each about its hip, its knee and its ankle. */
export interface Legs<T = number[]> {
  joints: Joints;
  pieces: readonly [thigh: T, shin: T, foot: T];
}
/** Where a piece is in the ship's space: which one, its joint, its axes (right, up, back). */
export interface LegPlace {
  piece: 0 | 1 | 2;
  at: Vec3;
  axes: Axes;
}

const way = (p: readonly number[], q: readonly number[]) => Math.atan2(q[1] - p[1], q[0] - p[0]);

/** The twelve pieces of the legs `k` of the way out: 0 tucked, 1 stood, a little over 1 as they give (settled()). */
export const legPlaces = ({ hip, knee, ankle, z }: Joints, k: number): LegPlace[] => {
  const by = 1 - k;
  const thigh = by * (TUCK.thigh - way(hip, knee));
  const shin = by * (TUCK.shin - way(knee, ankle));
  const turned = (p: readonly number[], q: readonly number[], a: number, from: number[]) => {
    const [x, y] = [q[0] - p[0], q[1] - p[1]];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [from[0] + x * c - y * s, from[1] + x * s + y * c];
  };
  const k2 = turned(hip, knee, thigh, [...hip]);
  const a2 = turned(knee, ankle, shin, k2);
  const joints = [
    [hip, thigh],
    [k2, shin],
    [a2, 0],
  ] as const;
  return [1, -1].flatMap(side =>
    [-z, z].flatMap(at =>
      joints.map(([[x, y], a], i): LegPlace => {
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return {
          piece: i as 0 | 1 | 2,
          at: [side * x, y, at],
          axes: [
            [side * c, s, 0],
            [-side * s, c, 0],
            [0, 0, side],
          ],
        };
      }),
    ),
  );
};

/** How far out the legs are at `t`: from tucked at `from` to stood at `to`, or back when `to` is the first. */
export const unfold = (t: number, from: number, to: number): number => {
  const u = clamp((t - from) / (to - from), 0, 1);
  return u * u * (3 - 2 * u);
};
/** Legs that stand under a hull sunk by `by` metres: they give, their feet where they were. */
export const settled = (by: number): number => 1 + GIVES * Math.max(0, by);
