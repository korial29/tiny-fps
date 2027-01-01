// The beats of a boss's execution (docs/WEAPON.md), ticks of the lock: his killer's blows (glory/boss/)
// and what they do to him (the bosses' own acts) fall on the same ones. Numbers alone: both are in
// chunks of their own.

export const BLOWS = {
  /** The first blow is home: the fist in his belly, the blade in his chest. */
  HOME: 36,
  /** It starts to leave him: the fist, the blade. */
  OUT: [46, 52],
  /** The left hand reaches for his head, and has it. */
  GRAB: [50, 59],
  /** The last one lands, on his face or his shoulder; the lock ends two ticks later. */
  LAST: 86,
} as const;
