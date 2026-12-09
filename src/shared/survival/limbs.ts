// The limb a shot that puts a xenomorph down bursts (PlayerState.lost), by where it hit the body:
// the head over the shoulders, an arm at the chest, a leg below the hips, the side the one of the
// victim's own that the hit is on. Changes no rule: only the body drawn down shows it (limbs.ts).
// An arrow or a harpoon severs the limb it hit, or nothing at the torso (pieceOf()).
import { LIMB } from '../types';
import type { PlayerState } from '../types';
import { tallOf } from './crawler/body';

/** Shares of the body's height: the shoulders' (over them the head) and the hips' (under them a leg). */
export const [SHOULDERS, HIPS] = [0.78, 0.5];

/**
 * Whether a shot that reached `f` at the height `y` hit his head: at or over his shoulders. The band
 * of a burst head (burstOf()) and of a headshot's double damage (HEADSHOT, the user 2026-12-09).
 */
export const headHit = (f: PlayerState, y: number): boolean => (y - f.y) / tallOf(f) >= SHOULDERS;

/** The LIMB a shot that reached `f` at (x, y, z) bursts. Yaw zero faces -z, so his right is (cos, -sin). */
export const burstOf = (f: PlayerState, x: number, y: number, z: number): number => {
  if (headHit(f, y)) {
    return LIMB.HEAD;
  }
  const h = (y - f.y) / tallOf(f);
  const right = (x - f.x) * Math.cos(f.yaw) - (z - f.z) * Math.sin(f.yaw) >= 0;
  return h >= HIPS ? (right ? LIMB.ARM_R : LIMB.ARM_L) : right ? LIMB.LEG_R : LIMB.LEG_L;
};

/**
 * How far off the body's axis, as a share of the hit's distance from it, a hit at the chest takes
 * an arm (they hang at the sides) rather than the torso: a man's shoulders are about half his body's
 * width (PLAYER_R).
 */
export const ARM_SIDE = 0.5;

/**
 * The LIMB an arrow or a harpoon that put `f` down at (x, y, z) severs (the user, 2026-12-10): the
 * head, or the arm or leg it hit, as burstOf() finds it, but nothing (NONE) for a hit at the chest
 * near the body's axis, where the torso is.
 */
export const pieceOf = (f: PlayerState, x: number, y: number, z: number): number => {
  const k = burstOf(f, x, y, z);
  if (k !== LIMB.ARM_L && k !== LIMB.ARM_R) {
    return k;
  }
  const [dx, dz] = [x - f.x, z - f.z];
  const side = Math.abs(dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw));
  return side >= ARM_SIDE * Math.hypot(dx, dz) && side > 0 ? k : LIMB.NONE;
};

/**
 * `f` just put down by a Hunter's weapon loses the head and all four limbs (PlayerState.shred, the
 * user 2026-11-29): severed and thrown (`thrown`, the harpoon's until the user, 2026-12-10: it
 * severs the one it hits now, pieceOf()), else burst. Changes no rule either.
 */
export const shred = (f: PlayerState, thrown: boolean) => {
  f.lost = thrown ? LIMB.HEAD : LIMB.BURST;
  f.shred = true;
};
