// The spot the escort keeps beside its owner: behind his look and to one side, out of his way and
// of his line of fire, on a floor at his level that a body fits on and that he can see.
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import type { Vec3 } from '../nav';
import { eyeHeight, floorAt } from '../physics';
import { clear } from '../physics/collision';
import { forward } from '../physics/maths';
import type { PlayerState } from '../types';
import { hidden, ray } from '../world';
import type { World } from '../world';
import { ASIDE, BEHIND, SLOT_STEP, VIEW_HALF } from './data';

/** The side an escort keeps of its owner, from its id: 1 left, -1 right. */
export const flank = (id: number): number => (id & 1 ? -1 : 1);

/** Height above the floor of the sight from the owner to a slot: a body's waist. */
const WAIST = 1;

/** The floor under a player, or undefined when he is over a drop higher than a jump (a gap he leaps). */
export const floorUnder = (w: World, p: PlayerState): number | undefined => {
  const y = floorAt(w, p.x, p.z, p.y + STEP_H);
  return p.y - y < PLAYER_H ? y : undefined;
};

/**
 * The escort's slot beside `owner`: behind him on the side `side` (1 left, -1 right), else the other
 * side, else straight behind, else beside him. Undefined when none is a floor at his level that a
 * body fits on and that he sees, or when he is over a gap.
 */
export const slotOf = (w: World, owner: PlayerState, side: number): Vec3 | undefined => {
  const y = floorUnder(w, owner);
  if (y === undefined) {
    return undefined;
  }
  const [fx, fz] = forward(owner.yaw);
  // Left of the look, forward(yaw + π/2): yaw grows to the left.
  const [lx, lz] = [fz, -fx];
  const tries: [back: number, left: number][] = [
    [BEHIND, ASIDE * side],
    [BEHIND, -ASIDE * side],
    [BEHIND, 0],
    [0, ASIDE * side],
    [0, -ASIDE * side],
  ];
  for (const [back, left] of tries) {
    const x = owner.x - fx * back + lx * left;
    const z = owner.z - fz * back + lz * left;
    const floor = floorAt(w, x, z, y + STEP_H);
    if (Math.abs(floor - y) > SLOT_STEP || !clear(w, x, z, floor + STEP_H, floor + PLAYER_H)) {
      continue;
    }
    const d = Math.hypot(x - owner.x, z - owner.z);
    const o: Vec3 = [owner.x, y + WAIST, owner.z];
    const dir: Vec3 = [(x - owner.x) / d, 0, (z - owner.z) / d];
    if (ray(w, o, dir, d, PLAYER_R) >= d) {
      return [x, floor, z];
    }
  }
  return undefined;
};

/** Whether `owner` sees the point `at` (a body's feet): within his view cone and no wall between. */
export const sees = (w: World, owner: PlayerState, at: Vec3): boolean => {
  const [dx, dz] = [at[0] - owner.x, at[2] - owner.z];
  const [fx, fz] = forward(owner.yaw);
  const d = Math.hypot(dx, dz);
  if (d > 0 && (dx * fx + dz * fz) / d < Math.cos(VIEW_HALF)) {
    return false;
  }
  return !hidden(w, [owner.x, owner.y + eyeHeight(owner), owner.z], [at[0], at[1] + WAIST, at[2]]);
};
