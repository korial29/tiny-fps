// The gun of a glory kill's foe out of his hand (glory/): in his killer's view alone, it falls from
// where the hand had it, tumbles, and lies on its side.
import { clamp } from '../../shared/maths/clamp';
import { axes } from '../gun/reload';
import { sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Quat, solve } from '../rig';

type Skeleton = ReturnType<typeof solve>;
import { ease } from '../shape/ease';
import { FALLS } from './data/loose';

/** One gun falling: the hand's frame it left, and how long ago. */
export interface Loose {
  t: number;
  pos: Vec3;
  rot: Quat;
  /** The turn that lays it on its side, about `about`, radians. */
  about: Vec3;
  by: number;
}

export const letFall = (s: Skeleton): Loose => {
  const [pos, rot] = [s.pos[J.HAND_R], s.rot[J.HAND_R]];
  // Its side, brought up: about the level line across it.
  const [x, y, z] = axes(rot)[0];
  const h = Math.hypot(x, z) || 1;
  return { t: 0, pos, rot, about: [-z / h, 0, x / h], by: Math.acos(clamp(y, -1, 1)) };
};

/** The skeleton with the hand's frame where the gun is, over a floor at `floor`. */
export const fallen = (s: Skeleton, l: Loose, floor: number): Skeleton => {
  // Its middle falls, and the frame turns about it.
  const heart = turn(l.rot, FALLS.heart as unknown as Vec3);
  const high = Math.max(l.pos[1] + heart[1] - floor - FALLS.lies, 0);
  const lands = Math.sqrt((2 * high) / FALLS.g);
  const t = Math.min(l.t, lands);
  // A small hop once down.
  const hop = clamp((l.t - lands) / FALLS.hop[0], 0, 1);
  const k = ease(clamp(l.t / (lands + FALLS.hop[0]), 0, 1));
  const rot = mul(axis([0, 1, 0], FALLS.spin * k), mul(axis(l.about, l.by * k), l.rot));
  const at: Vec3 = [
    l.pos[0] + heart[0],
    l.pos[1] + heart[1] - (FALLS.g * t * t) / 2 + 4 * FALLS.hop[1] * hop * (1 - hop),
    l.pos[2] + heart[2],
  ];
  const [pos, turns] = [s.pos.slice(), s.rot.slice()];
  pos[J.HAND_R] = sub(at, turn(rot, FALLS.heart as unknown as Vec3));
  turns[J.HAND_R] = rot;
  return { ...s, pos, rot: turns };
};
