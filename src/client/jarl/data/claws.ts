// The Jarl's hands and claw gauntlets as numbers (claws.ts): in the hand joint's frame, the fingers
// down -y, the back of the hand out along x, the thumb at -z. Metres.

/** How closed his hands are (right, left): round the haft, open to grab, the claws' fists. */
export const CURLS = { haft: [0.9, 0.9], open: [0.28, 0.34], fist: [1, 1] };
/** The plate on the back of the hand: from the wrist to past the knuckles, half its width there, how far out it is, how much it bows round the hand. */
export const GAUNTLET = { y: [0.05, -0.17], z: [0.05, 0.078], x: [0.052, 0.062], bow: 0.03 };
/** The three blades, straight: how far out, from where and how long past the knuckles, how tall from back to edge, half their thickness, where across. */
export const BLADES = {
  x: 0.074,
  from: -0.06,
  long: 0.62,
  tall: 0.05,
  thick: 0.0075,
  /** How much of it from its edge is energy. */
  steel: 0.42,
  z: [-0.052, 0, 0.052],
};
