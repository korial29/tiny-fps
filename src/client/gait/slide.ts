// The slide turned side-on (the user, 2026-12-08: a baseball slide, the legs on the side): the
// pelvis turned toward the folded leg and rolled onto its hip, the spine and the chest turned back
// so the shoulders face the slide. Laid over the move's row in build.ts. Visual only.
import { JOINT as J, axis, mul } from '../rig';
import { Y, Z } from './maths';
import { MOVE } from './moves';
import { W } from './constants';
import type { State } from './state';
import { SLIDE_BACK, SLIDE_LEAD, SLIDE_ROLL, SLIDE_TURN } from './data/slide';

/** Turns the slide's pose side-on, as much as the slide has blended in (`w`). */
export const slideTwist = (me: State, w: number) => {
  const { rot } = me.out;
  // The hips lead, a little past the pose, and settle (SLIDE_LEAD); scaled by the weight so the
  // first frame does not jump.
  const hips = w * (1 + SLIDE_LEAD * me.sp[W + 2 * MOVE.SLIDE + 1]);
  const turn = SLIDE_TURN * hips;
  rot[J.PELVIS] = mul(mul(axis(Y, turn), axis(Z, SLIDE_ROLL * hips)), rot[J.PELVIS]);
  rot[J.SPINE] = mul(axis(Y, -SLIDE_BACK[0] * SLIDE_TURN * w), rot[J.SPINE]);
  rot[J.CHEST] = mul(axis(Y, -SLIDE_BACK[1] * SLIDE_TURN * w), rot[J.CHEST]);
};
