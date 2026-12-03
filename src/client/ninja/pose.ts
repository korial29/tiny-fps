// The ninja's arms with his yumi (the user, 2026-12-01), seen by the others: the bow in his left
// hand, flat before his hips at rest; raised, his trunk turned side-on and the right hand drawing
// the string to his cheek.
import { CHARGE_TICKS } from '../../shared/constants/guns';
import { inv } from '../body/constants';
import { wield } from '../body/wield';
import { add, basis, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, solve } from '../rig';
import type { Pose } from '../rig';
import { YUMI } from './arms';

/** Where the bow is, and its axes [right, up, forward]. */
export interface Hold {
  at: Vec3;
  axes: [Vec3, Vec3, Vec3];
  /**
   * In the own first-person view (view.ts), the arrow drawn apart from the bow, thinner, where it
   * is (on the string or in the right hand), null with none; absent, the bow's own nocked arrow.
   */
  arrow?: Hold | null;
  /** In the own first-person view, the sight's bead in the bow's frame (view.ts SIGHT). */
  sight?: Vec3;
}

/** How far the trunk turns side-on with the yumi raised (rad), and the bow hand's reach (m). */
export const ARCHER = { turn: 1.1, reach: 0.7 };

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const ease = (v: number) => (v = Math.min(Math.max(v, 0), 1)) * v * (3 - 2 * v);
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => a.map((v, i) => v + (b[i] - v) * k) as Vec3;
const at = (o: Vec3, ...terms: [Vec3, number][]): Vec3 =>
  terms.reduce<Vec3>((p, [v, k]) => add(p, v.map(c => c * k) as Vec3), o);

/** The axes of a weapon pointing along `fwd`, its up as near `up` as square to it. */
export const frameOf = (fwd: Vec3, up: Vec3): [Vec3, Vec3, Vec3] => {
  const f = unit(fwd);
  const u = unit(sub(up, f.map(v => v * dot(up, f)) as Vec3));
  return [cross(f, u), u, f];
};

/** The trunk of `pose` turned by `angle` about the vertical, the head kept where `s0` had it. */
const turned = (pose: Pose, s0: ReturnType<typeof solve>, angle: number) => {
  for (const [j, k] of [
    [J.SPINE, 0.4],
    [J.CHEST, 0.6],
  ]) {
    const up = solve(pose).rot[PARENT[j]];
    pose.rot[j] = mul(inv(up), mul(axis([0, 1, 0], -k * angle), mul(up, pose.rot[j])));
  }
  pose.rot[J.NECK] = mul(inv(solve(pose).rot[J.CHEST]), s0.rot[J.NECK]);
};

/**
 * The yumi raised `k` of the way (0 low in the left hand before his hip), drawn by `draw` (0 to 1),
 * the right hand on the string while an arrow is nocked: the arrow from his right cheek along the
 * look, the bow at arm's length.
 */
export const archer = (
  from: Pose,
  s0: ReturnType<typeof solve>,
  yaw: number,
  pitch: number,
  k: number,
  draw: number,
  nocked: boolean,
): { pose: Pose; hold: Hold } => {
  const pose = { ...from, rot: from.rot.slice() };
  k = ease(k);
  turned(pose, s0, ARCHER.turn * k);
  const s = solve(pose);
  const [x, u, f] = basis(yaw, pitch);
  const [x0, , f0] = basis(yaw, 0);
  const W: Vec3 = [0, 1, 0];
  // Low: flat before his hips (the user, 2026-12-01), the top limb to his left, the arrow forward
  // and a little down. Raised: upright at arm's length from the cheek.
  const cheek = at(s.pos[J.HEAD], [u, 0.03], [x, 0.07]);
  const low = at(s.pos[J.PELVIS], [x0, -0.08], [f0, 0.28], [W, 0.06]);
  const grip = mix(low, at(cheek, [f, ARCHER.reach]), k);
  const [bx, bu, bf] = frameOf(mix(at(f0, [W, -0.2]), f, k), mix(x0.map(v => -v) as Vec3, u, k));
  wield(pose, solve(pose), J.ARM_L, grip, bu, at([0, 0, 0], [x0, -0.4], [W, -1]));
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()).
  const back = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
  if (nocked) {
    const nock = at(grip, [bf, -back], [bu, YUMI.nock]);
    wield(pose, solve(pose), J.ARM_R, nock, bu, at([0, 0, 0], [x0, 0.4], [f0, -1], [W, -0.3 * k]));
  }
  return { pose, hold: { at: grip, axes: [bx, bu, bf] } };
};

/** The bow's raise for a charge of `charge` ticks and `aim` (Runner.aim): up as soon as he draws. */
export const raise = (aim: number, charge: number) => Math.max(aim, Math.min(1, charge / 8));

/** The bow's draw for a charge of `charge` ticks. */
export const drawn = (charge: number) => Math.min(1, charge / CHARGE_TICKS);
