// What the Jarl throws off as he rises in his rage (docs/JARL.md): the two halves of his axe, broken
// over his thigh, and his war mask. In his fists first, then flying, then lying there. Drawn only.
import { drift } from '../../dictator/acts/life';
import type { Vec3 } from '../../mesh';
import { add } from '../../mesh';
import { JOINT as J, axis, mul, turn } from '../../rig';
import type { Quat, solve } from '../../rig';
import { fist } from '../stand';
import { RISING, SHED } from './data';

/** A piece off him: what it is (draw.ts), where, how it is turned, its speeds; `t`: seconds since it was let go, none while he holds it. */
export interface Shed {
  key: 'butt' | 'head' | 'mask';
  at: Vec3;
  rot: Quat;
  v: Vec3;
  spin: Vec3;
  t?: number;
  floor: number;
}

const along = (a: Vec3, d: Vec3, k: number) => a.map((v, i) => v + d[i] * k) as Vec3;

/** The pieces `pieces` as the rise is at `u` (RISING), his bones `s`, the floor at `floor`. */
export const shed = (
  pieces: Shed[],
  u: number,
  s: ReturnType<typeof solve>,
  floor: number,
): void => {
  const R = RISING;
  const need = [
    ['butt', J.HAND_R, R.snapped, R.torn + 0.05],
    ['head', J.HAND_L, R.snapped, R.torn + 0.05],
    ['mask', J.HAND_R, R.clutched + 0.03, R.ripped - 0.03],
  ] as const;
  for (const [key, j, from, till] of need) {
    if (u < from) {
      continue;
    }
    let o = pieces.find(x => x.key === key);
    if (!o) {
      o = { key, at: [0, 0, 0], rot: [0, 0, 0, 1], v: [0, 0, 0], spin: [0, 0, 0], floor };
      pieces.push(o);
    }
    if (o.t !== undefined) {
      continue;
    }
    const q = s.rot[j];
    // The haft runs through each fist from thumb to little finger; the mask hangs from the fingers.
    o.rot = key === 'mask' ? mul(q, axis([1, 0, 0], SHED.mask[1])) : q;
    const grip = add(s.pos[j], turn(q, fist(j === J.HAND_R ? 0 : 1)));
    o.at = key === 'mask' ? along(grip, turn(q, [0, -1, 0]), SHED.mask[0]) : grip;
    if (u >= till) {
      const [out, up] = SHED[key === 'mask' ? 'flung' : 'cast'];
      const side = turn(s.rot[J.PELVIS], [j === J.HAND_R ? 1 : -1, 0, 0]);
      const back = turn(s.rot[J.PELVIS], [0, 0, 1]);
      o.v = add(along([0, up, 0], side, out), back.map(v => v * 0.35 * out) as Vec3);
      const n = pieces.indexOf(o);
      o.spin = [0, 1, 2].map(i => SHED.spin * (0.7 + 0.5 * drift(i + 5 * n, 190, 1.3))) as Vec3;
      o.t = 0;
    }
  }
};

/** They fly on `dt` seconds, bounce once, and lie till they sink. */
export const shedOn = (pieces: Shed[], dt: number): void => {
  for (let i = pieces.length - 1; i >= 0; i--) {
    const o = pieces[i];
    if (o.t === undefined) {
      continue;
    }
    o.t += dt;
    if (o.t > SHED.lies) {
      o.at = [o.at[0], o.at[1] - dt * 0.15, o.at[2]];
      if (o.t > SHED.lies + 3) {
        pieces.splice(i, 1);
      }
      continue;
    }
    const low = o.floor + SHED.thick;
    const v: Vec3 = [o.v[0], o.v[1] - 9.8 * dt, o.v[2]];
    let at = along(o.at, v, dt);
    if (at[1] < low) {
      at = [at[0], low, at[2]];
      const dead = Math.abs(v[1]) < 1.2;
      o.v = dead ? [0, 0, 0] : [v[0] * 0.45, -v[1] * 0.28, v[2] * 0.45];
      o.spin = dead ? [0, 0, 0] : (o.spin.map(w => w * 0.4) as Vec3);
    } else {
      o.v = v;
    }
    o.at = at;
    const w = Math.hypot(...o.spin);
    if (w > 0.01) {
      o.rot = mul(axis(o.spin.map(x => x / w) as Vec3, w * dt), o.rot);
    } else if (o.v[1] === 0) {
      // Settled flat: the haft comes down level.
      o.rot = laid(o.rot, dt);
    }
  }
};

/** `q` turned, `dt` seconds on, so that its long axis (z) comes down level. */
const laid = (q: Quat, dt: number): Quat => {
  const z = turn(q, [0, 0, 1]);
  const up = Math.asin(Math.max(-1, Math.min(1, z[1])));
  if (Math.abs(up) < 0.02) {
    return q;
  }
  const n = Math.hypot(z[0], z[2]) || 1;
  return mul(axis([-z[2] / n, 0, z[0] / n], -up * Math.min(1, dt * 12)), q);
};
