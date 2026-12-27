// The foe's head in his killer's left hand (types.ts Trophy): how the hand closes on the skull, where
// the head goes once it is cut off, and until when it is held. Everyone reads the same numbers off the
// same kill, so each client hangs the head in the hand it draws, with nothing on the wire. Pure, no DOM.
import { ROLE } from '../../shared/kit';
import type { Choice } from '../../shared/types';
import { rankedOf } from '../armor/rank/pieces';
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { HELM, KILL } from './data';
import { way } from './figure';
import type { Stage } from './figure';
import type { Foe, Hold } from './steel';
import { at } from './track';
import type { Move } from './types';

const D = Math.PI / 180;

/** A joint's place and turn. */
export interface Held {
  at: Vec3;
  q: Quat;
}

/** [yaw to the left, pitch up, roll to the right], degrees, about the axes of whoever looks along -z. */
const turned = ([y, p, r]: readonly number[]): Quat =>
  mul(axis([0, 1, 0], y * D), mul(axis([1, 0, 0], p * D), axis([0, 0, 1], -r * D)));

/** The hand laid flat on the right of a head: its palm to it, the fingers to its back, the thumb up. */
const LAID: Quat = [0, Math.SQRT1_2, -Math.SQRT1_2, 0];

/** The middle of the palm's skin, in the hand's frame. */
export const PALM: Vec3 = [0.016, -0.075, 0];

/** How thick a helmet is over the skull of who looks as `look` does, metres: a map's space helmet, or his rank's. */
export const helmOf = (look: Choice | undefined, space = false): number =>
  look?.role === ROLE.XENO || look?.role === ROLE.HUNTER
    ? 0
    : space
      ? HELM.space
      : look?.role !== ROLE.NINJA && rankedOf(look?.rank)?.helmet
        ? HELM.combat
        : 0;

/** Where the killer's left arm is held to have the foe's head at `e`, `helm` metres of helmet round it. */
export const clutch = (
  { trophy }: Move,
  e: number,
  { pos, rot, kin }: Pick<Foe, 'pos' | 'rot' | 'kin'>,
  helm = 0,
): Hold | undefined => {
  const on = trophy ? at(trophy.on, e)[0] : 0;
  if (!trophy || on <= 0) {
    return undefined;
  }
  const shut = mul(rot[J.HEAD], mul(turned(trophy.turn[kin]), LAID));
  const q = mul(shut, axis([1, 0, 0], at(trophy.settle[kin], e)[0] * D));
  const wrist = add(pos[J.HEAD], turn(rot[J.HEAD], trophy.at[kin] as unknown as Vec3));
  // The middle of the palm stays where it is, however the hand is turned on it.
  const from = add(wrist, sub(turn(shut, PALM), turn(q, PALM)));
  // Off the bare skull by as much as his helmet is thick, along the palm.
  return [add(from, turn(q, [-helm, 0, 0])), on, undefined, q];
};

/** The head at `e` past the kill: from where the body `cut` had it on the kill's tick, along the move's own way on the stage `g`, `gone` with its killer. */
export const carried = (
  { trophy }: Move,
  e: number,
  g: Stage,
  { at: from, q }: Held,
  gone: Vec3 = [0, 0, 0],
): Held => {
  const [s, a, u, ...bend] = at(trophy!.way, e);
  // About the stage's axes: the same swing whichever way they stand.
  const [on, back] = [g.yaw, -g.yaw].map(y => axis([0, 1, 0], y));
  return {
    at: add(add(from, way(g, [s, a, u])), gone),
    q: mul(on, mul(turned(bend), mul(back, q))),
  };
};

/** Where `pose`'s head is, its joints `drawn` elsewhere than the runner's or not. */
export const headOf = (
  pose: Pose,
  drawn?: (s: ReturnType<typeof solve>, q: Pose) => Vec3[],
): Held => {
  const s = solve(pose);
  return { at: (drawn?.(s, pose) ?? s.pos)[J.HEAD], q: s.rot[J.HEAD] };
};

/** Whether it is past the cut. */
export const headless = (move: Move, e: number): boolean => !!move.trophy && e > KILL;

/** How far `p` has gone from `from`. */
export const since = (p: { x: number; y: number; z: number }, from: Vec3): Vec3 =>
  sub([p.x, p.y, p.z], from);
