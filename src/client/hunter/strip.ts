// The strips under the Hunter's belt: each hangs on a hinge and swings out of his thighs' way.
import { STRIDE, add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { HUNTER_REST } from './rest';
import { STRIP_CLEAR, STRIP_STEP, STRIP_MOST } from './data/animation';

/**
 * A strip under the belt, hung on a hinge at the middle of its top edge: its number, the hinge
 * from the pelvis at rest, the hinge's axis (about which a positive turn swings the strip out of
 * the body) and where its foot hangs from the hinge.
 */
export interface HunterStrip {
  i: number;
  at: Vec3;
  axis: Vec3;
  end: Vec3;
}
/**
 * The hinge of the strip `i` whose vertices are `v`, in model space: over the strip's middle, at
 * its top, the strip's line straight down from it to its foot.
 */
export const hingeOf = (i: number, v: number[]): HunterStrip => {
  let [x, z, top, foot] = [0, 0, -Infinity, Infinity];
  for (let k = 0; k < v.length; k += STRIDE) {
    x += (v[k] * STRIDE) / v.length;
    z += (v[k + 2] * STRIDE) / v.length;
    top = Math.max(top, v[k + 1]);
    foot = Math.min(foot, v[k + 1]);
  }
  // Out of the body: level, away from its axis. A turn about the hinge's axis, level and square
  // to it, swings the strip's foot that way.
  const [ox, , oz] = unit([x, 0, z]);
  return {
    i,
    at: sub([x, top, z], HUNTER_REST[J.PELVIS]),
    axis: [-oz, 0, ox],
    end: [0, foot - top, 0],
  };
};
/**
 * Where a strip under the belt hangs on a posed Hunter (the user, 2026-11-25: strips that follow
 * the thighs): its hinge and its turn, the pelvis at `pelvis` turned by `q` and his joints at
 * `joints` (hunterPose()). It hangs as it is modelled unless a thigh comes within STRIP_CLEAR of
 * its line: then it swings out about its hinge, by the least turn that clears both thighs. One
 * turn a strip, its vertices placed as a rigid piece's are: none is worked out here.
 */
export const stripSwing = (
  strip: HunterStrip,
  pelvis: Vec3,
  q: Quat,
  joints: Vec3[],
): [Vec3, Quat] => {
  const hinge = add(pelvis, turn(q, strip.at));
  /** Whether the strip swung out by `phi` is clear of both thighs. */
  const clear = (phi: number) => {
    const d = turn(q, turn(axis(strip.axis, phi), strip.end));
    for (const f of [0.4, 0.7, 1]) {
      for (const hip of [J.THIGH_L, J.THIGH_R]) {
        const [a, b] = [joints[hip], joints[hip + 1]];
        const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const [px, py, pz] = [
          hinge[0] + d[0] * f - a[0],
          hinge[1] + d[1] * f - a[1],
          hinge[2] + d[2] * f - a[2],
        ];
        const t = Math.min(
          1,
          Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)),
        );
        if (Math.hypot(px - bx * t, py - by * t, pz - bz * t) < STRIP_CLEAR) {
          return false;
        }
      }
    }
    return true;
  };
  let [lo, hi] = [0, 0];
  if (!clear(0)) {
    hi = STRIP_STEP;
    while (hi < STRIP_MOST && !clear(hi)) {
      hi += STRIP_STEP;
    }
    lo = hi - STRIP_STEP;
    for (let n = 0; n < 3; n++) {
      const mid = (lo + hi) / 2;
      if (clear(mid)) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
  }
  return [hinge, mul(q, axis(strip.axis, hi))];
};
