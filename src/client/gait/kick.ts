// The wall jump's push (clip/kick.ts): the hand on the wall's side flat on the wall, pressing, its
// arm straightening as the body flies off and pointing at the wall once it no longer reaches, then
// back to the flight's arms. Laid over the third-person jump (leap.ts) before the landings', and
// read by the first-person arms (body/pose-hands.ts). Visual only.
import { FINGERS_UP, HOLD, KNUCKLE, PALM_REACH, PALM_TP, PALM_TRAIL } from '../clip/kick';
import { inv } from '../body/constants';
import { reach } from '../body/reach';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, slerp, solve } from '../rig';
import { span } from '../shape/ease';
import { ease, frame } from './maths';
import { pushOf } from './push';
import type { Leap } from './leap';
import type { State } from './state';

/**
 * The pushing hand: its wrist's place and its turn, flat on the wall. `sh` the shoulder, `arm` the
 * arm's length, `ahead` the heading, `from` the hand's place before the push (put on the
 * wall's face), `trail` how it goes back and down as the wall gets further
 * (PALM_TRAIL), `pin` a point of the wall it holds to by `pinned`. Out of reach, the arm straight toward it.
 */
export const pushAt = (
  l: Readonly<Leap>,
  sh: Vec3,
  arm: number,
  ahead: Vec3,
  from: Vec3,
  trail: readonly number[] = PALM_TRAIL,
  pin?: Vec3,
  pinned = 0,
): [Vec3, Vec3, Vec3] => {
  const [nx, nz] = l.n;
  // Along the wall the way the body heads.
  const sg = Math.sign(ahead[0] * -nz + ahead[2] * nx) || 1;
  const [tx, tz] = [-nz * sg, nx * sg];
  const face = l.face - KNUCKLE;
  // The further the wall, the lower and further back the hand that pushed it: the arm trails.
  const past = Math.max(0, face - sh[0] * nx - sh[2] * nz - arm * PALM_REACH * 0.6);
  const by = face - from[0] * nx - from[2] * nz;
  const to: Vec3 = [
    from[0] + nx * by - tx * trail[0] * past,
    from[1] - trail[1] * past,
    from[2] + nz * by - tz * trail[0] * past,
  ];
  if (pin) {
    for (let i = 0; i < 3; i++) {
      to[i] += (pin[i] - to[i]) * pinned;
    }
  }
  const v: Vec3 = [to[0] - sh[0], to[1] - sh[1], to[2] - sh[2]];
  const d = Math.hypot(...v);
  const most = arm * PALM_REACH;
  const wrist: Vec3 =
    d > most
      ? [sh[0] + (v[0] * most) / d, sh[1] + (v[1] * most) / d, sh[2] + (v[2] * most) / d]
      : to;
  // The palm faces the wall: -x for the right hand, +x for the left; the fingers ahead and up.
  return [wrist, [-l.wall * nx, 0, -l.wall * nz], unit([tx, FINGERS_UP, tz])];
};

/**
 * Lays the wall-side hand's push on the third-person pose. A gun is put away through it, as
 * through the wall-run (body/motion.ts stowed(), soldier/animate.ts).
 */
export const kickPush = (me: State) => {
  const l = me.leap;
  const k = pushOf(l);
  if (k < 0.002) {
    return;
  }
  const q = me.out;
  const arm = l.wall > 0 ? J.ARM_R : J.ARM_L;
  const s = solve(q);
  const len = Math.hypot(...me.REST[J.FOREARM_R]) + Math.hypot(...me.REST[J.HAND_R]);
  const ahead: Vec3 = [-Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
  const sh = s.pos[arm];
  const from: Vec3 = [
    sh[0] + ahead[0] * PALM_TP[0],
    sh[1] - PALM_TP[1],
    sh[2] + ahead[2] * PALM_TP[0],
  ];
  // The first frame pins the hand where it meets the wall, in the world: the arm straightens
  // toward that point as the body flies off it, then lets go of it (HOLD).
  if (!l.pinned) {
    l.pin = pushAt(l, sh, Infinity, ahead, from)[0];
    l.pinned = true;
  }
  const t = l.cue.t;
  const pinned = 1 - ease(span(t, HOLD, 2 * HOLD));
  const [wrist, x, d] = pushAt(l, sh, len, ahead, from, PALM_TRAIL, l.pin, pinned);
  const own = q.rot[arm + 2];
  const hand = s.pos[arm + 2];
  // The elbow out and back, away from the wall it presses on.
  const pole: Vec3 = [-l.n[0] - ahead[0] * 0.5, -0.4, -l.n[1] - ahead[2] * 0.5];
  reach(
    q,
    s,
    arm,
    [
      hand[0] + (wrist[0] - hand[0]) * k,
      hand[1] + (wrist[1] - hand[1]) * k,
      hand[2] + (wrist[2] - hand[2]) * k,
    ],
    pole,
  );
  const fore = solve(q).rot[arm + 1];
  q.rot[arm + 2] = slerp(own, mul(inv(fore), frame(x, d)), k);
};
