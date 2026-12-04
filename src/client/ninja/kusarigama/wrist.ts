// An arm on the kusarigama, posed as a body moves: the forearm reaches, turns the palm about itself
// and the hand bends on its end. A hold says how far each goes, so that no blend between two holds
// can ask for a wrist twisted backwards (the user, 2026-12-04: it was, on the throw).
import { ik, lay } from '../../body/reach';
import type { Solved } from '../../body/types';
import { inv } from '../../body/constants';
import { cross } from '../../body/fingers';
import { frame } from '../../gait/maths';
import { add, mix, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, PARENT, REST, axis, mul, turn as spin } from '../../rig';
import type { Pose } from '../../rig';

/**
 * The hollow of a fist closed `curl` (hands()) on the sickle's shaft, measured on the fingers: how
 * far it is from the wrist along them and toward the palm (m), and how far it leans from the thumb
 * toward the fingertips, radians. Closed further, or held as the kunai (grip.ts), the shaft ran
 * beside the fingers and through them.
 */
export const HOLD = { reach: 0.066, palm: 0.0265, lean: 0.14, curl: 0.69 };

/** How closed the left fist is on the chain, thinner. */
export const CHAIN_CURL = 0.88;

/**
 * What the wrist does, radians: the forearm's roll from thumb up (above 0 the palm goes down), the
 * hand's bend toward its back and toward its thumb.
 */
export type Wrist = [roll: number, bend: number, side: number];

/** As far as each goes either way. */
export const LIMIT: Wrist = [1.4, 1.2, 0.5];

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const OUT: Vec3 = [0, 0, 0];

/** The hand's place and the elbow's settle in this many rounds, each moving the other by a third as much. */
const ROUNDS = 4;

/** Turns arm `j` of `q` (`s` solved) so that its fist closes round `at`, the elbow toward `pole`, the wrist as `w`. */
export const grasp = (q: Pose, s: Solved, j: number, at: Vec3, pole: Vec3, w: Wrist) => {
  const m = j === J.ARM_L ? -1 : 1;
  const a = s.pos[j];
  const bone = (k: number) => Math.hypot(...sub(s.pos[k], s.pos[k + 1]));
  const [l1, l2] = [bone(j), bone(j + 1)];
  const [roll, bend, side] = w.map((v, i) => Math.min(Math.max(v, -LIMIT[i]), LIMIT[i]));
  // On the forearm: its own turn, then the hand's two. Half of the turn is the forearm's bone's,
  // half the hand's, as wield() has it: the skin between them spreads it.
  const half = axis(Y, (m * roll) / 2);
  const hand = mul(half, mul(half, mul(axis(Z, m * bend), axis(X, side))));
  const grip = spin(hand, [-m * HOLD.palm, -HOLD.reach, 0]);
  let wrist = at;
  let [u, v, hinge] = [OUT, OUT, OUT];
  for (let n = 0; n < ROUNDS; n++) {
    const [e, f] = ik(a, wrist, pole, l1, l2);
    [u, v] = [unit(sub(e, a)), unit(sub(f, e))];
    hinge = unit(cross(u, v));
    wrist = sub(at, spin(frame(hinge, v), grip));
  }
  const upper = lay(frame(hinge, u), unit(REST[j + 1]), u);
  const fore = frame(hinge, v);
  q.rot[j] = mul(inv(s.rot[PARENT[j]]), upper);
  q.rot[j + 1] = mul(inv(upper), mul(fore, half));
  q.rot[j + 2] = mul(inv(half), hand);
};

/** Of a fist at `pos` turned by `q`: where it closes, and the way out of it on the thumb's side. */
export const channel = (pos: Vec3, q: Pose['rot'][0], left: boolean): [Vec3, Vec3] => {
  const [fing, th] = [spin(q, [0, -1, 0]), spin(q, [0, 0, -1])];
  const back = spin(q, [left ? -1 : 1, 0, 0]);
  const at = add(add(pos, mix(OUT, fing, HOLD.reach)), mix(OUT, back, -HOLD.palm));
  return [at, add(mix(OUT, th, Math.cos(HOLD.lean)), mix(OUT, fing, Math.sin(HOLD.lean)))];
};

/** From the middle of a fist to where what it holds comes out of it, on either side (m). */
const HALF = 0.03;

/** Where the chain comes out of a fist at `pos` turned by `q`: on the thumb's side, or the little finger's (`under`). */
export const outlet = (pos: Vec3, q: Pose['rot'][0], left: boolean, under = false): Vec3 => {
  const [at, way] = channel(pos, q, left);
  return add(at, mix(OUT, way, under ? -HALF : HALF));
};
