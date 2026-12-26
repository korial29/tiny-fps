// The mark on the floor under what is about to strike in the Dreadnought's fight. Plain numbers, nothing allocated
// (rules 4 and 6, docs/PERFORMANCE.md).
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { drawMark } from '../jarl/mark';
import { RIBBON, ribbon } from '../storm/ribbon';
import { strip } from '../storm/shapes';
import { LIFT, STEP, TARGET } from './data';

/** Appends a mark on the floor round (x, y, z), `r` the reach of the blow told, `k` of its time run, `left` seconds before it falls: a disc that fills, a target's four ticks over it; a missile's has a thin `light` over it that sinks. */
export const target = (
  out: Out,
  x: number,
  y: number,
  z: number,
  r: number,
  k: number,
  left: number,
  light: boolean,
  eye: Vec3,
): void => {
  [SPOT.x, SPOT.y, SPOT.z] = [x, y, z];
  drawMark(out, SPOT, k, left, eye, r, false);
  const a = room(out, 5 * RIBBON);
  let w = out.length;
  const h = y + LIFT + 4 * STEP;
  for (let i = 0; i < 4; i++) {
    const [s, c] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
    const [p, q] = [r + TARGET.out, r - TARGET.in];
    w = strip(a, w, x + s * p, h, z + c * p, x + s * q, z + c * q, TARGET.half, TARGET.rgb, eye);
  }
  if (light) {
    const l = TARGET.light;
    const high = y + l.high * (1 - 0.75 * k);
    w = ribbon(a, w, x, y, z, x, high, z, l.half, l.half, l.rgb, l.top, eye);
  }
  out.length = w;
};
/** What drawMark() reads: the yard is level. */
const SPOT = { x: 0, y: 0, z: 0, up: () => 0 };
