// The limb a shot that puts a xenomorph down bursts (PlayerState.lost), by where it hit the body:
// the head over the shoulders, an arm at the chest, a leg below the hips, the side the one of the
// victim's own that the hit is on. Changes no rule: only the body drawn down shows it (limbs.ts).
import { LIMB } from '../types';
import type { PlayerState } from '../types';
import { heightOf } from '../physics';

/** Shares of the body's height: the shoulders' (over them the head) and the hips' (under them a leg). */
export const [SHOULDERS, HIPS] = [0.78, 0.5];

/** The LIMB a shot that reached `f` at (x, y, z) bursts. Yaw zero faces -z, so his right is (cos, -sin). */
export const burstOf = (f: PlayerState, x: number, y: number, z: number): number => {
  const h = (y - f.y) / heightOf(f);
  if (h >= SHOULDERS) {
    return LIMB.HEAD;
  }
  const right = (x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw) >= 0;
  return h >= HIPS ? (right ? LIMB.ARM_R : LIMB.ARM_L) : right ? LIMB.LEG_R : LIMB.LEG_L;
};

/**
 * `f` just put down by a Hunter's weapon loses the head and all four limbs (PlayerState.shred, the
 * user 2026-11-29): severed and thrown by the harpoon, else burst. Changes no rule either.
 */
export const shred = (f: PlayerState, thrown: boolean) => {
  f.lost = thrown ? LIMB.HEAD : LIMB.BURST;
  f.shred = true;
};
