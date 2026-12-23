// The xeno coiled to spring as it stands (the user, 2026-12-21; upright since 2026-12-08 before
// it): over its prowl (soldier/prowl.ts), its back hunched, its claws open, its tail lashing.
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Pose } from '../rig';
import { X, Y, Z } from '../gait/maths';
import { balanceOf } from '../gait/stagger';
import type { Runner } from '../soldier/types';
import type { Lash } from '../xeno/tail';
import { CLAWS, COIL, LAG, LIVE, TAIL_READY, XENO } from './data';
import { tightness } from './gun';
import { drift, dwell, jolting, paced, settling } from './life';
import { RIDE } from '../gait/data/deck';
import { seedOf } from './trunk';

/** The prowl `pose` coiled, as much as the runner stands ready. */
export const coil = (pose: Pose, r: Runner): Pose => {
  const w = tightness(r);
  const st = r.gait.stance;
  if (!st || w < 0.002) {
    return pose;
  }
  const rot = pose.rot.slice();
  const [t, id] = [paced(r.t, r.gait.stance), seedOf(r.p.id)];
  const aboard = r.gait.aboard;
  COIL.bends.forEach((v, i) => {
    const live = 0.04 * drift(t - 0.09 * i, id + 90 + 3 * i, 1.5 + 0.23 * i);
    // On a barge's deck the chop's jolts go up its hunched back, one bend after the other.
    const jolt = aboard * RIDE.jolt.hunch * jolting(r.t - 0.06 * i, id + 70, RIDE.chop);
    rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, w * (v + live + (i % 2 ? -jolt : jolt))));
  });
  // Thrown by a bump over its wide feet, its sole comes up on its edge before the ankle is wrung.
  const thrown = Math.min(1, balanceOf(r.gait.stagger));
  if (thrown > 0) {
    // The foot on the side it is thrown to takes the weight.
    const { r: side } = r.gait.stagger;
    const j = side > 0 ? J.FOOT_R : J.FOOT_L;
    rot[j] = mul(axis(Z, COIL.edge * thrown * side), rot[j]);
  }
  for (const n of [0, 1]) {
    const s = n ? 1 : -1;
    const seed = id + 110 + 10 * n;
    const a = n ? J.ARM_R : J.ARM_L;
    const [lift, out, inward, bend] = st.arms[n];
    const down = settling(t - LAG.arms - 0.07 * n, id);
    const live = (i: number, k: 'arm' | 'elbow' | 'wrist') =>
      1.4 * LIVE[k][0] * drift(t, seed + i, LIVE[k][1]);
    const up = mul(
      mul(axis(Z, s * (out + live(0, 'arm'))), axis(X, lift + live(1, 'arm') - 0.12 * down)),
      axis(Y, s * (inward + live(2, 'arm'))),
    );
    rot[a] = slerp(rot[a], up, w);
    rot[a + 1] = slerp(rot[a + 1], axis(X, bend + live(3, 'elbow') + 0.15 * down), w);
    rot[a + 2] = slerp(rot[a + 2], axis(X, COIL.wrist + live(4, 'wrist')), w);
  }
  return { ...pose, rot };
};

/** How far the heel of joint `foot` works up and down over its ball at rest, radians. */
export const tipping = (t: number, id: number, foot: number): number =>
  COIL.heel[0] * drift(paced(t, XENO), seedOf(id) + 140 + foot, COIL.heel[1]) -
  COIL.heel[2] * settling(paced(t, XENO), seedOf(id));

/** How closed the claws of hand `n` (0 left, 1 right) are at rest, working on their own, shut now and then. */
export const working = (r: Runner, n: number): number => {
  const s = seedOf(r.p.id) + 130 + 5 * n;
  const flex = Math.max(0, dwell(paced(r.t, r.gait.stance), s, 2.3 + 0.7 * n, 0.3));
  return (
    CLAWS.open +
    CLAWS.work * drift(paced(r.t, r.gait.stance), s + 1, CLAWS.pace) +
    CLAWS.flex * flex * flex
  );
};

/** The tail's pose `hang` (lashOf()), whipping from side to side at no even beat as it stands ready. */
export const restless = (hang: Lash, r: Runner): Lash => {
  const w = tightness(r);
  if (w < 0.002) {
    return hang;
  }
  const [t, s] = [paced(r.t, r.gait.stance), seedOf(r.p.id) + 150];
  const { side, every, go, twitch, arch, lean, rise } = TAIL_READY;
  const over = dwell(t, s, every, go);
  return [
    hang[0] + w * (arch + 0.1 * drift(t, s + 1, 0.9)),
    hang[1] + w * (side * over + twitch * drift(t, s + 2, 2.3)),
    hang[2] + w * lean * dwell(t - 0.12, s, every, go),
    hang[3],
    hang[4],
    hang[5] + w * rise * (0.6 + 0.4 * drift(t, s + 3, 0.7)),
    (hang[6] ?? 0) + w * 0.35 * drift(t, s + 4, 1.3),
    hang[7],
    hang[8],
  ];
};
