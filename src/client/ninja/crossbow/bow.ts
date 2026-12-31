// The crossbow's bow: the riser at the nose, its two swept leaves a side, the cams between their tips,
// the cables; and the string, apart, which moves (swap/string.ts).
import { bezier } from '../../gun/flak/shape';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { mirrorX } from '../../shape/mirror';
import type { Paint } from '../../shape/sweep';
import { SATIN, SATIN_ALONG } from '../glsl';
import {
  AXLE,
  AXLE_R,
  BOLT_Y,
  BRIGHT,
  CABLES,
  CABLE_R,
  CABLE_Y,
  CAM_AT,
  DARK,
  FINE,
  HEAD,
  HEAD_AT,
  LEAF_HIGH,
  LEAF_THICK,
  LEAVES,
  LIMB,
  NOCK_F,
  PRONG,
  REST_F,
  RISER,
  RISER_INK,
  STRING,
  STRING_R,
  STRING_Y,
  SWEEP,
  WHEELS,
  WORN,
} from './data';
import { UPWARD, at, block, cord, drum, forged, polished, strap, turned } from './kit';

/** The leaves' dark satin steel (ninja/glsl.ts), brushed along them, lighter over their top edge. */
const satin: Paint = (p, n) => {
  const k = LIMB * (1 + 0.7 * Math.max(n[1], 0));
  return [k, k + p[1], SATIN, k - SATIN_ALONG * p[0]];
};

/** One side's leaves, cam, axle and head: the right. */
const wing = (lod: Lod) => {
  const out: number[] = [];
  const plan = bezier(SWEEP as number[][], FINE.limb[lod]);
  const z = plan.length - 1;
  const mix = ([a, b]: number[], i: number) => a + (b - a) * (i / z);
  for (const leaf of LEAVES) {
    strap(
      out,
      plan.map(([x, f], i) => at(x, mix(leaf, i), f)),
      [0, 1, 0],
      i => [mix(LEAF_HIGH, i), mix(LEAF_THICK, i)],
      satin,
      !!lod,
    );
  }
  const [x, f] = CAM_AT;
  for (const w of lod ? WHEELS : WHEELS.slice(0, 1)) {
    drum(out, at(x, 0, f), UPWARD, w, FINE.wheel[lod], polished(WORN));
  }
  if (lod) {
    drum(out, at(x, 0, f), UPWARD, [...AXLE, AXLE_R], FINE.small[0], forged(DARK));
    turned(
      out,
      [...HEAD, [0, HEAD[1][1]]],
      FINE.small[lod],
      polished(BRIGHT),
      at(HEAD_AT[0], 0, HEAD_AT[1]),
      UPWARD,
    );
    block(out, 0, PRONG, forged(RISER_INK));
  }
  return out;
};

const line = (out: number[], a: Vec3, b: Vec3, r: number) => cord(out, [a, b], r, 3, STRING);

/** The bow but its string, which moves. */
export const bow = (out: number[], lod: Lod) => {
  block(out, lod, RISER, forged(RISER_INK));
  const right = wing(lod);
  for (const v of [right, mirrorX(right)]) {
    for (const c of v) {
      out.push(c);
    }
  }
  const [x, f] = CAM_AT;
  for (const s of [-1, 1]) {
    for (const y of lod > 1 ? AXLE : []) {
      // The yokes: from the axle's ends to where they meet on the cables.
      line(out, at(s * x, y, f), at(s * (x - 0.075), CABLE_Y, CABLES[0]), CABLE_R);
    }
  }
  for (const c of lod ? CABLES : CABLES.slice(0, 1)) {
    line(out, at(-x, CABLE_Y, c), at(x, CABLE_Y, c), CABLE_R);
  }
};

/**
 * The string drawn `back` of the way: 1 at the lock, off the back of each small wheel to the bolt's
 * tail; 0 at rest, off their front, straight across; a little less past it.
 */
export const string = (out: number[], back: number) => {
  const [x, f] = CAM_AT;
  const nock = REST_F + (NOCK_F - REST_F) * back;
  for (const s of [-1, 1]) {
    line(
      out,
      at(s * (x + 0.004 * back), STRING_Y, f + WHEELS[1][2] * (1 - back)),
      at(0, BOLT_Y, nock),
      STRING_R,
    );
  }
};
