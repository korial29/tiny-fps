// The Jarl's great axe (data/axe.ts), 2.2 m long: a pole arm of steel with blades of red energy, forged as the Dictator's
// guards' halberd is (guards/forge.ts). In its own space: the haft up y, its head at the
// top, the edge towards -z, his right fist at 0. Its blades of energy are lit apart (light.ts).
import { STRIDE, add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import type { Quat } from '../rig';
import { poleArm, spent } from '../guards/forge';
import { AXE, SPIN_AT } from './data/axe';
import type { Tailor } from './skin';
import { fist } from './stand';

const axes = new Map<number, number[]>();
/** The axe at `lod`, in its own space. */
export const axe = (lod: number): number[] => {
  let o = axes.get(lod);
  if (!o) {
    o = poleArm(AXE, lod);
    // Forged with its blade out along x: turned to -z.
    for (let i = 0; i < o.length; i += STRIDE) {
      for (const k of [i, i + 3]) {
        [o[k], o[k + 2]] = [o[k + 2], -o[k]];
      }
    }
    axes.set(lod, o);
  }
  return o;
};

/** The middle it spins about in flight, from his fist (its own space). */
export const SPIN: Vec3 = [0, SPIN_AT, 0];

/** A way of the axe's own space in the frame of the hand that holds it. */
const turned = ([x, u, z]: number[]): Vec3 => [x, z, -u];
/** The vertices `v` of the axe in a hand's frame, its point at the height `y` at `at`: the head beyond the thumb, the edge the way the knuckles go. */
const inHand = (v: number[], at: Vec3, y = 0): number[] => {
  const o: number[] = [];
  for (let i = 0; i < v.length; i += STRIDE) {
    const p = turned([v[i], v[i + 1] - y, v[i + 2]]);
    o.push(p[0] + at[0], p[1] + at[1], p[2] + at[2]);
    o.push(...turned([v[i + 3], v[i + 4], v[i + 5]]), v[i + 6], v[i + 7], v[i + 8], v[i + 9]);
  }
  return o;
};
/** The axe in his right fist. */
export const heldAxe = (t: Tailor, lod: number) => t.own(inHand(axe(lod), fist(0)), J.HAND_R);

/** Where the axe in his right fist has its middle (SPIN), and how it is turned, in the hand's frame: its flight leaves from there and comes back to it (flight.ts). */
export const HELD_MID: Vec3 = add(fist(0), turned(SPIN));
export const HELD_TURN: Quat = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];

/** A half of the axe broken at `cut`, its light gone out, round the fist it is left in, the haft's height `y` there: the butt's or the head's. */
export const halfAxe = (lod: number, cut: number, head: boolean, y: number): number[] => {
  const v = spent(axe(lod));
  const o: number[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const mid = (v[i + 1] + v[i + 1 + STRIDE] + v[i + 1 + 2 * STRIDE]) / 3;
    if (mid > cut === head) {
      for (let k = 0; k < 3 * STRIDE; k++) {
        o.push(v[i + k]);
      }
    }
  }
  return inHand(o, [0, 0, 0], y);
};
