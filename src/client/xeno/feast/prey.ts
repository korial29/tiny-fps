import { EXEC } from '../../../shared/constants/health';
import { arc, reach } from '../../body/reach';
import { inv } from '../../body/constants';
import { add, basis, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { IDENTITY, JOINT as J, RESTS, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { ring } from './flex';
import { EXECUTE } from './constants';
import { clamp, ease, facing, length, limb, off, wrap, X } from './helpers';
import { panting, shaking, suffering, wince } from './suffer';

/** Ticks into the execution with `lock` ticks of it left. */
const into = (lock: number) => EXEC.TICKS - lock;

/** How far down on his knees its victim is with `lock` ticks left, 0 to 1. */
export const kneeling = (lock: number): number =>
  ease(clamp((into(lock) - EXECUTE.KNEEL[0]) / EXECUTE.KNEEL[1]));

/**
 * Where in the cut down's swing (katana.ts stroke()) the swordsman's blade is drawn with `lock`
 * ticks left and his own swing at `prog`: his thrust first (-1: his own cut, as it is), then, the
 * blade drawn out of him and back in the guard, up to the top of the cut down's wind-up (`top`),
 * held there until that cut comes down from it.
 */
export const raised = (lock: number, prog: number, top: number): number => {
  const [e, [from, over]] = [into(lock), EXECUTE.RAISE];
  return e < from
    ? -1
    : e < EXEC.CUTS[1]
      ? top * ease(clamp((e - from) / over))
      : Math.max(prog, top);
};

/**
 * The legs of `q`, facing `f` (`r` to its right), `k` of the way down on the right knee: the hips
 * low, the left foot stepped ahead and planted, the right knee on the floor, the toes tucked under;
 * the weight rocked `side` across and `on` back over the knee. Returns `q` solved after it.
 */
export const knelt = (q: Pose, f: Vec3, r: Vec3, k: number, side = 0, on = 0) => {
  q.hips = [q.hips[0], q.hips[1] - EXECUTE.LOW * k, q.hips[2]];
  const floor = q.at[1];
  const s = solve(q);
  const [hip, kn, ft, toe] = [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R].map(j => s.pos[j]);
  const [thigh, shin, foot] = [length(sub(kn, hip)), length(sub(ft, kn)), length(sub(toe, ft))];
  const [knee, ankle, tip] = EXECUTE.SOLE;
  const tall = hip[1] - floor - knee;
  const fore = Math.sqrt(Math.max(thigh ** 2 - tall ** 2, 0));
  const back = Math.sqrt(shin ** 2 - (ankle - knee) ** 2) - fore;
  const heel: Vec3 = [hip[0] - f[0] * back, floor + ankle, hip[2] - f[2] * back];
  const [hipL, ftL] = [s.pos[J.THIGH_L], s.pos[J.FOOT_L]];
  const step: Vec3 = [hipL[0] + f[0] * EXECUTE.STEP, floor + 0.1, hipL[2] + f[2] * EXECUTE.STEP];
  // His weight rocks over the knee and the foot, which stay where they are on the floor: the hips
  // on an arc about the knee, a thigh away from it.
  const up =
    Math.sqrt(Math.max(thigh ** 2 - (fore - on) ** 2 - side ** 2, 0)) - Math.min(tall, thigh);
  const rock: Vec3 = [r[0] * side + f[0] * on, up * k, r[2] * side + f[2] * on];
  q.hips = [q.hips[0] + side, q.hips[1] + rock[1], q.hips[2] - on];
  for (const j of [J.THIGH_L, J.SHIN_L, J.FOOT_L, J.THIGH_R, J.SHIN_R, J.FOOT_R]) {
    s.pos[j] = add(s.pos[j], rock);
  }
  // The left foot planted ahead, its knee up: a step there, not a slide.
  const planted = mix(ftL, step, k);
  reach(q, s, J.THIGH_L, off(planted, r, f, 0, 0, 0.24 * k * (1 - k)), [f[0], 1, f[2]]);
  // The right knee down on the floor, as far ahead of the hip as the thigh lets it; the shin back
  // from it, the heel up, the toes tucked under on the floor (they went through it, flat).
  reach(q, s, J.THIGH_R, mix(ft, heel, k), f);
  const l = solve(q);
  const under = Math.sqrt(Math.max(foot ** 2 - (ankle - tip) ** 2, 0));
  const to = sub(off(l.pos[J.FOOT_R], [0, 0, 0], f, 0, under, tip - ankle), l.pos[J.FOOT_R]);
  const laid = mul(arc(unit(sub(l.pos[J.TOE_R], l.pos[J.FOOT_R])), unit(to)), l.rot[J.FOOT_R]);
  q.rot[J.FOOT_R] = slerp(q.rot[J.FOOT_R], mul(inv(l.rot[J.SHIN_R]), laid), k);
  return l;
};

/**
 * The victim's `pose` before the killer whose feet are at `killer`, with `lock` ticks of the
 * execution left, at `t` seconds of his breath: turned to him, then down on his right knee, his left
 * foot ahead, bent over with his hands on his belly, panting, his head shaking no. Over that, his
 * own small motions (suffering()), other ones for the fists' (`fist`) than for the katana's.
 */
export const kneel = (pose: Pose, killer: Vec3, lock: number, t = 0, v = 0, fist = false): Pose => {
  const e = into(lock);
  const [turn, k] = [clamp(e / EXECUTE.TURN), kneeling(lock)];
  const [yaw, f, r] = facing(pose.at, killer);
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * turn };
  const my = suffering(e, v, fist);
  if (k <= 0) {
    return my.wince ? wince(q, my.wince) : q;
  }
  const rot = (q.rot = pose.rot.slice());
  const heave = EXECUTE.PANT[0] * panting(t, v);
  EXECUTE.BOW.forEach((a, i) => {
    const b = a * (i < 2 ? my.bow : my.nod) + [0.5, 1, 0][i] * heave;
    rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, -b * k));
  });
  // His trunk goes with his weight, the head stays up as it can.
  rot[J.SPINE] = mul(rot[J.SPINE], axis([0, 0, 1], my.tip));
  rot[J.CHEST] = mul(rot[J.CHEST], axis([0, 1, 0], my.twist));
  rot[J.NECK] = mul(rot[J.NECK], axis([0, 0, 1], -0.6 * my.tip));
  const no = EXECUTE.NO[0] * k * my.no * shaking(t, v);
  rot[J.HEAD] = mul(rot[J.HEAD], mul(axis([0, 1, 0], no), axis(X, -my.press)));
  const l = knelt(q, f, r, k, my.side * k, my.on * k);
  // His hands on his belly, the elbows out: the right one first, pressed on the wound, the left one
  // after it, and off it for a moment (my.hand): to his own knee, or to the killer's wrist.
  const [across, ahead, high] = EXECUTE.BELLY;
  const pelvis = l.pos[J.PELVIS];
  const held = (sd: number, u: number) =>
    off(pelvis, r, f, sd * across, ahead + my.clutch, high + u);
  const grab: Vec3 = fist
    ? off(l.pos[J.HEAD], r, f, -0.06, 0.2, 0.16)
    : off(l.pos[J.SHIN_L], r, f, 0.02, 0.03 + 0.1 * my.slip, 0.09 - 0.05 * my.slip);
  limb(q, J.ARM_R, held(1, 0.012), off([0, 0, 0], r, f, 1, 0.2, -0.6), my.right, l);
  limb(
    q,
    J.ARM_L,
    off(mix(held(-1, -0.012), grab, my.hand), r, f, 0, 0.5 * my.hand * (1 - my.hand), 0),
    off([0, 0, 0], r, f, -1, 0.2, -0.6),
    my.left,
    l,
  );
  return q;
};

/**
 * How far the beheaded body has tipped over `t` seconds after the kill, radians: faster as it goes,
 * as a fall does, then a small bounce on the floor (SETTLE: its share, how fast it dies out, its rate).
 */
export const toppled = (t: number): number => {
  const [T, A] = EXECUTE.FALL;
  const [k, damp, w] = EXECUTE.SETTLE;
  return t < T ? A * (t / T) ** 2 : A * (1 + k * Math.exp(-damp * (t - T)) * Math.sin(w * (t - T)));
};

/**
 * Where a beheaded body's limbs fall to as it tips over, in their parents' frames: no limb goes
 * with another (the seconds it starts at, the share of LIMP it takes). The arms drop off the belly,
 * the top one on over the chest to the floor, and the raised leg stretches out.
 */
const hang = (x: number, y: number, z: number): Quat => arc([0, -1, 0], [x, y, z]);
const LIMP: [joint: number, to: Quat, share: number, from: number, over: number][] = [
  [J.THIGH_L, IDENTITY, 0.7, 0.12, 0.9],
  [J.SHIN_L, IDENTITY, 0.85, 0.2, 0.8],
  [J.FOOT_L, IDENTITY, 0.5, 0.1, 0.6],
  [J.ARM_L, hang(0.6, -0.4, -0.69), 1, 0.06, 0.8],
  [J.FOREARM_L, hang(0.4, -0.9, -0.15), 0.95, 0.02, 0.7],
  [J.HAND_L, IDENTITY, 1, 0, 0.5],
  [J.ARM_R, hang(0.1, -0.75, -0.65), 1, 0, 0.6],
  [J.FOREARM_R, axis(X, 0.2), 0.95, 0.08, 0.6],
  [J.HAND_R, IDENTITY, 1, 0.05, 0.5],
];
/** The knock of the floor through each of his limbs as he lands: radians, and the seconds after it. */
const FLOP: [number, number, number][] = [
  [J.ARM_L, 0.5, 0.02],
  [J.FOREARM_L, 0.45, 0.07],
  [J.FOREARM_R, 0.2, 0.03],
  [J.SHIN_L, 0.22, 0.05],
];

/**
 * The kneeling `pose` `t` seconds after his head went: tipped onto its right side about its right
 * knee on the floor (toppled()), or about `pivot` (the xenomorph's prey, standing: his right foot),
 * going limp as it goes (the user, 2026-11-17: not stiff): the trunk jolted by the blow, then left
 * behind by the fall and whipped down after it, the raised leg stretching out, the arms falling.
 */
export const topple = (pose: Pose, t: number, pivot: number = J.SHIN_R): Pose => {
  const a = toppled(t);
  if (a <= 0) {
    return pose;
  }
  if (pivot == J.FOOT_R) {
    // Let go of on his feet, his knees give first.
    const was = solve(pose);
    const f = basis(pose.yaw, 0)[2];
    const down = 0.2 * ease(clamp(t / 0.45));
    pose = { ...pose, rot: pose.rot.slice(), hips: add(pose.hips, [0, -down, 0]) };
    for (const j of [J.THIGH_L, J.THIGH_R]) {
      const s = solve(pose);
      s.rot[j + 2] = was.rot[j + 2];
      reach(pose, s, j, was.pos[j + 2], f, true);
    }
  }
  const limp = ease(clamp(t / EXECUTE.LIMP));
  // Held up by it, not on his own knee, he drops at once.
  const quick = pivot == J.FOOT_R ? 0.6 : 1;
  const rot = pose.rot.slice();
  for (const [j, to, k, from, over] of LIMP) {
    rot[j] = slerp(rot[j], to, k * ease(clamp((t - from) / (over * quick))));
  }
  const [T] = EXECUTE.FALL;
  for (const [j, k, late] of FLOP) {
    rot[j] = mul(rot[j], axis(X, k * ring(t, T + late, 0.5)));
  }
  // The blow through him, then the trunk late on the fall, and past it as the floor stops him.
  const jolt = ring(t, 0, 0.45);
  const lag = 0.28 * Math.sin(Math.PI * clamp(t / T)) - 0.2 * ring(t, T, 0.5);
  rot[J.SPINE] = mul(
    rot[J.SPINE],
    mul(axis([0, 0, 1], 0.5 * lag), axis(X, -0.25 * limp - 0.2 * jolt)),
  );
  rot[J.CHEST] = mul(
    rot[J.CHEST],
    mul(
      axis([0, 0, 1], 0.5 * lag),
      mul(axis(X, -0.15 * limp - 0.25 * jolt), axis([0, 1, 0], 0.2 * limp)),
    ),
  );
  const s = solve({ ...pose, rot });
  const knee = s.pos[pivot];
  const R = axis(basis(pose.yaw, 0)[2], a);
  const Y = axis([0, 1, 0], pose.yaw);
  // The turn about the knee in the frame of the yaw, the pelvis put where it takes it.
  rot[J.PELVIS] = mul(mul(inv(Y), mul(R, Y)), rot[J.PELVIS]);
  const pelvis = add(knee, turn(R, sub(s.pos[J.PELVIS], knee)));
  const base = (pose.rest ?? RESTS[0])[0];
  const hips = turn(inv(Y), sub(pelvis, pose.at)).map((v, i) => v - base[i]) as Vec3;
  return { ...pose, rot, hips };
};
