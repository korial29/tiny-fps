import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { clamp } from './constants';
import { EXTEND, FLEX, RADIAL, ULNAR } from './data/wrist';
import { ik } from './reach';

/**
 * The gun hand's wrist kept within a man's bend (data/wrist.ts): where the gun must go, and the
 * elbow with it, so that the arm carries the aim rather than the wrist. With the hand's frame set
 * by the gun (its back `back`, its fingers `fingers`, world directions) and its wrist at `at`, the
 * arm from the shoulder `shoulder` (upper arm `l1`, forearm `l2`) is folded toward `pole` as the
 * pose does; the forearm's line seen from the hand is brought back within the limits, and the
 * wrist moved, with the elbow, so that the upper arm still reaches it from the shoulder.
 * `share` (0 to 1) takes that fraction of the way back to the limits, so the hold eases into it.
 * Returns the move of the wrist (world) and the elbow it leaves, or none when the wrist is within.
 */
export const keepWrist = (
  shoulder: Vec3,
  at: Vec3,
  back: Vec3,
  fingers: Vec3,
  pole: Vec3,
  l1: number,
  l2: number,
  share = 1,
): [Vec3, Vec3] | undefined => {
  const [elbow] = ik(shoulder, at, pole, l1, l2);
  // The forearm from the wrist toward the elbow, in the hand's frame: along `up` when straight,
  // toward `back` when the hand bends back, toward `side` (the little finger's) when it bends toward
  // the little finger.
  const up: Vec3 = [-fingers[0], -fingers[1], -fingers[2]];
  const side = cross(back, up);
  const a = unit(sub(elbow, at));
  const [x, y, z] = [dot(a, back), dot(a, up), dot(a, side)];
  const bend = Math.atan2(x, y);
  const turn = Math.atan2(z, y);
  const b = bend + (clamp(bend, -FLEX, EXTEND) - bend) * share;
  const t = turn + (clamp(turn, -RADIAL, ULNAR) - turn) * share;
  if (b === bend && t === turn) {
    return undefined;
  }
  const want = unit(
    add(add(mix([0, 0, 0], back, Math.tan(b)), up), mix([0, 0, 0], side, Math.tan(t))),
  );
  const to = add(at, mix([0, 0, 0], want, l2));
  const move = sub(add(shoulder, mix([0, 0, 0], unit(sub(to, shoulder)), l1)), to);
  return [move, add(to, move)];
};
