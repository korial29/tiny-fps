// A runner in a saber lock: the whole body behind the blade (the user, 2026-12-04: a physical
// struggle). The hips drive, the chest, the arms and the head follow a little late; the one who
// clicks faster leans over the other, who bends backward. Pure.
import { along, reach, shrug, KATANA_LEFT, KATANA_TILT } from '../body/reach';
import { wield } from '../body/wield';
import { stature } from '../hunter/constants';
import { BEHIND } from '../katana/constants';
import { ends } from '../katana/sword';
import { add, basis, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { BITES, GRIPS } from '../gladius/motion/data/lock';
import { braced } from '../gladius/motion/lock';
import { locked } from '../gladius/motion/pose';
import type { Bout } from '../gladius/motion/state';
import { seatAxes, seatOf } from '../gladius/sword';
import { hunterTrail } from '../soldier/hunter';
import { crossing, smooth } from './clinch';
import type { Clinch } from './clinch';
import { brace } from './feet';
import { kit } from '../classes/kit';

const [X, Y, Z]: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** Where the foe's blade crosses the katana and the Hunter's, as a share of it from the root to the point. */
const [ON_KATANA, ON_CLAW] = [0.27, 0.6];
/**
 * Where the right hand is from the middle of the shoulders: to the right, up and ahead, and how much
 * further ahead with the chest's drive (metres): pushed out over the foe, or pressed back to the face.
 */
const HOLD = [0.08, -0.03, 0.33, 0.05];
/** How much higher they are as he leans over the foe, his hips lower behind them. */
const UP = 0.16;
/** The Hunter's right wrist, the same in a man's metres. */
const FORE = [0.08, 0, 0.33, 0.03];

/** The trunk behind the blade: bent by how he fares, each joint after the one under it, swaying and breathing. */
const trunk = (q: Pose, c: Clinch) => {
  const [h, k, n, t] = [c.hips[0], c.chest[0], c.head[0], c.t];
  const sway = c.side * Math.sin(t * 2.3);
  const late = c.side * Math.sin(t * 2.3 - 0.5);
  const breath = 0.025 * Math.sin(t * 7.5);
  const tilt = (j: number, pitch: number, yaw: number, roll: number) =>
    (q.rot[j] = mul(axis(Y, yaw), mul(axis(X, -pitch), axis(Z, roll))));
  const bend = [0.14 + 0.14 * h, 0.08 + 0.15 * k, 0.08 + 0.18 * k + breath];
  tilt(J.PELVIS, bend[0], 0.22 + 0.06 * sway, 0.04 * sway);
  tilt(J.SPINE, bend[1], -0.18 - 0.05 * late, -0.07 * late);
  tilt(J.CHEST, bend[2], -0.26 - 0.08 * late, -0.08 * late);
  // The face stays on the foe, drawn back and aside from the blade as it comes.
  const all = bend[0] + bend[1] + bend[2];
  const flee = Math.max(-n, 0);
  tilt(J.NECK, 0.06 - 0.45 * all + 0.1 * n, 0.1 + 0.12 * flee, 0.1 * flee);
  tilt(J.HEAD, -0.35 * all - 0.1 * flee, 0.1 + 0.18 * flee, 0.16 * flee + 0.03 * late);
  q.hips = [0.03 * sway, -0.16 - 0.05 * Math.abs(h) - 0.012 * Math.sin(t * 4.1), -0.03 - 0.07 * h];
};

/** Where a hand is asked to be from the shoulders of `s`, the chest driving by `k`. */
const before = (s: ReturnType<typeof solve>, h: number[], k: number, way: (v: number[]) => Vec3) =>
  add(
    mix(s.pos[J.ARM_R], s.pos[J.ARM_L], 0.5),
    way([h[0], h[1] + UP * Math.max(k, 0), h[2] + h[3] * k]),
  );

/**
 * The katana in both hands, pointing along `dir`. The wrists give, as they do under a push: held
 * straight (clasp()) the piece jumped from one hold to another as the blade was pressed to the face.
 */
const katana = (q: Pose, k: number, dir: Vec3, way: (v: number[]) => Vec3) => {
  const grip = before(solve(q), HOLD, k, way);
  wield(q, solve(q), J.ARM_R, grip, dir, way([0.7, -1, -0.1]));
  const low = along(grip, dir, -BEHIND);
  wield(q, solve(q), J.ARM_L, low, dir, way([-0.7, -1, -0.1]), undefined, KATANA_LEFT, KATANA_TILT);
};

/** The marine's sabre in the right hand alone, the shield before the left forearm pushing beside it (gladius/motion/lock.ts). */
const sabre = (q: Pose, c: Clinch, dir: Vec3, yaw: number, b: Bout) => {
  const s = solve(q);
  const [x, y, z, on] = GRIPS;
  const k = c.chest[0];
  const grip: Vec3 = [x, y + UP * Math.max(k, 0), z + on * k];
  locked(q, b, grip, dir, mix(s.pos[J.ARM_R], s.pos[J.ARM_L], 0.5), basis(yaw, 0), braced(c, b));
};

/** The Hunter's right forearm up before him with its blade, and the left hand pushing behind its wrist. */
const claw = (q: Pose, k: number, way: (v: number[]) => Vec3) => {
  let s = solve(q);
  const wrist = before(s, FORE, k, way);
  shrug(q, s, J.ARM_R, wrist);
  reach(q, solve(q), J.ARM_R, wrist, way([0.9, -1, 0]));
  s = solve(q);
  const hold = add(s.pos[J.HAND_R], way([-0.03, -0.1, -0.07]));
  shrug(q, s, J.ARM_L, hold);
  reach(q, solve(q), J.ARM_L, hold, way([-0.9, -1, 0]));
};

/** The blade's root and point in the world. */
const edge = (q: Pose, p: Vec3, hunter: boolean, bout?: Bout): Vec3[] => {
  const s = solve(q);
  if (bout) {
    const fist = seatOf(s.pos[J.HAND_R], s.rot[J.HAND_R]);
    return [fist, along(fist, seatAxes(s.rot[J.HAND_R])[2], 1)];
  }
  if (!hunter) {
    return ends(s.pos[J.HAND_R], s.rot[J.HAND_R]);
  }
  const o = kit.hunter.hunterPose(s.pos, s.rot, p, q.yaw)[J.FOREARM_R];
  return hunterTrail.map(v => add(o, turn(s.rot[J.FOREARM_R], v)));
};

/** The pose `from` (the weapon held as out of a lock) taken into the struggle by `c`, his feet at `p`; `hunter`: he fights with the wrist's blade; `bout`: with the marine's sabre and shield. */
export const wrestle = (
  from: Pose,
  c: Clinch,
  p: Vec3,
  yaw: number,
  hunter: boolean,
  bout?: Bout,
): Pose => {
  const q: Pose = { ...from, at: [...p] as Vec3, yaw, rot: from.rot.slice() };
  trunk(q, c);
  const [r, , f] = basis(yaw, 0);
  const way = ([a, b, d]: number[]): Vec3 => [r[0] * a + f[0] * d, b, r[2] * a + f[2] * d];
  const { at, dir } = crossing(c);
  const cross = add(p, at);
  if (hunter) {
    claw(q, c.chest[0], way);
  } else if (bout) {
    sabre(q, c, dir, yaw, bout);
  } else {
    katana(q, c.chest[0], dir, way);
  }
  // The arms stop short of where they are asked to be: the body brings the blade to the foe's.
  const [root, point] = edge(q, p, hunter, bout);
  const off = sub(cross, mix(root, point, hunter ? ON_CLAW : bout ? BITES : ON_KATANA));
  q.at = along(q.at, off, hunter ? 1 / stature : 1);
  brace(q, c.feet, p[1], p, hunter ? stature : 1);
  const w = smooth(c.w);
  if (w >= 1) {
    return q;
  }
  const part = (a: number[], b: number[]) => a.map((v, i) => v + (b[i] - v) * w) as Vec3;
  return {
    ...q,
    at: part(from.at, q.at),
    hips: part(from.hips, q.hips),
    rot: from.rot.map((v, j) => slerp(v, q.rot[j], w)),
  };
};
