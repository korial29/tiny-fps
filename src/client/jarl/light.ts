// The Jarl's weapons of energy drawn this frame (draw.ts), whose blades his den blends over the finished scene (blades.ts): his
// axe, in his fist or on its way, and his claws.
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { light } from '../guards/laser/lit';
import { HELD_TURN, SPIN } from './axe';
import { lit } from './lit';
import { fist } from './stand';

/** From the axe's own space to the one it is forged in, its blade out along x; a claw's hand to the other. */
const [FORGED_AS, ACROSS] = [axis([0, 1, 0], Math.PI / 2), axis([0, 1, 0], Math.PI)];
/** What is turned `q`, its middle at `mid`: lit. */
export const lightFlying = (mid: Vec3, q: Quat, k: number): void => {
  const up = turn(q, SPIN);
  light([mid[0] - up[0], mid[1] - up[1], mid[2] - up[2]], mul(q, FORGED_AS), k, 0, lit.axe);
};
/** The axe in the fist of the hand at `wrist` turned `q`, `low` down its haft. */
export const lightHeld = (wrist: Vec3, q: Quat, low: number, k: number): void => {
  const [x, y, z] = fist(0);
  light(add(wrist, turn(q, [x, y, z - low])), mul(mul(q, HELD_TURN), FORGED_AS), k, 0, lit.axe);
};
/** The claws on the hand at `wrist` turned `q`, the left one's with `left`. */
export const lightClaws = (wrist: Vec3, q: Quat, left: boolean, k: number): void =>
  light(wrist, left ? mul(q, ACROSS) : q, k, 0, lit.claws);
