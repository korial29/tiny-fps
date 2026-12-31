// A guard's whole body as he bears his halberd (bearing.ts): his hips, his trunk and his feet over the gait's, his head
// kept on his man, and both hands on the shaft wherever it goes.
import { shrug } from '../body/reach';
import { wield } from '../body/wield';
import { inv } from '../body/constants';
import { SHIN as SHANK, THIGH as FEMUR, kneePole, limb, perp, roll } from '../gait/maths';
import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, rest as stood, slerp, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import type { Runner } from '../soldier/types';
import { createBearing } from './bearing';
import { AIMED, ELBOWS, NECK, THIGH } from './data/moves';
import { endsOf } from './drop';
import { inFist } from './halberd';
import { AT } from './keys';
import { RAD } from './plate';
import type { Own } from './specials/own';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** A turn of data/moves.ts, at `i` of the row `v`: to his left, bowed ahead, leant to his right. */
const turned = (v: number[], i: number): Quat =>
  mul(axis(Y, v[i] * RAD), mul(axis(Z, -v[i + 2] * RAD), axis(X, -v[i + 1] * RAD)));

/** A way to his right, up and ahead, as he faces `yaw`, in the world. */
const facing = (yaw: number, [r, u, f]: readonly number[]): Vec3 => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [r * c - f * s, u, -r * s - f * c];
};

/** Where his left knee is on the ground, in the world. */
const kneeOf = (q: Pose, { knee }: Own): Vec3 => add(q.at, facing(q.yaw, knee));

/** On his knee, his hips stay a thigh's length off it, whatever way he leans: it does not slide. */
const kneels = (q: Pose, own: Own): void => {
  const knee = kneeOf(q, own);
  const off = sub(solve(q).pos[J.THIGH_L], knee);
  const by = off.map(c => own.kneel * c * (FEMUR / Math.hypot(...off) - 1)) as Vec3;
  turn(axis(Y, -q.yaw), by).forEach((c, i) => (q.hips[i] += c));
};

/** His legs under the hips as they are now, each foot where the gait had it (`was`) and its own way on; the left one down on its knee as `k` has it. */
const stand = (q: Pose, was: ReturnType<typeof solve>, v: number[], own: number, k: Own): void => {
  const s = solve(q);
  const across = turn(s.rot[J.PELVIS], X);
  for (const [n, thigh, at] of [
    [0, J.THIGH_L, AT.left],
    [1, J.THIGH_R, AT.right],
  ] as const) {
    const [r, f, u, yaw, pitch] = v.slice(at, at + 5).map(k => k * own);
    const [foot, toe] = [thigh + 2, thigh + 3];
    const t = pitch * RAD;
    const sole = mul(axis(Y, yaw * RAD), was.rot[foot]);
    const nose = turn(sole, [0, 0, -1]);
    const fy = Math.atan2(-nose[0], -nose[2]);
    // It comes up on its ball or its heel, which stays where it is.
    const [on, up] = roll(t);
    const by = facing(q.yaw, [r, u + up, f]);
    let to: Vec3 = [
      was.pos[foot][0] + by[0] - Math.sin(fy) * on,
      was.pos[foot][1] + by[1],
      was.pos[foot][2] + by[2] - Math.cos(fy) * on,
    ];
    const hip = s.pos[thigh];
    const down = n ? 0 : k.kneel;
    const knee = down ? kneeOf(q, k) : hip;
    if (down) {
      to = mix(to, add(knee, facing(q.yaw, k.shin).map(c => c * SHANK) as Vec3), down);
    }
    let pole = kneePole(across, q.yaw, fy, n ? 1 : -1, hip, to);
    if (down) {
      pole = mix(unit(pole), unit(sub(knee, hip)), down);
    }
    const [a, b] = limb(hip, to, pole);
    q.rot[thigh] = mul(inv(s.rot[J.PELVIS]), a);
    q.rot[thigh + 1] = mul(inv(a), b);
    q.rot[foot] = mul(inv(b), mul(sole, axis(X, t)));
    q.rot[toe] = mul(q.rot[toe], axis(X, t < 0 ? -t : 0));
  }
};

/** The pose `from` as far as `w` on its way to his rest one at his own place, turned `yaw`: a special attack's moments are all of him. */
const rested = (from: Pose, { x, y, z }: Runner['p'], yaw: number, w: number): Pose => {
  const to = stood([x, y, z], yaw);
  const go = (a: Vec3, b: Vec3) => a.map((v, i) => v + (b[i] - v) * w) as Vec3;
  return {
    ...from,
    yaw,
    at: go(from.at, to.at),
    hips: go(from.hips, to.hips),
    rot: from.rot.map((q, j) => slerp(q, to.rot[j], w)),
  };
};

/** Where his left fist leans on its thigh, over the knee, and the way through it: across the thigh, its thumb inwards. */
const leant = (s: ReturnType<typeof solve>, yaw: number): [Vec3, Vec3] => {
  const [hip, knee] = [s.pos[J.THIGH_L], s.pos[J.SHIN_L]];
  const way = unit(perp([0, 1, 0], unit(sub(knee, hip))));
  const at = mix(hip, knee, THIGH.at);
  return [add(at, way.map(c => c * THIGH.off) as Vec3), facing(yaw, [0.9, 0, 0.44])];
};

/** The pose `from` of the guard `r`, bearing his halberd. */
export const borne = (gait: Pose, r: Runner): Pose => {
  const b = (r.bearing ??= createBearing());
  const { v } = b;
  const { p } = r;
  const { w, prop } = b.own;
  const { yaw } = p;
  // His hips lag behind his look as he turns; not in a scene that holds him to the ground.
  const lags = Math.atan2(Math.sin(gait.yaw - yaw), Math.cos(gait.yaw - yaw));
  const from = w > 1e-3 ? rested(gait, p, gait.yaw - b.own.square * lags, w) : gait;
  const was = solve(from);
  const q: Pose = { ...from, rot: from.rot.slice(), hips: [...from.hips] };
  // The gait's own turn of the body off his look stays under it.
  for (let i = 0; i < 3; i++) {
    q.hips[i] += v[AT.hips + i] * (i === 2 ? -1 : 1);
  }
  q.rot[J.PELVIS] = mul(turned(v, AT.pelvis), q.rot[J.PELVIS]);
  q.rot[J.SPINE] = mul(turned(v, AT.spine), q.rot[J.SPINE]);
  q.rot[J.CHEST] = mul(turned(v, AT.chest), q.rot[J.CHEST]);
  if (b.own.kneel) {
    kneels(q, b.own);
  }
  stand(q, was, v, 1 - b.feet * (1 - w), b.own);
  let s = solve(q);
  // His eyes stay on his man, whatever his trunk does: half of it in the neck.
  const look = mul(mul(axis(Y, yaw), axis(X, 0.7 * p.pitch)), turned(v, AT.head));
  const rest = mul(inv(s.rot[J.CHEST]), look);
  // It comes after the trunk; what it owes, the head makes up.
  b.neck = slerp(b.neck, slerp([0, 0, 0, 1], rest, b.share), 1 - Math.exp(-NECK * b.owed));
  b.owed = 0;
  q.rot[J.NECK] = b.neck;
  q.rot[J.HEAD] = mul(inv(q.rot[J.NECK]), rest);

  const chest = s.pos[J.CHEST];
  const off = facing(yaw, v.slice(AT.at, AT.at + 3));
  let lead: Vec3 = [chest[0] + off[0], chest[1] + off[1], chest[2] + off[2]];
  // The shaft's way, as high as he looks when he strikes; the way a swing takes it; under it.
  const pitch = (AIMED[0] * p.pitch) / RAD;
  const high = Math.min(Math.max(pitch, -AIMED[1]), AIMED[1]) * (r.pole ? 1 : 0.5);
  const [az, el] = [v[AT.way] * RAD, (v[AT.way + 1] + high) * RAD];
  const g = facing(yaw, [-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]);
  const round = facing(yaw, [-Math.cos(az), 0, -Math.sin(az)]);
  const [right, left] = [v[AT.grip], v[AT.grip + 1]];
  if (b.own.stick) {
    // Its butt on the ground, his hands are where it has them.
    const foot = add(q.at, facing(yaw, b.own.butt));
    lead = mix(lead, add(foot, g.map(c => c * right) as Vec3), b.own.stick);
  }
  const rear = lead.map((c, i) => c + g[i] * (left - right)) as Vec3;
  // Winded, his left fist leaves it for his thigh.
  const [thigh, along] = prop ? leant(s, yaw) : [rear, g];
  const down = cross(round, g);
  /** The way across the shaft, `deg` round it. */
  const across = (deg: number): Vec3 => {
    const [c, n] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
    return [0, 1, 2].map(i => round[i] * n + down[i] * c) as Vec3;
  };
  // The elbows go with his chest.
  const way = turn(s.rot[J.CHEST], [0, 0, -1]);
  const front = Math.atan2(-way[0], -way[2]);
  for (const i of [0, 1]) {
    const to = mix(rear, thigh, prop);
    const [j, at, sd] = i ? ([J.ARM_L, to, -1] as const) : ([J.ARM_R, lead, 1] as const);
    const [out, up, ahead, share] = ELBOWS[i];
    const [rise, on] = [b.collar[2 * i], b.collar[2 * i + 1]];
    q.rot[j - 1] = mul(axis(Y, sd * on * RAD), axis(Z, sd * rise * RAD));
    shrug(q, solve(q), j, at);
    s = solve(q);
    const pole = facing(front, [sd * out, up, ahead]);
    let [fist, line] = [across(v[AT.fists + i]), g];
    if (i && prop) {
      line = unit(mix(g, along, prop));
      fist = unit(perp(mix(fist, [0, -1, 0], prop), line));
    }
    wield(q, s, j, at, line, pole, fist, undefined, undefined, false, true, share);
  }
  s = solve(q);
  // The blade turned as it is told, whichever way the hand lies round the shaft.
  const to = across(v[AT.edge]);
  const [, held] = inFist(1, s.pos[J.HAND_R], s.rot[J.HAND_R], right);
  b.roll = Math.atan2(-dot(to, turn(held, Z)), dot(to, turn(held, X)));
  b.grip = right;
  const last = b.was ? endsOf(b.at, b.q) : undefined;
  [b.at, b.q] = inFist(1, s.pos[J.HAND_R], s.rot[J.HAND_R], right, b.roll);
  b.was = last ?? endsOf(b.at, b.q);
  return q;
};
