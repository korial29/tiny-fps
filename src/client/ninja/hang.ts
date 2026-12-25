// Where the ninja's shoulder pads stand on a solved pose: bent from the collarbone to the arm as the
// marine's bells (armor/bell/), hung as HANG says, and moved off an arm raised past the shoulder.
import type { Bend } from '../armor/bell/bend';
import { hungAt } from '../armor/bell/pose';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { ease, span } from '../shape/ease';
import { HANG, HERS, RAISED } from './data/pads';

/** Her pads' size against his. */
export const SMALL = 0.9;

/** The pad on the shoulder `side` (1 the right) in the pose `s`: its place, its trunk's turn and its bend. */
export const padAt = (
  s: { pos: Vec3[]; rot: Quat[] },
  side: number,
  build: number,
): { t: Vec3; q: Quat; e: Bend } => {
  const hung = hungAt(s, side, build, HANG, build ? SMALL : 1);
  const { axis, angle, lag } = hung.e;
  const { at, out, wide, up, lead } = RAISED;
  const w = ease(span(side * axis[2], wide[0], wide[1]));
  const k = ease(span(angle + lead * w, at[0], at[1]));
  const [x, y, z] = out.map((o, i) => (o + (up[i] - o) * w) * k);
  hung.e.lag = [lag[0] + side * x, lag[1] + y + (build ? HERS : 0), lag[2] + z];
  return hung;
};
