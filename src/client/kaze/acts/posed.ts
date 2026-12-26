// Kazehime's stance (stance.ts) turned into her joints: her trunk, her arms, her hands and her fans. Her cloth, her
// hair and her circle are added by drape.ts and ring.ts.
import { X, Y, Z, RAD } from '../../dread/acts/legs';
import { inv } from '../../body/constants';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { JOINT as J, JOINTS, POINTS } from '../data/joints';
import { hinged } from '../pose';
import type { Posed } from '../pose';
import { FLAT } from './data';
import { ARMS } from './stance';
import type { Key, Stance } from './stance';

/** The joints a stance turns; her circle's two come last, before the chains'. */
export const BODY = J.GUSTS + 1;
const BONES = JOINTS.slice(0, BODY).map(({ at, parent }) =>
  parent < 0 ? at : sub(at, JOINTS[parent].at),
);

type Three = readonly [Key, Key, Key];
/** The channels of each joint: about x, y and z. */
const TURNS: readonly (readonly [joint: number, keys: Three, side: number])[] = [
  [J.PELVIS, ['pp', 'pt', 'pr'], 1],
  [J.CHEST, ['cp', 'ct', 'cr'], 1],
  [J.NECK, ['np', 'nt', 'nr'], 1],
  [J.HEAD, ['hp', 'ht', 'hr'], 1],
  ...(
    [
      ['r', 1, [J.SHOULDER_R, J.ELBOW_R, J.WRIST_R, J.FAN_R]],
      ['l', -1, [J.SHOULDER_L, J.ELBOW_L, J.WRIST_L, J.FAN_L]],
    ] as const
  ).flatMap(([s, side, js]) =>
    js.map((j, i): [number, Three, number] => [
      j,
      [0, 1, 2].map(k => (s + ARMS[3 * i + k]) as Key) as unknown as Three,
      side,
    ]),
  ),
];
const within = (v: number, r: readonly [number, number] | undefined): number =>
  r ? Math.max(r[0], Math.min(r[1], v)) : 0;

/** Each joint's degrees about x, y and z as last asked for, before its range stops it (the report's); a hinge's about its axis alone. */
export type Degrees = (readonly number[] | undefined)[];

/** Her joints' turns in the stance `b`, within their ranges: about y, then z, then x. Her pelvis turns freely. */
export const posed = (b: Stance): { rot: (Quat | undefined)[]; deg: Degrees } => {
  const rot: (Quat | undefined)[] = [];
  const deg: Degrees = [];
  for (const [j, [x, y, z], side] of TURNS) {
    const { range } = JOINTS[j];
    // She flies: as a whole she turns any way, head first in her dive, round in the wheel.
    const ax = j === J.PELVIS ? b[x] : within(b[x], range.x);
    const ay = j === J.PELVIS ? b[y] : within(b[y] * side, range.y);
    const az = within(b[z] * side, range.z);
    // Of the left arm too, in the joint's own signs.
    deg[j] = [b[x], b[y] * side, b[z] * side];
    rot[j] = mul(Y(ay * RAD), mul(Z(az * RAD), X(ax * RAD)));
  }
  const hands = [
    [J.FINGERS_R, J.TIPS_R, b.gr],
    [J.FINGERS_L, J.TIPS_L, b.gl],
  ] as const;
  for (const [fingers, tips, open] of hands) {
    // The tips give a little more than the knuckles, never off the fan.
    const [f, t] = [within(open, [-4, 12]), within(1.35 * open - 0.6, [-4, 14])];
    [deg[fingers], deg[tips]] = [[f], [t]];
    [rot[fingers], rot[tips]] = [hinged(fingers, f), hinged(tips, t)];
  }
  return { rot, deg };
};

/** Her body's joints in the world, her cloth's left out. */
export const solved = (
  rot: readonly (Quat | undefined)[],
  lift: Vec3,
  at: Vec3,
  yaw: number,
): Posed => {
  const root = axis([0, 1, 0], yaw);
  const s: Posed = { pos: [], rot: [] };
  for (let j = 0; j < BODY; j++) {
    const { parent } = JOINTS[j];
    const by = parent < 0 ? root : s.rot[parent];
    const from = parent < 0 ? add(at, turn(root, lift)) : s.pos[parent];
    s.pos[j] = add(from, turn(by, BONES[j]));
    s.rot[j] = rot[j] ? mul(by, rot[j]!) : by;
  }
  return s;
};

/** What of a fan is out of her fist, from its joint. */
const FANS = ([J.FAN_R, J.FAN_L] as const).map(
  (j, i) => [j, sub(POINTS[i ? 'fanL' : 'fanR'].at, JOINTS[j].at)] as const,
);
/** Her fans lie on the floor `floor`, they do not go into it: each turned up as far as it needs. */
export const onFloor = (rot: (Quat | undefined)[], s: Posed, floor: number): void => {
  for (const [j, at] of FANS) {
    const [x, y, z] = turn(s.rot[j], at);
    const least = floor + FLAT - s.pos[j][1];
    if (y >= least) {
      continue;
    }
    const long = Math.hypot(x, y, z);
    const flat = Math.hypot(x, z) || 1e-6;
    const by = Math.asin(Math.max(-1, Math.min(1, least / long))) - Math.atan2(y, flat);
    const up = axis([-z / flat, 0, x / flat], by);
    s.rot[j] = mul(up, s.rot[j]);
    rot[j] = mul(inv(s.rot[JOINTS[j].parent]), s.rot[j]);
  }
};
