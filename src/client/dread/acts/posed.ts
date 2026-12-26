// The Dreadnought's stance as turns of its joints: the pelvis over its feet, the hull on its ring, the legs
// down to where the feet are, the fist to the floor when it leans on it.
import type { PlayerState } from '../../../shared/types';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mul, slerp, turn } from '../../rig';
import type { Quat } from '../../rig';
import { inv } from '../../body/constants';
import { JOINT as J, JOINTS, REACH } from '../data/joints';
import { hinged } from '../pose';
import type { DreadPose } from '../pose';
import { KNUCKLE } from './data';
import { ankleOf, wrap } from './gait';
import type { Feet, Walk } from './gait';
import { LEGS, RAD, X, Y, Z, angles, reach } from './legs';
import type { Limb } from './legs';
import { KEYS } from './stance';
import type { Key, Stance } from './stance';

const at = (j: number) => JOINTS[j].at;
const PELVIS = at(J.PELVIS);
const deg = (n: number, [least, most]: readonly [number, number]) =>
  Math.max(least, Math.min(most, n));
type Axis = 'x' | 'y' | 'z' | 'hinge';
/** The channels that are a joint's turn: kept in its range, whatever its servo passes. */
const LIMITS: Partial<Record<Key, readonly [number, number]>> = Object.fromEntries(
  (
    [
      ['pp', J.PELVIS, 'x'],
      ['pr', J.PELVIS, 'z'],
      ['hp', J.HULL, 'x'],
      ['hr', J.HULL, 'z'],
      ['nx', J.HEAD, 'x'],
      ['ny', J.HEAD, 'y'],
      ['rx', J.SHOULDER_R, 'x'],
      ['ry', J.SHOULDER_R, 'y'],
      ['rz', J.SHOULDER_R, 'z'],
      ['ex', J.ELBOW_R, 'x'],
      ['ey', J.ELBOW_R, 'y'],
      ['lx', J.SHOULDER_L, 'x'],
      ['ly', J.SHOULDER_L, 'y'],
      ['lz', J.SHOULDER_L, 'z'],
      ['fx', J.ELBOW_L, 'x'],
      ['fy', J.ELBOW_L, 'y'],
      ['wx', J.WRIST, 'x'],
      ['fa', J.FINGER_A, 'hinge'],
      ['fb', J.FINGER_B, 'hinge'],
      ['fc', J.FINGER_C, 'hinge'],
      ['ta', J.TIP_A, 'hinge'],
      ['tb', J.TIP_B, 'hinge'],
      ['tc', J.TIP_C, 'hinge'],
      ['kr', J.RACK_R, 'x'],
      ['kl', J.RACK_L, 'x'],
      ['dr', J.DOOR_R, 'hinge'],
      ['dl', J.DOOR_L, 'hinge'],
      ['vr', J.VENT_R, 'hinge'],
      ['vl', J.VENT_L, 'hinge'],
    ] as [Key, number, Axis][]
  ).map(([k, j, a]) => [k, JOINTS[j].range[a]]),
);
const HINGES: readonly (readonly [Key, number])[] = [
  ...([
    ['fa', J.FINGER_A],
    ['fb', J.FINGER_B],
    ['fc', J.FINGER_C],
  ] as const),
  ...([
    ['ta', J.TIP_A],
    ['tb', J.TIP_B],
    ['tc', J.TIP_C],
  ] as const),
  ...([
    ['dr', J.DOOR_R],
    ['dl', J.DOOR_L],
    ['vr', J.VENT_R],
    ['vl', J.VENT_L],
  ] as const),
];
/** The fist's arm, from its shoulder to its knuckles. */
const ARM: Limb = {
  a: sub(at(J.ELBOW_L), at(J.SHOULDER_L)),
  b: add(sub(at(J.WRIST), at(J.ELBOW_L)), REACH.map(v => v * KNUCKLE) as Vec3),
};
/** What of each arm may touch the floor, under its elbow, and how near it comes, metres. */
const ARMS = [
  {
    ...{ root: J.SHOULDER_R, hinge: J.ELBOW_R, k: 'ex' },
    ends: [
      [1.36, 1.76, -1.56],
      [1.4, 1.38, 0.3],
    ],
  },
  {
    ...{ root: J.SHOULDER_L, hinge: J.ELBOW_L, k: 'fx' },
    ends: [
      [-1.33, 0.6, -0.95],
      [-1.33, 0.52, -0.5],
    ],
  },
] satisfies { root: number; hinge: number; k: Key; ends: Vec3[] }[] as {
  root: number;
  hinge: number;
  k: 'ex' | 'fx';
  ends: Vec3[];
}[];
const CLEAR = 0.04;
/** How near and how far an ankle may be from its hip, metres: folded, stretched. */
const SPAN = [0.53, 1.405] as const;
/** How far a hip turns a foot aside, radians. */
const TWIST = 15 * RAD;
const HIP = JOINTS[J.HIP_R].range;
const SOLE = JOINTS[J.ANKLE_R].range;
const KNEE = JOINTS[J.KNEE_R].range.x!.map(v => v * RAD) as [number, number];
const ELBOW = JOINTS[J.ELBOW_L].range.x!.map(v => v * RAD) as [number, number];

/** Its joints' turns: `b` its stance, `hull` the way its hull faces in the world, `spun` its barrels' turns, over its feet for `p`. */
export const posed = (
  b: Stance,
  w: Walk,
  p: PlayerState,
  hull: number,
  spun: number,
  raise: Feet['raise'],
): { pose: DreadPose } => {
  const c = { ...b };
  for (const k of KEYS) {
    const lim = LIMITS[k];
    if (lim) {
      c[k] = deg(c[k], lim);
    }
  }
  const rot: (Quat | undefined)[] = [];
  const xyz = (x: number, y: number, z: number) => mul(Y(y * RAD), mul(Z(z * RAD), X(x * RAD)));
  const legs = wrap(w.way - p.yaw);
  const base = mul(Y(legs), mul(Z(c.pr * RAD), X(c.pp * RAD)));
  // Where each ankle is, in its own frame from between its feet.
  const back = Y(-p.yaw);
  const sole = (i: number, more = 0) => {
    const f = w.feet[i];
    const held = raise && raise[0] === i ? raise : undefined;
    const tip = f.tip + (held ? held[3] : 0) + more;
    const [up, aft] = ankleOf(f.up + (held ? held[1] : 0), tip);
    const yaw = wrap(f.yaw - p.yaw);
    const spot = turn(back, [f.x - p.x, 0, f.z - p.z]);
    const off: Vec3 = held ? [held[4], up, aft - held[2]] : [0, up, aft];
    return { held: !!held || f.u < 1, tip, yaw, ankle: add(spot, turn(Y(yaw), off)) };
  };
  const soles = w.feet.map((_, i) => sole(i));
  // No higher than its feet let it, no lower than its legs fold.
  const hips = [J.HIP_R, J.HIP_L].map(h => turn(base, sub(at(h), PELVIS)));
  const flat = turn(Y(legs), [c.px, 0, c.pz]);
  let [low, high] = [-Infinity, Infinity];
  soles.forEach(({ ankle, held }, i) => {
    const h2 =
      (flat[0] + hips[i][0] - ankle[0]) ** 2 + (PELVIS[2] + flat[2] + hips[i][2] - ankle[2]) ** 2;
    const over = ankle[1] - PELVIS[1] - hips[i][1];
    high = Math.min(high, over + Math.sqrt(Math.max(0, SPAN[1] ** 2 - h2)));
    if (!held) {
      low = Math.max(low, over + Math.sqrt(Math.max(0, SPAN[0] ** 2 - h2)));
    }
  });
  const lift = add(flat, [0, Math.min(high, Math.max(low, c.py)), 0]);
  const middle = add(PELVIS, lift);
  rot[J.PELVIS] = base;
  rot[J.HULL] = mul(Y(wrap(hull - w.way) + c.hy * RAD), mul(Z(c.hr * RAD), X(c.hp * RAD)));
  rot[J.HEAD] = xyz(c.nx, c.ny, 0);
  rot[J.SHOULDER_R] = xyz(c.rx, c.ry, c.rz);
  rot[J.ELBOW_R] = xyz(c.ex, c.ey, 0);
  rot[J.SPIN] = Z(-spun * 2 * Math.PI);
  rot[J.SHOULDER_L] = xyz(c.lx, c.ly, c.lz);
  rot[J.ELBOW_L] = xyz(c.fx, c.fy, 0);
  rot[J.WRIST] = mul(X(c.wx * RAD), hinged(J.WRIST, c.wt));
  rot[J.RACK_R] = X(c.kr * RAD);
  rot[J.RACK_L] = X(c.kl * RAD);
  for (const [k, j] of HINGES) {
    rot[j] = hinged(j, c[k]);
  }

  // The legs, down to the feet.
  const away = inv(base);
  const leg = (i: number, { held, tip, yaw, ankle }: ReturnType<typeof sole>): boolean => {
    const hip = i ? J.HIP_L : J.HIP_R;
    const to = turn(away, sub(ankle, add(middle, hips[i])));
    // An ankle does not turn sideways: the hip takes all of the foot's way.
    let way = Math.max(-TWIST, Math.min(TWIST, wrap(yaw - legs)));
    for (let n = 0; ; n++) {
      const [root, knee] = reach(LEGS[i], to, way, KNEE);
      const foot = mul(inv(mul(base, mul(root, X(knee)))), mul(Y(yaw), X(tip)));
      if (n === 2) {
        const [x, y, z] = angles(root);
        const [fx, , fz] = angles(foot);
        [rot[hip], rot[hip + 1], rot[hip + 2]] = [root, X(knee), foot];
        if (held) {
          // Off the floor it goes no further than its joints let it, its sole with the shin.
          rot[hip] = xyz(deg(x, HIP.x!), y, deg(z, HIP.z!));
          rot[hip + 2] = xyz(deg(fx, SOLE.x!), 0, deg(fz, SOLE.z!));
        }
        return held || (fx > SOLE.x![0] && fx < SOLE.x![1]);
      }
      way = Math.max(-TWIST, Math.min(TWIST, way + angles(foot)[1] * RAD));
    }
  };
  soles.forEach((o, i) => {
    let more = 0;
    for (let n = 1; n < 6 && !leg(i, o); n++) {
      // On the floor, up on its toes or its heel past what the ankle gives.
      const by = angles(rot[(i ? J.HIP_L : J.HIP_R) + 2]!)[0];
      more -= (by - deg(by, [SOLE.x![0] + 1, SOLE.x![1] - 1])) * RAD;
      o = sole(i, more);
    }
  });

  // The arms, off the floor.
  const trunk = mul(base, rot[J.HULL]!);
  const ring = add(middle, turn(base, sub(at(J.HULL), PELVIS)));
  for (const { root, hinge, ends, k } of ARMS) {
    for (let n = 0; n < 2; n++) {
      const from = add(ring, turn(trunk, sub(at(root), at(J.HULL))));
      const upper = mul(trunk, rot[root]!);
      const elbow = add(from, turn(upper, sub(at(hinge), at(root))));
      const fore = mul(upper, rot[hinge]!);
      const y = Math.min(...ends.map(e => elbow[1] + turn(fore, sub(e, at(hinge)))[1]));
      if (y < CLEAR) {
        c[k] = deg(c[k] + (CLEAR - y) / 1.3 / RAD, LIMITS[k]!);
        rot[hinge] = xyz(c[k], k === 'ex' ? c.ey : c.fy, 0);
      }
    }
  }

  // The fist on the floor.
  if (c.on > 0.001) {
    const from = add(ring, turn(trunk, sub(at(J.SHOULDER_L), at(J.HULL))));
    const spot = turn(Y(legs), [c.gx, 0.1, c.gz]);
    const [root, elbow] = reach(ARM, turn(inv(trunk), sub(spot, from)), 0, ELBOW);
    const k = Math.min(1, c.on);
    const [x, y, z] = angles(slerp(rot[J.SHOULDER_L]!, root, k));
    rot[J.SHOULDER_L] = xyz(x, y, Math.min(0, z));
    rot[J.ELBOW_L] = slerp(rot[J.ELBOW_L]!, X(elbow), k);
    rot[J.WRIST] = slerp(rot[J.WRIST]!, hinged(J.WRIST, 0), k);
  }
  return { pose: { rot, lift } };
};
