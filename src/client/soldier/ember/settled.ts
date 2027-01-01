// Whether a dead body lies still on the ground (burns.ts waits for it). No DOM.
import type { Vec3 } from '../../mesh';
import { JOINT as J, JOINTS } from '../../rig';
import type { Runner } from '../types';
import { SETTLED } from './data';

const TRUNK: readonly number[] = [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD];

/** How far apart in height the trunk's joints of `x` are, those of `off` left out, and the highest of them. */
const spread = (x: readonly Vec3[], off?: readonly boolean[]): [number, number] => {
  let [lo, hi] = [Infinity, -Infinity];
  for (const j of TRUNK) {
    if (!off?.[j]) {
      lo = Math.min(lo, x[j][1]);
      hi = Math.max(hi, x[j][1]);
    }
  }
  return [hi - lo, hi];
};

/**
 * Whether the body of `r` lies on the ground, its joints nearly still: by its ragdoll, which knows
 * what it rests on; else (a xeno's keyed fall, a staged death) by its skeleton as last drawn, `dt`
 * seconds after the one before.
 */
export const settled = (r: Runner, dt: number): boolean => {
  const { FLAT, LOW, TRUNK: slow, LIMBS } = SETTLED;
  const rag = r.limp?.rag;
  const x = rag?.x ?? r.s?.pos;
  if (!x) {
    return false;
  }
  const [span, top] = spread(x, rag?.off);
  if (span > FLAT || (rag ? !rag.laid : top > r.p.y + LOW)) {
    return false;
  }
  const was = r.prev?.pos;
  for (let j = 0; j < JOINTS; j++) {
    if (rag?.off[j]) {
      continue;
    }
    const v = rag
      ? Math.hypot(rag.v[j][0], rag.v[j][1], rag.v[j][2])
      : was && dt > 0
        ? Math.hypot(x[j][0] - was[j][0], x[j][1] - was[j][1], x[j][2] - was[j][2]) / dt
        : 0;
    if (v > (TRUNK.includes(j) ? slow : LIMBS)) {
      return false;
    }
  }
  return true;
};
