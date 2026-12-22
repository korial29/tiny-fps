// The runners' animation as numbers (animate.ts plays it).

/** A blow taken: seconds it lasts, and how far it throws the head and the chest back (radians). */
export const FLINCH = [0.35, 0.45, 0.12];
/** The share of it that throws him; the rest springs back. */
export const FLINCH_UP = 0.2;
/** How far he is thrown, 0 to 1, with `left` of a blow left (1 to 0). */
export const thrownBack = (left: number): number => {
  const t = 1 - left;
  return t < FLINCH_UP ? t / FLINCH_UP : left / (1 - FLINCH_UP);
};
/**
 * A pistol's ball (the user, 2026-12-12: he flinches on the side it struck), radians: the head and
 * the chest thrown back (forward when struck from behind), the chest turned with the shoulder
 * struck, the head half as far after it.
 */
export const JOLT = { head: 0.3, chest: 0.2, turn: 0.38 };
/**
 * An own melee blow's recoil once its hold is over (soldier/halt.ts), radians: the head snapped
 * back some 30°, the upper chest some 13°, turned with the side the blow came from (the user,
 * 2026-12-22: the victim's head and chest snap back hard, after a Cyberpunk 2077 reference).
 */
export const SMOTE = { head: 0.52, chest: 0.23 };
/** How fast the way he is thrown turns to the next ball's, 1 / s. */
export const JOLT_TURN = 30;

/**
 * The gun arm's pole at the hip, by the gun's kind (kindOf()): how far it goes back along the gun
 * and down, from the default's out and down (1). The flak shotgun's elbow rides higher over its
 * stock and the rocket launcher's goes behind its grip, so the right wrist bends within a man's
 * range instead of 50 degrees toward the little finger or the thumb.
 */
export const HIP_POLE: Record<number, [number, number]> = { 4: [0, 0.4], 5: [2, 1] };

/**
 * How far the gun shoulder draws back (radians, about the upright) where no turn of the elbow keeps
 * the wrist within its side bend (poleWithin()): per share of the elbow's circle it falls short,
 * and at most. It turns the upper arm's line onto the hand's.
 */
export const WRIST_BACK = [1.5, 0.3];
