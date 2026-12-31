// The still display pose of the gladius and the shield (shots-gladius.ts): the arms alone, laid over the pose he is in. How he
// bears them in a fight is still to be made.
import { inv } from '../src/client/body/constants';
import { ik } from '../src/client/body/reach';
import { seat, wield } from '../src/client/body/wield';
import { frame } from '../src/client/gait/maths';
import { basis, dot, unit } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';
import { JOINT as J, REST, mul, solve } from '../src/client/rig';
import type { Pose } from '../src/client/rig';

/** Places and ways in metres to the right, up and ahead: of the neck's joint in others' eyes, of the eye in his own. */
export const SEEN = {
  /** The grip, the blade's way, where the elbow goes, the fingers' way. */
  grip: [0.34, -0.36, 0.3],
  blade: [-0.1, 0.9, 0.4],
  pole: [0.6, -1, -0.5],
  held: [-0.6, 0.1, 0.8],
  /** The left wrist, the elbow's side, the way the shield faces. */
  wrist: [-0.06, -0.24, 0.36],
  elbow: [-1, -0.5, 0.1],
  faces: [-0.12, 0.05, 1],
} as const;
export const OWN = {
  grip: [0.27, -0.25, 0.46],
  blade: [-0.2, 0.86, 0.42],
  pole: [0.6, -1, -0.3],
  held: [-0.6, 0.1, 0.7],
  wrist: [-0.14, -0.19, 0.46],
  elbow: [-1, -0.7, 0],
  faces: [-0.25, 0.1, 1],
} as const;

const laid = (from: Pose, o: Vec3, [r, u, f]: Vec3[], P: typeof SEEN | typeof OWN): Pose => {
  const way = (v: readonly number[]): Vec3 =>
    [0, 1, 2].map(i => r[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const place = (v: readonly number[]) => way(v).map((x, i) => x + o[i]) as Vec3;
  const q: Pose = { ...from, rot: from.rot.slice() };
  wield(
    q,
    solve(q),
    J.ARM_R,
    place(P.grip),
    unit(way(P.blade)),
    unit(way(P.pole)),
    unit(way(P.held)),
    // The hilt straight across the fingers, as gladius/sword.ts seats it (its SEAT).
    [0.077, 0.027],
    [0, 1],
  );
  const s = solve(q);
  const pole = unit(way(P.elbow));
  const [l1, l2] = [J.FOREARM_L, J.HAND_L].map(j => Math.hypot(...REST[j]));
  const a = s.pos[J.ARM_L];
  const [e, w] = ik(a, place(P.wrist), pole, l1, l2);
  const along = unit(w.map((x, i) => x - e[i]) as Vec3);
  // The back of the hand to the foe, square to the forearm: the wrist straight.
  const out = unit(way(P.faces));
  const back = unit(out.map((x, i) => x - along[i] * dot(out, along)) as Vec3);
  const hand = frame(back.map(x => -x) as Vec3, along);
  seat(q, s.rot[J.CLAVICLE_L], J.ARM_L, a, e, w, pole, hand);
  // All of the forearm's turn at the elbow's end: the bracelet faces the way the hand does.
  const [upper] = [solve(q).rot[J.ARM_L]];
  q.rot[J.FOREARM_L] = mul(inv(upper), hand);
  q.rot[J.HAND_L] = [0, 0, 0, 1];
  return q;
};

export const gladiusPose = (from: Pose): Pose =>
  laid(from, solve(from).pos[J.NECK], basis(from.yaw, 0), SEEN);
export const ownGladiusPose = (from: Pose, eye: Vec3, yaw: number, pitch: number): Pose =>
  laid(from, eye, basis(yaw, pitch), OWN);
