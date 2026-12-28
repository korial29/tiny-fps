// A hand laid on the foe (types.ts Lay): its palm on a spot of the joint it holds and its fingers
// along him, in that joint's own frame, so that it goes with him however he turns.
import { clamp } from '../../shared/maths/clamp';
import { frame } from '../gait/maths';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { CROWN, PALM, TALLER } from './data';
import { held } from './figure';
import type { Stage } from './figure';
import { at, offOf } from './track';
import type { Kin, Touch } from './types';

const ZERO: Vec3 = [0, 0, 0];

/** The hand's own space (body/glove.ts hand()) in the world: its thumb's way, its back's and its fingers'. */
export const axesOf = (limb: number, rot: Quat): [thumb: Vec3, back: Vec3, finger: Vec3] => [
  turn(rot, [0, 0, -1]),
  turn(rot, [limb === J.ARM_R ? 1 : -1, 0, 0]),
  turn(rot, [0, -1, 0]),
];

/** The middle of the palm of the hand on the wrist `at`. */
export const palmAt = (limb: number, at: Vec3, rot: Quat): Vec3 =>
  axesOf(limb, rot).reduce((p, a, i) => add(p, mix(ZERO, a, PALM[i])), at);

/** Where the touch `t` has the wrist (or the ankle) at tick `e`, on the foe as drawn, and its hand's turn if it lies on him; `size`: his, over a man's. */
export const holding = (
  t: Touch,
  e: number,
  g: Stage,
  foe: { pos: readonly Vec3[]; rot: readonly Quat[]; kin?: Kin },
  size = 1,
): [Vec3, Quat | undefined] => {
  const joint = foe.pos[t.joint];
  const own = (p: readonly number[]) => turn(foe.rot[t.joint], p as Vec3);
  /** How much farther up a longer head the spot is. */
  const up = t.joint === J.HEAD ? (size - 1) * (t.lay ? TALLER : CROWN) : 0;
  if (!t.lay) {
    const to = held(g, joint, offOf(t, e).map(c => c * size) as Vec3);
    return [up ? add(to, own([0, up, 0])) : to, undefined];
  }
  const back = unit(own(at(t.lay.back, e)));
  const along = own(at(t.lay.finger, e));
  const finger = unit(
    sub(
      along,
      mix(
        ZERO,
        back,
        along.reduce((s, c, i) => s + c * back[i], 0),
      ),
    ),
  );
  const rot = frame(mix(ZERO, back, t.limb === J.ARM_R ? 1 : -1), finger);
  const palm = mix(ZERO, at(t.lay.palm, e) as Vec3, size);
  palm[1] += up;
  const more = t.lay.wide?.[foe.kin ?? 'man'];
  if (more) {
    const [x] = at(t.lay.palm, e);
    const w = clamp((Math.abs(x) - t.lay.wide!.from) / (t.lay.wide!.out - t.lay.wide!.from), 0, 1);
    [Math.sign(x), 1, 1].forEach((d, i) => (palm[i] += d * w * more[i]));
  }
  const spot = add(joint, own(palm));
  return [sub(spot, palmAt(t.limb, ZERO, rot)), rot];
};
