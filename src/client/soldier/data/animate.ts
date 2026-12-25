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
 * An own melee blow's recoil once its hold is over (soldier/halt.ts; the user, 2026-12-22: far too
 * faint, it must read at a player's distance, after a Cyberpunk 2077 reference). Radians thrown
 * back at the peak, per joint: the head some 30°, the chest some 12°, the spine and neck between;
 * `twist` and `roll` turn him round with the side struck (the head rolls more than the chest);
 * `hips` the pelvis's sway back and down (metres, his frame, z back). `rise` seconds to the peak,
 * eased out; `settle` seconds back, a damped spring that overshoots by `over`; `lag` seconds each
 * joint comes after the head (head, neck, chest, spine, pelvis): he is thrown from the head down.
 * `hz` the settle's two wobbles, which do not divide each other.
 */
export const SMOTE = {
  head: 0.52,
  neck: 0.14,
  chest: 0.21,
  spine: 0.09,
  twist: 0.22,
  roll: 0.14,
  hips: [0, -0.02, 0.06] as const,
  rise: 0.12,
  settle: 0.35,
  over: 0.16,
  lag: [0, 0.012, 0.028, 0.045, 0.06] as const,
  hz: [2.9, 4.7] as const,
};
/** How fast the way he is thrown turns to the next ball's, 1 / s. */
export const JOLT_TURN = 30;

/**
 * The gun arm's pole at the hip, by the gun's kind (kindOf()): how far it goes back along the gun
 * and down, from the default's out and down (1). The flak shotgun's elbow rides higher over its
 * stock, so the right wrist bends within a man's range instead of 50 degrees toward the little
 * finger or the thumb. The rocket launcher left the hip for the shoulder (the user, 2026-12-22):
 * its elbow follows ROCKET_SHOULDER.elbow instead.
 */
export const HIP_POLE: Record<number, [number, number]> = { 4: [0, 0.4] };

/**
 * How far the gun shoulder draws back (radians, about the upright) where no turn of the elbow keeps
 * the wrist within its side bend (poleWithin()): per share of the elbow's circle it falls short,
 * and at most. It turns the upper arm's line onto the hand's.
 */
export const WRIST_BACK = [1.5, 0.3];
/** Seconds he is taken into the Jarl's fist in, and is let go of in (Runner.hung). */
export const HUNG = [0.08, 0.2];
