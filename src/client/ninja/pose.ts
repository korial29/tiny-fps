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
import { span } from '../gun/reload';
import { YUMI, rested } from './arms';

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
  /** In the own first-person view, how far the bow is drawn (0 to 1), when not the charge's own share. */
  draw?: number;
  /** In the own first-person view, how much larger than its own the bow is drawn (view.ts VIEW.size). */
  size?: number;
  /** Of an arrow drawn apart (`arrow`): how thick against its own, thinner seen from the eye. */
  width?: number;
}

/** An ease out that runs a little past 1 and comes back to it, at `x` 0 to 1 (an ease-out-back). */
export const settle = (x: number) => {
  const c = 0.9;
  const v = Math.min(Math.max(x, 0), 1) - 1;
  return 1 + (c + 1) * v ** 3 + c * v ** 2;
};

/** The next arrow on its way to the string: `t` the nock's progress (0 to 1, 1 with none under way), `since` the seconds since the loose. */
export interface Nocking {
  t: number;
  since: number;
}

/**
 * How far the trunk turns side-on with the yumi raised (rad), the bow hand's reach (m), how much
 * further the trunk turns after the right hand reaching back to the quiver (rad), and how far the
 * bow cants over while he nocks (its up's lean to his right).
 */
export const ARCHER = { turn: 1.1, reach: 0.77, back: 0.35, cant: 0.8 };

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
 * look, the bow at arm's length. While the next arrow comes (`nk`, as in the own view, view.ts):
 * the bow drops a little and cants over, the trunk turns after the right hand as it reaches back to
 * the quiver at his right hip, brings the arrow up to the string by the grip and lays it there.
 */
export const archer = (
  from: Pose,
  s0: ReturnType<typeof solve>,
  yaw: number,
  pitch: number,
  k: number,
  draw: number,
  nocked: boolean,
  nk: Nocking = { t: 1, since: Infinity },
): { pose: Pose; hold: Hold } => {
  const pose = { ...from, rot: from.rot.slice() };
  const t = nocked ? 1 : nk.t;
  // Dropped and canted while the hand fetches the arrow, back as it nocks it.
  const dn = t < 1 ? ease(span(nk.since, 0.1, 0.3)) * (1 - ease(span(t, 0.5, 0.92))) : 0;
  const fetch = ease(span(t, 0.04, 0.3));
  const bring = ease(span(t, 0.32, 0.6));
  const lay = settle(span(t, 0.6, 0.92));
  // How far back the right hand is reaching: the trunk turns and bends after it, the hips first.
  const reach = fetch * (1 - bring);
  k = ease(k) * (1 - 0.4 * dn);
  turned(pose, s0, ARCHER.turn * k + ARCHER.back * reach);
  if (reach > 0) {
    // A little bend forward of the back as the hand goes down to the hip.
    const up = solve(pose).rot[PARENT[J.CHEST]];
    const side = basis(yaw, 0)[0];
    pose.rot[J.CHEST] = mul(inv(up), mul(axis(side, -0.18 * reach), mul(up, pose.rot[J.CHEST])));
    pose.rot[J.NECK] = mul(inv(solve(pose).rot[J.CHEST]), s0.rot[J.NECK]);
  }
  const s = solve(pose);
  const [x, u, f] = basis(yaw, pitch);
  const [x0, , f0] = basis(yaw, 0);
  const W: Vec3 = [0, 1, 0];
  // Low: flat before his hips (the user, 2026-12-01), the top limb to his left, the arrow forward
  // and a little down. Raised: upright at arm's length from the cheek; canted over to his right
  // while he nocks.
  const cheek = at(s.pos[J.HEAD], [u, 0.03], [x, 0.07]);
  const low = at(s.pos[J.PELVIS], [x0, -0.08], [f0, 0.28], [W, 0.06]);
  const grip = at(mix(low, at(cheek, [f, ARCHER.reach]), k), [W, -0.12 * dn]);
  const [bx, bu, bf] = frameOf(
    mix(at(f0, [W, -0.2]), f, k),
    at(mix(x0.map(v => -v) as Vec3, u, k), [x, ARCHER.cant * dn]),
  );
  // Raised, the bow arm locks nearly straight toward the mark, the shoulder after it (the user, 2026-12-06).
  // The fist leans along the grip as the arm does from the shoulder: the wrist straight.
  const lean = dot(unit(sub(grip, solve(pose).pos[J.ARM_L])), bu);
  wield(
    pose,
    solve(pose),
    J.ARM_L,
    grip,
    bu,
    at([0, 0, 0], [x0, -0.4], [W, -1]),
    undefined,
    undefined,
    [lean, Math.sqrt(1 - lean * lean)],
    false,
    k > 0.5,
    0,
    0.985 + 0.012 * k,
  );
  // The nock, as far behind the grip as the draw pulls it (arms.ts yumi()).
  const back = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
  const nock = at(grip, [bf, -back], [bu, YUMI.nock]);
  const pole = at([0, 0, 0], [x0, 0.4], [f0, -1], [W, -0.3 * k]);
  let arrow: Hold | undefined;
  if (nocked) {
    wield(pose, solve(pose), J.ARM_R, nock, bu, pole);
  } else if (t < 1) {
    // From the cheek where the loose left it, to the quiver at the right hip, up before the chest
    // with the arrow, onto the string; the arrow's head forward and up, then along the bow.
    const hip = at(s.pos[J.PELVIS], [x0, 0.2], [f0, -0.1], [W, 0.08]);
    const before = at(grip, [bf, -0.32], [W, -0.12]);
    const hand = mix(mix(mix(at(cheek, [f0, -0.06]), hip, fetch), before, bring), nock, lay);
    wield(
      pose,
      solve(pose),
      J.ARM_R,
      hand,
      mix(at([0, 0, 0], [W, -1]), bu, bring),
      at(pole, [W, -0.6 * reach]),
    );
    if (t > 0.3) {
      const [rx, , rz] = rested(back);
      const laid = at([0, 0, 0], [bx, rx], [bf, -rz]);
      arrow = { at: hand, axes: frameOf(mix(at(f0, [W, 0.5]), laid, bring), bu) };
    }
  }
  return { pose, hold: { at: grip, axes: [bx, bu, bf], ...(arrow ? { arrow } : {}) } };
};

/** The bow's raise for a charge of `charge` ticks and `aim` (Runner.aim): up as soon as he draws. */
export const raise = (aim: number, charge: number) => Math.max(aim, Math.min(1, charge / 8));

/** The bow's draw for a charge of `charge` ticks. */
export const drawn = (charge: number) => Math.min(1, charge / CHARGE_TICKS);
