// The guards' halberd (data/halberd.ts), forged as the pole arms are (forge.ts), and
// where it is in the hand that holds it. Drawn for those state.ts gives one: nobody in a match yet (#1225, lot 3).
import { C0, FIST, S0 } from '../body/reach';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { HALBERD, HOLDS } from './data/halberd';
import { poleArm } from './forge';
import { RAD } from './plate';

/** The halberd at level `lod`. */
export const halberd = (lod: number): number[] => poleArm(HALBERD, lod);

/** The shaft's way up and the side of the fingers across it, in the frame of a hand that wield() (body/wield.ts) laid on it. */
const UP: Vec3 = [0, -S0, -C0];

/** The halberd in a hand at `wrist` turned `q`, `sd` 1 for the right and -1 for the left, `grip` up from its butt and its blade `roll` round it: its butt's place and its turn. */
export const inFist = (
  sd: 1 | -1,
  wrist: Vec3,
  q: Quat,
  grip: number,
  roll = 0,
): [at: Vec3, q: Quat] => {
  const [reach, palm] = FIST;
  // From the shaft's own axes: up it to UP, its blade the way the fingers point, then round it.
  const lean = axis([1, 0, 0], -Math.acos(UP[1]));
  const local = mul(lean, axis([0, 1, 0], roll));
  const on = turn(q, [-sd * palm, -reach, 0]);
  const rot = mul(q, local);
  const up = unit(turn(rot, [0, 1, 0]));
  return [wrist.map((v, i) => v + on[i] - up[i] * grip) as Vec3, rot];
};
/** The halberd in the left hand at `wrist` turned `q`, held as `hold` says (hold.ts). */
export const inHand = (hold: 1 | 2, wrist: Vec3, q: Quat): [at: Vec3, q: Quat] =>
  inFist(-1, wrist, q, HOLDS[hold].left, HOLDS[hold].turn * RAD);
