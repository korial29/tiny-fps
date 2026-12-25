// What the Jarl throws off as he rises in his rage (docs/JARL.md): the two halves of his axe, broken
// over his thigh, and his war mask. In his fists first, then flying, then lying there. Drawn only.
import { drift } from '../../dictator/acts/life';
import type { Vec3 } from '../../mesh';
import { add } from '../../mesh';
import { JOINT as J, axis, mul, turn } from '../../rig';
import type { solve } from '../../rig';
import { flown, level } from '../../boss/debris';
import type { Debris } from '../../boss/debris';
import { along } from '../../shape/vec';
import { fist } from '../stand';
import { RISING, SHED } from './data';

/** A piece off him: what it is (draw.ts). */
export interface Shed extends Debris {
  key: 'butt' | 'head' | 'mask';
}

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

/** They fly on `dt` seconds, bounce once, and lie till they sink; settled, the haft comes down level. */
export const shedOn = (pieces: Shed[], dt: number): void =>
  flown(pieces, dt, SHED, (q, s) => level(q, turn(q, [0, 0, 1]), s));
