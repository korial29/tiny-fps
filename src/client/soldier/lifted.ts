// The right arm raised to a gun's grip, its wrist and elbow within a man's bend.
import { dist, inv } from '../body/constants';
import { reach } from '../body/reach';
import { hinged, rotate } from '../body/wield';
import { poleWithin } from '../body/wrist';
import { frame } from '../gait/maths';
import { holdOf, tiltOf } from '../gun/kinds';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { HIP_POLE, WRIST_BACK } from './data/animate';

/** The pose with the right arm `k` of the way to holding the gun's grip at `grip`, its axes `ax` (aimed(), shouldered()). */
export const lifted = (
  pose: Pose,
  s: ReturnType<typeof solve>,
  [grip, ax]: [Vec3, Vec3[]],
  k: number,
  kind = 0,
  /** The elbow keeps the side it hangs on as the arm starts up, and goes to the hold's with `k`. */
  hung = false,
  /** Where the elbow goes instead, as a way from the arm's line, and how much of the way to it. */
  elbow?: [Vec3, number],
): Pose => {
  const rot = pose.rot.slice();
  const q = { ...pose, rot };
  // The grip's tilt and place in the hand, as the weapon's kind has them (tiltOf(), holdOf()).
  const [tilt, [far, palm]] = [tiltOf(kind), holdOf(kind)];
  const [uh, fh] = [ax[0], ax[2].map((v, i) => v * tilt[1] - ax[1][i] * tilt[0]) as Vec3];
  const wrist = grip.map((v, i) => v - far * fh[i] + palm * uh[i]) as Vec3;
  // The elbow out and down; at the hip (HIP_POLE) up and out over the flak shotgun's stock, and
  // back behind the rocket launcher's grip, so the wrist stays within a man's bend.
  const [back, down] = HIP_POLE[kind] ?? [0, 1];
  const to = wrist.map((v, i) => s.pos[J.HAND_R][i] + (v - s.pos[J.HAND_R][i]) * k) as Vec3;
  let pole: Vec3 = [uh[0] * 0.7 - back * fh[0], -down, uh[2] * 0.7 - back * fh[2]];
  if (hung) {
    const [a, b] = [s.pos[J.ARM_R], s.pos[J.HAND_R]];
    const off = unit(sub(s.pos[J.FOREARM_R], mix(a, b, 0.5)));
    pole = mix(off, pole, k);
  }
  if (elbow) {
    pole = mix(unit(pole), elbow[0], elbow[1]);
  }
  let arm = s;
  if (HIP_POLE[kind]) {
    // At the hip the shoulder moves with a jump's or a stride's swing while the gun keeps its
    // line: the elbow turns about the arm's reach so that the wrist stays within its side bend,
    // and where no turn of it is enough the shoulder draws back or forward, whichever brings the
    // wrist nearer its limit (neither when both fall further short).
    const sh = s.pos[J.ARM_R];
    const [l1, l2] = [dist(sh, s.pos[J.FOREARM_R]), dist(s.pos[J.FOREARM_R], s.pos[J.HAND_R])];
    const [p0, short] = poleWithin(sh, to, uh, fh, pole, l1, l2);
    pole = p0;
    if (short > 0) {
      // The shoulder turns on the collarbone about its upright: both ways tried where it goes.
      const c = J.CLAVICLE_R;
      const up = turn(s.rot[c], [0, 1, 0]);
      const draw = Math.min(WRIST_BACK[0] * short, WRIST_BACK[1]);
      let [best, way] = [short, 0];
      for (const sd of [-1, 1]) {
        const at = add(s.pos[c], rotate(sub(sh, s.pos[c]), mix([0, 0, 0], up, sd * draw)));
        const [p1, s1] = poleWithin(at, to, uh, fh, p0, l1, l2);
        if (s1 < best) {
          [best, way, pole] = [s1, sd, p1];
        }
      }
      if (way) {
        // The arm carried round with it, as solve() would have it, for reach().
        const w = axis(up, way * draw);
        rot[c] = mul(rot[c], axis([0, 1, 0], way * draw));
        arm = { pos: s.pos.slice(), rot: s.rot.slice() };
        for (const j of [c, J.ARM_R, J.FOREARM_R, J.HAND_R]) {
          arm.rot[j] = mul(w, s.rot[j]);
          arm.pos[j] = add(s.pos[c], turn(w, sub(s.pos[j], s.pos[c])));
        }
      }
    }
  }
  reach(q, arm, J.ARM_R, to, pole);
  // Laid on its bend: from an arm swung the other way (a jump's), reach() leaves it wrung.
  hinged(q, J.ARM_R, pole);
  rot[J.HAND_R] = slerp(rot[J.HAND_R], mul(inv(solve(q).rot[J.FOREARM_R]), frame(uh, fh)), k);
  return q;
};
