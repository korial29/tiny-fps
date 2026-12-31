// The leader's hands: the free one where the keys of gestures.ts have it, the other closed on the grab rail.
import { FIST, ik, shrug } from '../../body/reach';
import { seat, wield } from '../../body/wield';
import { frame, perp } from '../../gait/maths';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { HOLD } from './data';

const RAD = Math.PI / 180;

/** His own joints where his body is not the rig's (the Hunter's hunterPose()). */
export type Own = (s: ReturnType<typeof solve>, q: Pose) => Vec3[];

/** A share of the turn `q` from none. */
export const shareOf = (q: Quat, k: number): Quat => between([0, 0, 0, 1], q, k);
/** From `a` to `b`, `t` of the way, the short way round. */
export const between = (a: Quat, b: Quat, t: number): Quat => {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const r = a.map((v, i) => v * (1 - t) + s * b[i] * t) as Quat;
  const n = Math.hypot(...r);
  return r.map(v => v / n) as Quat;
};

/** The hand of the arm `j` where the keys `k` of gestures.ts have it, `w` of the way there from the place `out`. */
export const waved = (q: Pose, j: number, k: readonly number[], out?: Vec3, w = 1): void => {
  const n = j === J.ARM_L ? -1 : 1;
  let s = solve(q);
  // The chest's facing, level.
  const f = turn(s.rot[J.CHEST], [0, 0, -1]);
  const a = Math.atan2(-f[0], -f[2]);
  const [c, sn] = [Math.cos(a), Math.sin(a)];
  const way = (o: number, u: number, h: number): Vec3 => [
    n * o * c - h * sn,
    u,
    -n * o * sn - h * c,
  ];
  const there = add(s.pos[J.CHEST], way(k[0], k[1], k[2]));
  const to = out ? mix(out, there, w) : there;
  shrug(q, s, j, to);
  s = solve(q);
  const root = s.pos[j];
  const [l1, l2] = [j, j + 1].map(i => Math.hypot(...sub(s.pos[i + 1], s.pos[i])));
  // The elbow down and out, further out and back as the hand rises.
  const high = Math.max(k[1], 0);
  const pole = way(0.55 + 0.9 * high, -1, -0.55 - 0.3 * high);
  const [e, end] = ik(root, to, pole, l1, l2, undefined, 0.985);
  const fore = unit(sub(end, e));
  // The back of the hand: up with the palm down, out with it inward, down with it up.
  const p = k[4] * RAD;
  const back = add(
    mix([0, 0, 0], way(0, 0.96, -0.45 * fore[1]), Math.cos(p)),
    mix([0, 0, 0], way(1, 0, 0.25), Math.sin(p)),
  );
  const flat = unit(perp(back, fore));
  const b = k[3] * RAD;
  const fingers = add(mix([0, 0, 0], fore, Math.cos(b)), mix([0, 0, 0], flat, Math.sin(b)));
  const x = unit(perp(back, fingers));
  const hand = frame(mix([0, 0, 0], x, n), fingers);
  seat(q, s.rot[j - 1], j, root, e, end, pole, hand);
};

/** The hand of the arm `j` closed on the rail at `at`, his own hand where he has his own joints. */
export const held = (q: Pose, j: number, at: Vec3, turned: number, own?: Own): void => {
  const n = j === J.ARM_L ? -1 : 1;
  const s0 = solve(q);
  const f = turn(s0.rot[J.CHEST], [0, 0, -1]);
  const a = Math.atan2(-f[0], -f[2]);
  // The elbow out and behind him; the thumb toward the bow, the palm against the rail from inboard.
  const [out, up, behind] = HOLD.pole;
  const pole: Vec3 = [
    n * Math.cos(a) * out + behind * Math.sin(a),
    up,
    behind * Math.cos(a) - n * Math.sin(a) * out,
  ];
  const g: Vec3 = [0, 0, -1];
  const lies = HOLD.lies[0] + (HOLD.lies[1] - HOLD.lies[0]) * turned;
  let to = at;
  const was = q.rot.slice(j - 1, j + 3);
  for (let i = 0; i < (own ? 5 : 1); i++) {
    was.forEach((r, k) => (q.rot[j - 1 + k] = r));
    wield(
      q,
      solve(q),
      j,
      to,
      g,
      pole,
      undefined,
      undefined,
      [Math.sin(lies), Math.cos(lies)],
      false,
      true,
    );
    if (own) {
      const s = solve(q);
      const hand = own(s, q)[j + 2];
      // Where the grip of his own hand is, and what it misses the rail by.
      const palm = add(hand, turn(s.rot[j + 2], [n * -FIST[1], -FIST[0] * 1.1, 0]));
      to = add(to, sub(at, palm));
    }
  }
};
