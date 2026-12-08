// The slide turned side-on (the user, 2026-12-08: a baseball slide, the legs on the side): the
// pelvis turned toward the folded leg and rolled onto its hip, the spine and the chest turned back
// so the shoulders face the slide. Laid over the move's row in build.ts. Visual only.
import { JOINT as J, axis, mul } from '../rig';
import { X, Y, Z } from './maths';
import { MOVE } from './moves';
import { W } from './constants';
import type { State } from './state';
import { SLIDE_BACK, SLIDE_CURL, SLIDE_LEAD, SLIDE_ROLL, SLIDE_TURN } from './data/slide';

/** Turns the slide's pose side-on, as much as the slide has blended in (`w`). */
export const slideTwist = (me: State, w: number) => {
  const { rot } = me.out;
  // The hips lead, a little past the pose, and settle (SLIDE_LEAD); scaled by the weight so the
  // first frame does not jump.
  const hips = w * (1 + SLIDE_LEAD * me.sp[W + 2 * MOVE.SLIDE + 1]);
  const turn = SLIDE_TURN * hips;
  // The back rounds (the user, 2026-12-08: not arched): the pelvis tips back about the way he
  // slides, and the spine and the chest each bend forward on it (SLIDE_CURL).
  rot[J.PELVIS] = mul(
    axis(X, SLIDE_CURL[0] * hips),
    mul(mul(axis(Y, turn), axis(Z, SLIDE_ROLL * hips)), rot[J.PELVIS]),
  );
  rot[J.SPINE] = mul(
    mul(axis(Y, -SLIDE_BACK[0] * SLIDE_TURN * w), rot[J.SPINE]),
    axis(X, -SLIDE_CURL[1] * w),
  );
  rot[J.CHEST] = mul(
    mul(axis(Y, -SLIDE_BACK[1] * SLIDE_TURN * w), rot[J.CHEST]),
    axis(X, -SLIDE_CURL[2] * w),
  );
};
