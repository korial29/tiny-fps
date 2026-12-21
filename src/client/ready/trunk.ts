// The combat-ready stance over the gait's pose, standing still: the hips' weight and turn, the
// trunk, the search of the head and the arms of one with no weapon in both hands (gait/build.ts).
import { JOINT as J, axis, mul, slerp } from '../rig';
import type { Quat } from '../rig';
import { TAU, X, Y, Z } from '../gait/maths';
import type { State } from '../gait/state';
import { GLANCE, LAG, LIVE } from './data';
import type { Stance } from './data';
import { drift, dwell, paced, settling } from './life';

/** What the stance does to the hips and the head this frame, rewritten by poised(). */
export const POISE = { w: 0, x: 0, z: 0, drop: 0, air: 0, turn: 0, tilt: 0, nod: 0 };

/** How far the pelvis drops on the side the weight has left, radians a metre of the sway. */
const SAG = 1.4;

/** The seed of a player's own life. */
export const seedOf = (id: number): number => id * 7;

/** How much of LIVE goes through the runner being posed (Stance.nerve). */
let nerve = 1;
const live = (t: number, seed: number, k: keyof typeof LIVE): number =>
  nerve * LIVE[k][0] * drift(t, seed, LIVE[k][1]);

/**
 * The runner's stance at its clock, into POISE. It goes at its spring's own pace, not with the
 * gait's gate (0.1 s): his hips would jump on a set-off (issue #810). A bump's stagger is laid over it.
 */
export const poised = (me: State): typeof POISE => {
  const st = me.stance;
  const w = st ? me.sp[me.READY] : 0;
  POISE.w = w;
  if (!st || w < 0.002) {
    POISE.w = POISE.x = POISE.z = POISE.drop = POISE.air = POISE.turn = POISE.tilt = POISE.nod = 0;
    return POISE;
  }
  const [t, s] = [paced(me.time), seedOf(me.q.id)];
  nerve = st.nerve;
  const on = dwell(t, s + 1, st.dwell, st.go);
  const down = settling(t, s);
  POISE.x = w * (st.sway[0] * on + 0.022 * nerve * drift(t, s + 2, 2.7) - 0.016 * on * down);
  POISE.z =
    w *
    (st.sway[1] * (dwell(t, s + 3, st.dwell * 1.37, st.go) - 0.5 * down) +
      0.016 * nerve * drift(t, s + 18, 2.4));
  // Lower as the weight goes over from one leg to the other, and dropped into them by a settle.
  POISE.drop = w * st.settle * (down + 0.45 * (1 - on * on) + 0.4 * nerve * drift(t, s + 4, 2.3));
  // Breaths of no even length.
  const br = TAU * (st.hz * t + 0.13 * drift(t, s + 5, 0.31));
  POISE.air = st.breath * (Math.sin(br) + 0.4 * Math.sin(2 * br) + 0.45 * drift(t, s + 19, 2.9));
  POISE.turn = w * (st.scan * dwell(t, s + 6, st.look, GLANCE) + 0.05 * drift(t, s + 7, 1.9));
  POISE.tilt = w * (st.tilt * dwell(t - 0.1, s + 8, st.look * 1.71, 1.6 * GLANCE));
  POISE.nod = w * (0.05 * drift(t, s + 9, 1.8) - 0.06 * down);
  return POISE;
};

/** How far the chest follows the head's search. */
const following = (t: number, s: number, st: Stance): number =>
  st.follow * st.scan * dwell(t - LAG.follow, s + 6, st.look, GLANCE * 2);

/** The pelvis of the stance over the gait's, before a stagger throws it and the legs are set under it. */
export const readyHips = (me: State, rot: Quat[], w: number, st: Stance): void => {
  const [t, s] = [paced(me.time), seedOf(me.q.id)];
  const on = dwell(t, s + 1, st.dwell, st.go);
  const yaw = st.turn + 0.2 * following(t, s, st) + live(t, s + 10, 'pelvis');
  const roll = SAG * st.sway[0] * on + 0.5 * live(t, s + 11, 'pelvis');
  rot[J.PELVIS] = mul(axis(Y, w * yaw), mul(rot[J.PELVIS], axis(Z, w * roll)));
};

/** The trunk of the stance over the pose, once the gait has set it. */
export const readyTrunk = (me: State, rot: Quat[], w: number, st: Stance): void => {
  const [t, s] = [paced(me.time), seedOf(me.q.id)];
  const late = dwell(t - LAG.chest, s + 1, st.dwell, st.go);
  const down = settling(t - LAG.chest, s);
  const follow = following(t, s, st);
  const sag = SAG * st.sway[0];
  rot[J.SPINE] = mul(
    axis(Y, w * (0.45 * st.back + 0.3 * follow + live(t, s + 12, 'spine'))),
    mul(
      rot[J.SPINE],
      mul(
        axis(Z, w * (0.6 * live(t, s + 13, 'spine') - 0.7 * sag * late)),
        axis(X, w * (live(t, s + 14, 'spine') - 0.06 * down)),
      ),
    ),
  );
  rot[J.CHEST] = mul(
    axis(Y, w * (0.55 * st.back + 0.5 * follow + live(t, s + 15, 'chest'))),
    mul(
      rot[J.CHEST],
      mul(
        axis(Z, w * (0.6 * live(t, s + 16, 'chest') - 0.3 * sag * late)),
        axis(X, w * (live(t, s + 17, 'chest') - 0.07 * down)),
      ),
    ),
  );
};

/** The arms' life, each on its own waves; the guard of one with nothing, or a pistol, in his hands, as much as `free`. */
export const readyArms = (me: State, rot: Quat[], w: number, st: Stance, free: number): void => {
  const [t, id] = [paced(me.time), seedOf(me.q.id)];
  for (const n of [0, 1]) {
    const s = n ? 1 : -1;
    const seed = id + 20 + 10 * n;
    const c = n ? J.CLAVICLE_R : J.CLAVICLE_L;
    const down = settling(t - LAG.arms - 0.05 * n, id);
    rot[c] = mul(
      rot[c],
      mul(
        axis(Y, w * s * live(t, seed, 'shoulder')),
        axis(Z, w * s * (live(t, seed + 1, 'shoulder') + 0.05 * down)),
      ),
    );
    if (free > 0.002) {
      const [lift, out, inward, bend] = st.arms[n];
      const [a, f, h] = [c + 1, c + 2, c + 3];
      const up = mul(
        mul(
          axis(Z, s * (out + live(t, seed + 2, 'arm'))),
          axis(X, lift + live(t, seed + 3, 'arm') - 0.08 * down),
        ),
        axis(Y, s * (inward + live(t, seed + 4, 'arm'))),
      );
      rot[a] = slerp(rot[a], up, free);
      rot[f] = slerp(rot[f], axis(X, bend + live(t, seed + 5, 'elbow') + 0.1 * down), free);
      rot[h] = slerp(rot[h], axis(X, 0.1 + live(t, seed + 6, 'wrist')), free);
    }
  }
};

/** The neck's own life, which the head takes back: it carries the head, and does not turn as one piece with it. */
export const readyNeck = (me: State, rot: Quat[], w: number): void => {
  const [t, s] = [paced(me.time), seedOf(me.q.id)];
  rot[J.NECK] = mul(
    rot[J.NECK],
    mul(axis(X, w * live(t, s + 40, 'neck')), axis(Y, w * live(t, s + 41, 'neck'))),
  );
};
