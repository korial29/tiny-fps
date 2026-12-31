// His whole body as he bears the sabre and the shield (state.ts): the hips, the trunk and the feet over the pose under it, his
// head kept on his man, the right fist round the hilt, the left forearm behind the shield.
import { clamp } from '../../../shared/maths/clamp';
import { inv } from '../../body/constants';
import { arc, ik, shrug } from '../../body/reach';
import { seat } from '../../body/wield';
import { frame, kneePole, limb, roll } from '../../gait/maths';
import { add, basis, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { IDENTITY, JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { SEAT } from '../data';
import { drift } from '../../ready/life';
import * as L from './data/life';
import type { Braced } from './lock';
import { AT } from './rows';
import type { Part } from './rows';
import type { Bout } from './state';

type Solved = ReturnType<typeof solve>;
const RAD = Math.PI / 180;
const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const vec = (v: number[], part: Part): Vec3 => [v[AT[part]], v[AT[part] + 1], v[AT[part] + 2]];
/** A turn of the row: to his left, bowed ahead, leant to his right, `k` times. */
const turned = (v: number[], part: Part, k = 1): Quat => {
  const [left, bow, lean] = vec(v, part);
  return mul(axis(Y, left * RAD * k), mul(axis(Z, -lean * RAD * k), axis(X, -bow * RAD * k)));
};
/** [right, up, ahead] by the axes `B`, in the world. */
const way = ([r, u, f]: Vec3[], v: Vec3): Vec3 => [
  r[0] * v[0] + u[0] * v[1] + f[0] * v[2],
  r[1] * v[0] + u[1] * v[1] + f[1] * v[2],
  r[2] * v[0] + u[2] * v[1] + f[2] * v[2],
];
const across = (v: Vec3, n: Vec3): Vec3 => {
  const d = dot(v, n);
  return [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d];
};

/** His legs under the hips as they are now: each foot where `was` had it and `own` of the row's way on. */
const stand = (q: Pose, was: Solved, b: Bout, own: number): void => {
  const { v } = b;
  const s = solve(q);
  const side = turn(s.rot[J.PELVIS], X);
  const B = basis(q.yaw, 0);
  for (const [n, thigh, at] of [
    [-1, J.THIGH_L, AT.footL],
    [1, J.THIGH_R, AT.footR],
  ] as const) {
    const [r, f, u, set, pitch] = [0, 1, 2, 3, 4].map(i => v[at + i] * own);
    // It gives a little under the hips' turn, after them.
    const i = n < 0 ? 0 : 1;
    const yaw = set + own * L.PIVOTS[i][0] * b.pivots[2 * i];
    const [foot, toe] = [thigh + 2, thigh + 3];
    const t = pitch * RAD;
    const sole = mul(axis(Y, yaw * RAD), was.rot[foot]);
    const nose = turn(sole, [0, 0, -1]);
    const fy = Math.atan2(-nose[0], -nose[2]);
    // It comes up on its ball or its heel, which stays where it is.
    const [on, up] = roll(t);
    const off = Math.hypot(b.speed[at], b.speed[at + 1]) * own;
    const lift = L.LIFTED[0] * Math.min(1, off / L.LIFTED[1]) ** 2;
    const to = add(was.pos[foot], way(B, [r, u + up + lift, f]));
    [to[0], to[2]] = [to[0] - Math.sin(fy) * on, to[2] - Math.cos(fy) * on];
    const hip = s.pos[thigh];
    const [a, k] = limb(hip, to, kneePole(side, q.yaw, fy, n, hip, to));
    q.rot[thigh] = mul(inv(s.rot[J.PELVIS]), a);
    q.rot[thigh + 1] = mul(inv(a), k);
    q.rot[foot] = mul(inv(k), mul(sole, axis(X, t)));
    q.rot[toe] = mul(q.rot[toe], axis(X, t < 0 ? -t : 0));
  }
};

/** The right hand's turn `hand` kept to what its wrist can do off a forearm going `along`: turned the least way back to it. */
const eased = (hand: Quat, along: Vec3, own: boolean): Quat => {
  const can = own ? L.WRIST_OWN : L.WRIST;
  // The forearm from the hand: toward its back, up the wrist and toward the little finger (pose/report/angles.ts).
  const c = turn(inv(hand), [-along[0], -along[1], -along[2]]);
  const [bent, slant] = [Math.atan2(c[0], c[1]), Math.atan2(c[2], c[1])];
  const [b, l] = [clamp(bent, ...can.bent), clamp(slant, ...can.slant)];
  if (b === bent && l === slant) {
    return hand;
  }
  const to = unit([Math.tan(b), 1, Math.tan(l)]);
  return mul(hand, arc(to, c));
};

/** Arm `j` of `q` to the wrist `at`, the elbow toward `pole`, the hand turned as `hand` has it for the forearm's way. */
const arm = (q: Pose, j: number, at: Vec3, pole: Vec3, hand: (fore: Vec3) => Quat): void => {
  shrug(q, solve(q), j, at);
  const s = solve(q);
  const a = s.pos[j];
  const [l1, l2] = [j + 1, j + 2].map(k => Math.hypot(...sub(s.pos[k], s.pos[k - 1])));
  const [e, w] = ik(a, at, pole, l1, l2);
  seat(q, s.rot[PARENT[j]], j, a, e, w, pole, hand(unit(sub(w, e))));
};

/** Both arms by the row, from `o` by the axes `B`. */
const arms = (q: Pose, b: Bout, v: number[], o: Vec3, B: Vec3[]): void => {
  const g = unit(way(B, vec(v, 'blade')));
  const edge = unit(across(way(B, vec(v, 'edge')), g));
  // The hilt straight across the fingers, the edge ahead of the knuckles (sword.ts seatAxes()).
  const back = cross(edge, g);
  const fist = frame(back, edge);
  const grip = add(o, way(B, vec(v, 'grip')));
  const at = [0, 1, 2].map(i => grip[i] - edge[i] * SEAT.reach + back[i] * SEAT.palm) as Vec3;
  arm(q, J.ARM_R, at, unit(way(B, vec(v, 'elbowR'))), along => eased(fist, along, b.own));

  const faces = way(B, vec(v, 'faces'));
  let fore: Quat = IDENTITY;
  arm(q, J.ARM_L, add(o, way(B, vec(v, 'wrist'))), unit(way(B, vec(v, 'elbowL'))), along => {
    // The back of the hand the way the shield looks, square to the forearm: the wrist straight.
    const out = unit(across(faces, along));
    return (fore = frame([-out[0], -out[1], -out[2]], along));
  });
  // All of the forearm's turn at the elbow's end: the bracelet faces the way the hand does.
  q.rot[J.FOREARM_L] = mul(inv(solve(q).rot[J.ARM_L]), fore);
  const [by, hz] = L.LEFT_WRIST;
  const [bend, slant] = [5, 6].map(i => by * RAD * drift(b.t, b.seed + 80 + i, hz * (i / 5)));
  q.rot[J.HAND_L] = mul(axis(Z, bend), axis(X, slant));
};

/** The row with some of the swing the pose under it has in its hands: `was`, from `o` by `B`. */
const swung = (b: Bout, was: Solved, o: Vec3, B: Vec3[]): number[] => {
  const v = [...b.v];
  const busy = b.act !== 'hold' ? 0 : 1 - Math.min(1, Math.max(0, b.up[4]));
  for (const [i, part, hand] of [
    [0, 'wrist', J.HAND_L],
    [1, 'grip', J.HAND_R],
  ] as const) {
    const k =
      busy *
      (b.own ? L.SWUNG.own : 1) *
      (L.SWUNG.still[i] + (L.SWUNG.run[i] - L.SWUNG.still[i]) * b.run);
    const d = sub(was.pos[hand], o);
    B.forEach((a, n) => (v[AT[part] + n] += (dot(d, a) - v[AT[part] + n]) * k));
  }
  return v;
};

/** By joint, the power of TAKES. */
const SOONER: number[] = [];
L.TAKES.left.forEach((k, i) => (SOONER[J.ARM_L + i] = k));
L.TAKES.right.forEach((k, i) => (SOONER[J.ARM_R + i] = k));

/** The pose `q` as far as it is on, else `from`. */
const blended = (from: Pose, q: Pose, w: number): Pose =>
  w >= 1
    ? q
    : {
        ...q,
        at: from.at.map((x, i) => x + (q.at[i] - x) * w) as Vec3,
        hips: from.hips.map((x, i) => x + (q.hips[i] - x) * w) as Vec3,
        rot: q.rot.map((r, j) => slerp(from.rot[j], r, w ** (SOONER[j] ?? 1))),
      };

/** The hips, the trunk and the feet of the row over `from`, `k` of the trunk's way. */
const body = (from: Pose, was: Solved, b: Bout, k: number): Pose => {
  const { v } = b;
  const q: Pose = { ...from, rot: from.rot.slice(), hips: [...from.hips] };
  const [r, u, f] = vec(v, 'hips');
  const own = 1 - b.feet;
  q.hips[0] += r * own;
  q.hips[1] += u * (1 - L.WALK_SINK * b.feet);
  q.hips[2] -= f * own;
  // Its own way in the pelvis goes with his planted feet; on the move the trunk above takes it.
  q.rot[J.PELVIS] = mul(turned(v, 'pelvis', own * k), q.rot[J.PELVIS]);
  q.rot[J.SPINE] = mul(
    mul(turned(v, 'pelvis', b.feet * k * 0.6), turned(v, 'spine', k)),
    q.rot[J.SPINE],
  );
  q.rot[J.CHEST] = mul(turned(v, 'chest', k), q.rot[J.CHEST]);
  stand(q, was, b, own);
  return q;
};

/** As the others see him: `from`, his gait with his hands empty (bare()), bearing both. He looks `pitch` up. */
export const borne = (from: Pose, b: Bout, yaw: number, pitch: number): Pose => {
  const w = b.w;
  if (w <= 0) {
    return from;
  }
  const was = solve(from);
  const q = body(from, was, b, 1);
  let s = solve(q);
  // His eyes stay on his man, whatever his trunk does.
  const look = mul(was.rot[J.HEAD], turned(b.v, 'head'));
  const to = mul(inv(s.rot[J.CHEST]), look);
  const [by, hz] = L.NODS;
  const [ahead, nod] = [
    b.speed[AT.pelvis] + b.speed[AT.spine] + b.speed[AT.chest],
    b.speed[AT.chest + 1],
  ];
  const [turns, nods] = [0, 1].map(i => by * drift(b.t, b.seed + 95 + i, hz * (1 + 0.4 * i)));
  q.rot[J.NECK] = mul(
    slerp(IDENTITY, to, L.NECK),
    mul(
      axis(Y, -RAD * clamp(ahead * L.NECK_LEADS - turns, -14, 14)),
      axis(X, RAD * clamp(nod * L.NECK_LEADS + nods, -8, 8)),
    ),
  );
  q.rot[J.HEAD] = mul(inv(q.rot[J.NECK]), to);
  s = solve(q);
  const B = basis(yaw, L.PITCHED.seen * pitch);
  arms(q, b, swung(b, was, was.pos[J.CHEST], B), s.pos[J.CHEST], B);
  return blended(from, q, w);
};

/** Where his blade is by the axes from the eye, out of where he would hold it: a saber lock's crossing (duel/own.ts), and his arms in it (lock.ts). */
export type Crossed = (
  axes: Vec3[],
  from: { at: Vec3; g: Vec3 },
) => { at: Vec3; g: Vec3; braced?: Braced };

/** The parts of a lock laid over the row `v`. */
const laced = (v: number[], { w, parts }: Braced): void => {
  for (const [part, to] of Object.entries(parts)) {
    to.forEach((x, i) => (v[AT[part as Part] + i] += (x - v[AT[part as Part] + i]) * w));
  }
};

/** Both arms of `q` in a saber lock: the sabre at `grip` from `o` by the axes `B`, pointing along `dir`, the shield as `by` has it. */
export const locked = (q: Pose, b: Bout, grip: Vec3, dir: Vec3, o: Vec3, B: Vec3[], by: Braced) => {
  const v = [...b.v];
  laced(v, { ...by, w: 1 });
  const blade = B.map(a => dot(a, dir));
  for (let i = 0; i < 3; i++) {
    [v[AT.grip + i], v[AT.blade + i]] = [grip[i], blade[i]];
  }
  arms(q, b, v, o, B);
};

/** In his own eyes: `from`, his own body with his hands empty, seen from `eye`; his blade as `lock` has it, if told. */
export const borneOwn = (
  from: Pose,
  b: Bout,
  eye: Vec3,
  yaw: number,
  pitch: number,
  lock?: Crossed,
): Pose => {
  const w = b.w;
  if (w <= 0) {
    return from;
  }
  const was = solve(from);
  const q = body(from, was, b, L.TRUNK_OWN);
  // His head stays where the eye is: the body goes from under it.
  const off = sub(was.pos[J.HEAD], solve(q).pos[J.HEAD]);
  q.at = add(q.at, off);
  stand(q, was, b, 1 - b.feet);
  const B = basis(yaw, Math.max(pitch, -L.PITCHED.own));
  const v = swung(b, was, eye, B);
  if (lock) {
    const { at, g, braced } = lock(B, { at: vec(v, 'grip'), g: vec(v, 'blade') });
    if (braced) {
      laced(v, braced);
    }
    for (let i = 0; i < 3; i++) {
      [v[AT.grip + i], v[AT.blade + i]] = [at[i], g[i]];
    }
  }
  arms(q, b, v, eye, B);
  return blended(from, q, w);
};
