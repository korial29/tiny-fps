// The rig's pose of the brood under a ceiling (hang.ts): the trunk laid in the rock's frame, the hips and the chest
// each turned their own way, the head on its prey, the limbs reached to their paws by two-bone IK. No DOM.
import { dist, inv } from '../../body/constants';
import { kit } from '../../classes/kit';
import { cross, dot, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { frame } from '../../gait/maths';
import { JOINT as J, JOINTS, PARENT, RESTS, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { GAZE, GRIP, HALF, POLE } from './data';
import type { Paw } from './limbs';
import { along } from './vec';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const ID: Quat = [0, 0, 0, 1];
/** The spine ahead, the belly to the surface. */
const PRONE = axis(X, -Math.PI / 2);

/** How a part of the trunk is turned in the rock's frame: to its left, dropped to a side or over, its head end out of the rock. */
export interface Turned {
  yaw: number;
  roll: number;
  pitch: number;
}
export interface Held {
  S: Quat;
  O: Vec3;
  depth: number;
  surge: number;
  /** Its weight to its right. */
  shift: number;
  hips: Turned;
  chest: Turned;
  mid: Turned;
  /** What the back does of its own (bends, turns), then each paw, then the neck. */
  loose: number[];
  /** Yaw and pitch the head looks along, and the neck behind it; the head's tilt. */
  gaze: [number, number];
  neck: [number, number];
  tilt: number;
  /** What the neck gives to the paws' beats: back, to a side. */
  nod: [number, number];
  /** Its breath, -1 to 1. */
  swell: number;
  paws: Paw[];
}

const trunk = (S: Quat, a: Turned): Quat =>
  mul(S, mul(axis(Y, a.yaw), mul(axis(Z, a.roll), mul(axis(X, a.pitch), PRONE))));

/** The turn from the chest's front to a look, no farther round than the neck goes. */
const look = (chest: Quat, [yaw, pitch]: [number, number]): Quat => {
  const cp = Math.cos(pitch);
  const d = turn(inv(chest), [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp]);
  const a = Math.acos(Math.max(-1, Math.min(1, -d[2])));
  const q = kit.poses.arc([0, 0, -1], d);
  return a > GAZE.most ? slerp(ID, q, GAZE.most / a) : q;
};

export const posed = (pose: Pose, h: Held): Pose => {
  const { S, O, paws } = h;
  const rot = new Array<Quat>(JOINTS).fill(ID);
  const q: Pose = { ...pose, hips: [0, 0, 0], rot };
  const REST = pose.rest ?? RESTS[0];
  const [N, F] = [turn(S, Y), turn(S, [0, 0, -1])];
  const root = axis(Y, pose.yaw);
  const [P, C] = [trunk(S, h.hips), trunk(S, h.chest)];
  rot[J.PELVIS] = mul(inv(root), P);
  const [a, b, c] = h.loose;
  // The turn goes up the back as a wave: its middle after the one end, before the other.
  rot[J.SPINE] = mul(
    slerp(ID, mul(inv(P), trunk(S, h.mid)), 0.9),
    mul(axis(X, a), mul(axis(Y, c), axis(Z, b))),
  );
  rot[J.CHEST] = mul(inv(rot[J.SPINE]), mul(inv(P), C));
  paws.forEach((p, i) => {
    if (i > 1) {
      // The shoulder goes with the reach, up over the ear and forward, and a little on the breath.
      const s = i % 2 ? 1 : -1;
      const d = along(p.now, O, -1);
      const far = d[0] * F[0] + d[1] * F[1] + d[2] * F[2];
      const out = Math.max(-0.2, Math.min(0.35, 0.45 * (far - 0.4)));
      const up = Math.max(0, Math.min(0.5, 0.26 + 0.5 * (far - 0.35))) * (1 - 0.6 * p.free);
      rot[s < 0 ? J.CLAVICLE_L : J.CLAVICLE_R] = mul(
        axis(Y, s * (0.12 + out + 0.02 * h.swell) + 2.4 * h.loose[3 + i]),
        axis(Z, s * (up + 0.03 * h.swell) + 0.6 * h.loose[7 - i]),
      );
    }
  });
  const hip = along(along(O, N, h.depth, F, h.surge - HALF, turn(S, X), h.shift), pose.at, -1);
  q.hips = along(turn(inv(root), hip), REST[0], -1);
  const s0 = solve(q);

  /** The surface a paw is on: the rock's, then its girdle's own frame once it has let go. */
  const own = paws.map((p, i) => {
    if (!p.free) {
      return S;
    }
    const T = i > 1 ? C : P;
    const from = s0.pos[[J.THIGH_L, J.THIGH_R, J.ARM_L, J.ARM_R][i]];
    if (!p.off) {
      const [x, y, z] = turn(inv(T), along(p.now, from, -1));
      p.off = [x, 0, y, 0, z, 0];
    }
    p.now = along(from, turn(T, [p.off[0], p.off[2], p.off[4]]), 1);
    return slerp(S, mul(T, inv(PRONE)), p.free);
  });
  paws.forEach((p, i) => {
    const s = i % 2 ? 1 : -1;
    const [r, n, f] = [turn(own[i], X), turn(own[i], Y), turn(own[i], [0, 0, -1])];
    if (i > 1) {
      // The elbows out and hanging under the hands.
      const pole = unit(
        along(along([0, 0, 0], r, POLE.arm[0] * s), n, POLE.arm[1], f, POLE.arm[2]),
      );
      const j = s < 0 ? J.ARM_L : J.ARM_R;
      // The fingers ahead on the rock, trailing off it in a reach; no farther off the forearm than a wrist goes.
      const b =
        0.8 * p.k * (1 - p.free) +
        (s > 0 ? 0.9 : -0.3) * p.free -
        GRIP.claws * (1 - p.k) * (1 - p.free);
      const ahead = unit(
        along(
          along([0, 0, 0], f, Math.cos(b)),
          n,
          -Math.sin(b),
          r,
          0.28 * s + 3.5 * h.loose[3 + i],
        ),
      );
      let d = ahead;
      let l = limb(s0, j, wristAt(p, d, n), pole, 1);
      // The two wrists never give alike.
      const most = GRIP.wrist * (s > 0 ? 0.72 : 0.94) + 2 * h.loose[3 + i];
      for (let k = 0; k < 2; k++) {
        d = toward(unit(along(ahead, kit.poses.across(l.low, n), 1.1)), l.low, most);
        l = limb(s0, j, wristAt(p, d, n), pole, 1);
      }
      // The back of the hand off the rock, turned a little with the forearm.
      const x = aside(
        unit(kit.poses.across(along(n, l.low, -GRIP.roll - (s > 0 ? 2.6 : 1.1) * p.free), d)),
        d,
        l.low,
      );
      const hand = frame(x.map(v => v * s) as Vec3, d);
      // It is the forearm that turns the hand over, not the wrist.
      const over = kit.poses.twist(mul(inv(l.rot[1]), hand), Y);
      l.rot[1] = mul(l.rot[1], axis(Y, Math.max(-1.1, Math.min(1.1, over))));
      lay(q, s0, j, l);
      rot[j + 2] = mul(inv(l.rot[1]), hand);
    } else {
      // The knee goes with the hips, whatever way they are turned.
      const [pr, pn, pf] = POLE.leg;
      let bent = s * (pr + POLE.swings[i] * p.k * (1 - p.free)) + 3 * h.loose[4 + i];
      const j = s < 0 ? J.THIGH_L : J.THIGH_R;
      // The claws of the foot in the rock, its heel hanging under them, as far as an ankle goes.
      const tip = GRIP.heel * (1 - p.free) - GRIP.peel * p.k * (1 - p.free) + 0.7 * p.free;
      const sole = unit(
        along(
          along([0, 0, 0], f, Math.cos(tip)),
          n,
          -Math.sin(tip),
          r,
          0.3 * s + 2 * h.loose[3 + i],
        ),
      );
      let d = sole;
      let foot = frame(r, sole);
      let l: Limb;
      for (let k = 0; ; k++) {
        const pole = turn(P, unit([bent + (0.45 * s - bent) * p.free, pf, pn - 0.6 * p.free]));
        l = limb(s0, j, along(along(p.now, n, 0.02), turn(foot, kit.poses.FOOT_TIP), -1), pole, -1);
        d = ankled(sole, l, p.free, h.loose[3 + i]);
        const x = unit(kit.poses.across(l.hinge, d));
        foot = frame(x, cross(d, x));
        if (k > 3) {
          break;
        }
        // A thigh goes no farther out, nor turns on itself, than a hip lets it.
        const [t, low] = [turn(l.rot[0], [0, -1, 0]), l.low].map(v => turn(inv(P), v));
        const ref = turn(kit.poses.arc([0, -1, 0], t), Z);
        const spin =
          s *
          Math.atan2(
            dot(cross(kit.poses.across(ref, t), kit.poses.across(low, t)), t),
            dot(kit.poses.across(ref, t), kit.poses.across(low, t)),
          );
        const out = t[0] * s;
        const off =
          Math.max(-0.2, Math.min(0.68, out)) -
          out +
          0.7 * (Math.max(-0.6, Math.min(0.66, spin)) - spin);
        bent = s * Math.max(-0.4, Math.min(0.8, s * bent + 0.8 * off));
      }
      lay(q, s0, j, l);
      rot[j + 2] = mul(inv(l.rot[1]), foot);
      // The toes back flat along the rock.
      const flat = Math.asin(Math.max(-1, Math.min(1, -dot(d, n))));
      rot[j + 3] = axis(
        X,
        0.75 * flat * (1 - 0.7 * p.k) * (1 - p.free) - 0.25 * p.free + 5 * h.loose[3 + i],
      );
    }
  });

  const [far, near] = [look(C, h.gaze), look(C, h.neck)];
  // The neck gives to the paws' beats, the head held still on its prey over it.
  rot[J.NECK] = mul(
    slerp(ID, near, 0.45),
    mul(axis(X, h.nod[0] + 1.4 * h.loose[7]), axis(Z, h.nod[1])),
  );
  rot[J.HEAD] = mul(inv(rot[J.NECK]), mul(far, axis(Z, h.tilt)));
  return q;
};

/** Its wrist, for the palm on the rock at the paw's place. */
const wristAt = (p: Paw, d: Vec3, n: Vec3): Vec3 => along(along(p.now, d, -0.06), n, 0.035);

/** `d` turned to `u`, no farther off it than `most` radians. */
const toward = (d: Vec3, u: Vec3, most: number): Vec3 => {
  const c = Math.max(-1, Math.min(1, dot(d, u)));
  if (Math.acos(c) <= most) {
    return d;
  }
  return along(along([0, 0, 0], u, Math.cos(most)), unit(along(d, u, -c)), Math.sin(most));
};

/** The back of the hand `x`, its fingers along `d`, rolled till the wrist bends to its side no more than GRIP.side off the forearm. */
const aside = (x: Vec3, d: Vec3, low: Vec3): Vec3 => {
  const over = kit.poses.across(low, d);
  const most = GRIP.side / Math.max(1e-6, Math.hypot(...over));
  if (most >= 1) {
    return x;
  }
  const v = unit(over);
  const c = dot(x, v);
  if (1 - c * c <= most * most) {
    return x;
  }
  const flat = unit(along(x, v, -c));
  return along(along([0, 0, 0], v, Math.sign(c) * Math.sqrt(1 - most * most)), flat, most);
};

/** A foot's way `d` as near as its ankle goes on the shin: tipped no farther up it than GRIP.ankle, a little to its side. */
const ankled = (d: Vec3, l: Limb, free: number, give: number): Vec3 => {
  const fore = turn(l.rot[1], [0, 0, -1]);
  const side = Math.max(-0.35, Math.min(0.35, dot(d, l.hinge)));
  // From pointed along the shin, 0; the half turn behind the calf is nobody's.
  const a = Math.atan2(dot(d, fore), dot(d, l.low));
  const up = Math.max(
    0.5,
    Math.min(GRIP.ankle - 0.06 + give - 0.5 * free, a < -Math.PI / 2 ? a + 2 * Math.PI : a),
  );
  const k = Math.sqrt(1 - side * side);
  return along(along([0, 0, 0], l.hinge, side), l.low, k * Math.cos(up), fore, k * Math.sin(up));
};

/** The most a knee or an elbow bends, radians. */
const FOLDED = 2.5;

interface Limb {
  /** The world turns of its two bones, the way the lower one goes and the axis the joint between them bends about. */
  rot: [Quat, Quat];
  low: Vec3;
  hinge: Vec3;
}
/**
 * A limb of two bones from joint `j` to `to`, bent to `pole`; `sign` 1 for an arm, -1 for a leg. Its bones' frames are
 * the hinge's own: body/reach.ts turns them the least way round from rest, which wrings a thigh drawn up beside the belly.
 */
const limb = (
  s0: ReturnType<typeof solve>,
  j: number,
  to: Vec3,
  pole: Vec3,
  sign: number,
): Limb => {
  const [a, b, c] = [s0.pos[j], s0.pos[j + 1], s0.pos[j + 2]];
  const [l1, l2] = [dist(a, b), dist(b, c)];
  // Folded no tighter than a knee goes.
  const [d, near] = [dist(a, to), Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(FOLDED))];
  const [e, g] = kit.poses.ik(
    a,
    d < near ? along(a, along(to, a, -1), near / d) : to,
    pole,
    l1,
    l2,
  );
  const [u, low] = [unit(along(e, a, -1)), unit(along(g, e, -1))];
  const hinge = unit(kit.poses.across(cross(pole, unit(along(g, a, -1))), u));
  const own = (d: Vec3, k: number, from: Vec3, till: Vec3) => {
    const rest = turn(inv(s0.rot[k]), unit(along(till, from, -1)));
    return mul(frame(hinge.map(v => v * sign) as Vec3, d), kit.poses.arc(rest, [0, -1, 0]));
  };
  return {
    rot: [own(u, j, a, b), own(low, j + 1, b, c)],
    low,
    hinge: hinge.map(v => v * sign) as Vec3,
  };
};
const lay = (q: Pose, s0: ReturnType<typeof solve>, j: number, l: Limb) => {
  q.rot[j] = mul(inv(s0.rot[PARENT[j]]), l.rot[0]);
  q.rot[j + 1] = mul(inv(l.rot[0]), l.rot[1]);
};
