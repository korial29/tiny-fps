// Carried by one of Kazehime's updrafts (docs/KAZEHIME.md "Updrafts"): held in the air for seconds, he hangs and
// kicks for his balance, where a jump's pose would freeze. Any other flight is left alone.
import { MODE } from '../../shared/types';
import type { Draft, PlayerState } from '../../shared/types';
import { DRAFT } from '../../shared/boss/kaze/data';
import { drift } from '../ready/life';
import { JOINT as J, axis, mul, slerp } from '../rig';
import { ARMS, BLADE, HANG, TAKES, TURNS, WANDER } from './data/borne';
import { X, Y } from './maths';
import { FK, fk } from './moves';
import type { State } from './state';

let drafts: readonly Draft[] = [];
/** The updrafts that blow, as the last snapshot told them (kaze/state.ts). */
export const loft = (d: readonly Draft[]): void => {
  drafts = d;
};

/** One frame on: taken in the column, let go on the floor or out of the wind. */
export const borneOn = (me: State, p: PlayerState, dt: number): void => {
  if (!drafts.length && !me.borne) {
    return;
  }
  const flies = p.mode === MODE.AIR && !p.down;
  const near = (d: Draft) => {
    const off = Math.hypot(p.x - d.x, p.z - d.z);
    // Let down beside it, he still hangs: a jump there does not.
    return d.t >= DRAFT.wind && (off <= DRAFT.r || (me.borne > 0.2 && off <= DRAFT.glide));
  };
  const on = flies && drafts.some(near);
  me.borne = me.fresh
    ? +on
    : me.borne + (+on - me.borne) * (1 - Math.exp(-dt * (on ? TAKES.on : TAKES.off)));
  if (!on && me.borne < 0.002) {
    me.borne = 0;
  }
};

/** The row of this frame, kept between two. */
const row = new Array<number>(HANG.length).fill(0);
/** Lays the hang over the air's pose, by how much the wind has him. */
export const bornePose = (me: State): void => {
  const w = me.borne;
  if (!w) {
    return;
  }
  const seed = 700 + 31 * me.q.id;
  const quiet = me.q.wield ? BLADE : 1;
  const live = (k: number, [by, hz]: readonly number[]) => by * drift(me.time, seed + k, hz);
  HANG.forEach((v, i) => (row[i] = v + live(i, WANDER[i])));
  row[1] = HANG[1] + quiet * (row[1] - HANG[1]);
  row[2] *= quiet;
  // A knee or an elbow does not bend back.
  for (const i of [4, 6, 8, 10]) {
    row[i] = Math.max(0.1, row[i]);
  }
  const to = fk(row);
  to[J.PELVIS] = mul(axis(Y, quiet * live(20, TURNS.hips)), to[J.PELVIS]);
  to[J.CHEST] = mul(axis(Y, quiet * live(21, TURNS.chest)), to[J.CHEST]);
  [J.FOOT_L, J.FOOT_R].forEach((j, i) => {
    to[j] = mul(to[j], axis(X, live(22 + i, TURNS.foot)));
    to[j + 1] = axis(X, live(24 + i, TURNS.toe));
  });
  const { rot, hips } = me.out;
  for (const j of FK) {
    const arm = j >= J.ARM_L && j <= J.FOREARM_R;
    rot[j] = slerp(rot[j], to[j], arm ? w * (me.q.wield ? 0 : ARMS) : w);
  }
  [row[13], row[0], row[12]].forEach((v, i) => (hips[i] += (v - hips[i]) * w));
};
