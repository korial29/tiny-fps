// The fall of a gun let go of (soldier/loose.ts).
export const FALLS = {
  /** m/s². */
  g: 9.8,
  /** The gun's middle in the hand's frame, metres: past the fingers and ahead. */
  heart: [0, -0.08, -0.12],
  /** Its middle over the floor as it lies on its side, metres. */
  lies: 0.05,
  /** The hop off the floor: seconds, metres. */
  hop: [0.16, 0.05],
  /** Turned flat on the floor meanwhile, radians. */
  spin: 1.1,
} as const;
