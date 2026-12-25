// Where the marine's shoulder bells stand on a solved pose.
import type { Vec3 } from '../../mesh';
import { JOINT as J, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { bindOf, swing } from '../../skin/pose';
import type { Bend } from './bend';
import { BELL } from './data';
import { pressOf } from './press';

/**
 * The bell on the shoulder `side` (1 the right): the arm's joint, the trunk's turn there (halfway
 * from the chest's to the collarbone's, as the skin over the shoulder is hung) and the bell's bend
 * toward the arm's swing (without the arm's turn about itself, as the skin's).
 */
export const bellAt = (
  { pos, rot }: { pos: Vec3[]; rot: Quat[] },
  side: number,
  build = 0,
  /** The laser rifle in his hands: its butt presses the right bell as it passes (press.ts). */
  rifle = false,
): { t: Vec3; q: Quat; e: Bend } => {
  const [arm, clavicle] = side > 0 ? [J.ARM_R, J.CLAVICLE_R] : [J.ARM_L, J.CLAVICLE_L];
  const [a, b, t] = [rot[J.CHEST], rot[clavicle], pos[arm]];
  const f = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const m = [a[0] + f * b[0], a[1] + f * b[1], a[2] + f * b[2], a[3] + f * b[3]];
  const l = Math.hypot(m[0], m[1], m[2], m[3]);
  const q: Quat = [m[0] / l, m[1] / l, m[2] / l, m[3] / l];
  const back: Quat = [-q[0], -q[1], -q[2], q[3]];
  const r = mul(back, swing(rot, arm, build));
  const s = Math.hypot(r[0], r[1], r[2]);
  // The short way round.
  const k = s > 1e-9 ? (r[3] < 0 ? -1 : 1) / s : 0;
  // Where the joint would be on the chest alone: the skin there goes half of the way.
  const bind = bindOf(build);
  const [u, v] = [bind[J.CHEST], bind[arm]];
  const c = turn(a, [v[0] - u[0], v[1] - u[1], v[2] - u[2]]);
  const o = pos[J.CHEST];
  const h = 0.5 / (build ? BELL.fem : 1);
  const e: Bend = {
    axis: k ? [r[0] * k, r[1] * k, r[2] * k] : [1, 0, 0],
    angle: 2 * Math.atan2(s, Math.abs(r[3])),
    side,
    lag: turn(back, [(o[0] + c[0] - t[0]) * h, (o[1] + c[1] - t[1]) * h, (o[2] + c[2] - t[2]) * h]),
  };
  if (rifle && side > 0) {
    e.press = pressOf({ pos, rot }, { t, q, e }, build);
  }
  return { t, q, e };
};
