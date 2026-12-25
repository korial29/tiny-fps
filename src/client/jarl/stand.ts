// A standing pose for each of the Jarl's looks: what his shape is judged in (scripts/shots/cameras/jarl.mjs),
// and the grips on the axe the animator starts from. Not a move of the game.
import { add, cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, rest, solve, turn as turnOf } from '../rig';
import type { Pose, Quat } from '../rig';
import { ik } from '../body/reach';
import { FIST } from '../body/data/reach';
import { quatOf } from '../shape/vec';
import { HAND, LEG } from './data/rest';
import { AXE_AT, AXE_WAY, CROUCH, GUARD, HANGING, HUNCH, ON_HAFT, STANCE } from './data/stand';
import { JARL_BONES, inverse } from './rest';
import { ARMS } from './state';

const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const X: Vec3 = [1, 0, 0];

/** The turn whose bone hangs along `down` and whose own ahead (-z) is nearest to `ahead`. */
const hung = (down: Vec3, ahead: Vec3): Quat => {
  const u = unit(down).map(v => -v) as Vec3;
  const f = unit(sub(ahead, u.map(v => v * dot(ahead, u)) as Vec3));
  return quatOf([cross(f, u), u, f]);
};

/** The standing pose of the look armed `arms`. */
export const stand = (arms: number): Pose => {
  const q: Pose = { ...rest(), rest: JARL_BONES };
  const X3 = (a: number) => axis(X, a);
  HUNCH.forEach(([x, y, z], j) => {
    q.rot[j] = mul(axis([0, 1, 0], y), mul(X3(x), axis([0, 0, 1], z)));
  });
  q.hips = [0, -CROUCH * LEG, 0];
  /** Turns the limb from `j` (two bones, then its end) so that its end is at `to`, the end turned `end`. */
  const limb = (j: number, to: Vec3, pole: Vec3, end: (fore: Vec3) => Quat, ahead: Vec3) => {
    const s = solve(q);
    const [a, l1, l2] = [s.pos[j], dist(s.pos[j], s.pos[j + 1]), dist(s.pos[j + 1], s.pos[j + 2])];
    const [mid, tip] = ik(a, to, pole, l1, l2);
    const fore = unit(sub(tip, mid));
    const last = end(fore);
    // The bones' own slant at rest (the elbow a little out) taken back.
    const own = (k: number, d: Vec3, w: Vec3) =>
      mul(hung(d, w), inverse(hung(JARL_BONES[k + 1], [0, 0, -1])));
    const upper = own(j, sub(mid, a), ahead);
    const lower = own(j + 1, fore, j < J.THIGH_L ? turnOf(last, [0, 0, -1]) : ahead);
    q.rot[j] = mul(inverse(s.rot[PARENT[j]]), upper);
    q.rot[j + 1] = mul(inverse(upper), lower);
    q.rot[j + 2] = mul(inverse(lower), last);
  };
  STANCE.forEach(([x, z, out], i) => {
    const j = i ? J.THIGH_L : J.THIGH_R;
    const yaw = axis([0, 1, 0], out);
    limb(j, [x, 0.06 * LEG, z], [x * 2, 0.4, -1], () => yaw, turnOf(yaw, [0, 0, -1]));
  });
  if (arms === ARMS.AXE) {
    // Both fists round the haft: the thumbs toward its head.
    const way = unit(AXE_WAY);
    ON_HAFT.forEach(([along, pole, pinch], i) => {
      const grip = add(AXE_AT, way.map(v => v * along) as Vec3);
      const j = i ? J.ARM_L : J.ARM_R;
      let wrist = grip;
      let turned = hung([0, -1, 0], way);
      for (let n = 0; n < 12; n++) {
        const s = solve(q);
        const [l1, l2] = [dist(s.pos[j], s.pos[j + 1]), dist(s.pos[j + 1], s.pos[j + 2])];
        const [mid, tip] = ik(s.pos[j], wrist, pole, l1, l2);
        // The fingers go on along the forearm as far as the haft allows, bent by `pinch` about it.
        const f = add(unit(sub(tip, mid)), pinch);
        turned = hung(sub(f, way.map(v => v * dot(f, way)) as Vec3), way);
        wrist = add(grip, turnOf(turned, fist(i)).map(v => -v) as Vec3);
      }
      limb(j, wrist, pole, () => turned, way);
    });
  } else {
    (arms === ARMS.CLAWS ? GUARD : HANGING).forEach(([to, pole, ahead], i) =>
      limb(i ? J.ARM_L : J.ARM_R, to, pole, fore => hung(add(fore, [0, 0, 0]), ahead), ahead),
    );
  }
  // On a man's rig: jarlPose() (rest.ts) puts his own bones back.
  return { ...rest(), rot: q.rot, hips: [0, -CROUCH, 0] };
};

/** Where a fist holds a haft from its wrist, in the hand's frame: right (0), left (1). */
export const fist = (i: number): Vec3 => [
  (i ? 1 : -1) * FIST[1] * HAND,
  -FIST[0] * HAND,
  0,
];
