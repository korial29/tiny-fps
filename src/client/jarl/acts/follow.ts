// How his arms get from one frame to the next (body.ts): a joint goes where its stance asks, but when
// what is asked jumps (an elbow that could go either way changes its mind, a haft that turns end over
// end between two stances), it goes on as it was going and comes round to it. A blow is as fast as asked.
import { axis, mul } from '../../rig';
import type { Quat } from '../../rig';
import type { Vec3 } from '../../mesh';
import { inv } from '../../body/constants';
import { FOLLOW } from './data';

/** The rotation vector of `q`, the short way round (radians). */
const logOf = (q: Quat): Vec3 => {
  const k = q[3] < 0 ? -1 : 1;
  const s = Math.hypot(q[0], q[1], q[2]);
  const a = s < 1e-9 ? 2 : (2 * Math.atan2(s, k * q[3])) / s;
  return [q[0] * a * k, q[1] * a * k, q[2] * a * k];
};
const expOf = (w: Vec3): Quat => {
  const a = Math.hypot(...w);
  return a < 1e-9 ? [0, 0, 0, 1] : axis(w.map(v => v / a) as Vec3, a);
};

/** What one joint keeps: where it was, how fast it went (radians a second), how far it still is from what is asked. */
export interface Turning {
  q: Quat;
  w: Vec3;
  off: Vec3;
}

/** `v`, no longer than `most`. */
const short = (v: Vec3, most: number): Vec3 => {
  const n = Math.hypot(...v);
  return n > most ? (v.map(x => (x * most) / n) as Vec3) : v;
};

/** How far apart two turns are, radians. */
export const between = (a: Quat, b: Quat): number => Math.hypot(...logOf(mul(a, inv(b))));

/** `w`, a little past where the joint goes, stopped at `within`, where it does; far past it, on its way round, let be. */
export const stopped = (w: Turning, within: Quat): Turning => {
  const back = logOf(mul(within, inv(w.q)));
  const far = Math.hypot(...back);
  const k = Math.min(1, Math.max(0, 2 - far / FOLLOW.near));
  return k ? { ...w, q: mul(expOf(back.map(v => v * k) as Vec3), w.q) } : w;
};

/** The turn to pose, `dt` seconds after `was`, when `asked` is asked; `jolt`: how hard it may change its speed. */
export const followed = (
  was: Turning | undefined,
  asked: Quat,
  dt: number,
  jolt: number = FOLLOW.jolt,
): Turning => {
  if (!was || !(dt < Infinity)) {
    return { q: asked, w: [0, 0, 0], off: [0, 0, 0] };
  }
  if (dt <= 0) {
    return was;
  }
  const left = was.off.map(v => v * Math.exp(-FOLLOW.back * dt)) as Vec3;
  const on = mul(expOf(was.w.map(v => v * dt) as Vec3), was.q);
  const late = logOf(mul(mul(expOf(left), asked), inv(on)));
  const most = jolt * dt * dt;
  const q =
    Math.hypot(...late) > most ? mul(expOf(short(late, most)), on) : mul(expOf(left), asked);
  return {
    q,
    w: logOf(mul(q, inv(was.q))).map(v => v / dt) as Vec3,
    off: Math.hypot(...late) > most ? logOf(mul(q, inv(asked))) : left,
  };
};
