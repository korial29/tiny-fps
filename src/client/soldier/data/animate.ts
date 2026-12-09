// The runners' animation as numbers (animate.ts plays it).

/** A blow taken: seconds it lasts, and how far it throws the head and the chest back (radians). */
export const FLINCH = [0.35, 0.45, 0.12];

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
