// The Jarl's axe in flight as it is drawn (flight.ts, docs/JARL.md "Throw"): the rule's numbers, its
// pace, its range and its height, are shared/boss/jarl/data.ts THROW's. Metres, seconds, radians.

export const FLIGHT = {
  /**
   * Its spin, radians a second: two turns a second, heavy. Tumbling head over end about an axis
   * `lean` off level: from ahead it sweeps THROW's own lane, 0.9 m either side, and keeps off the floor.
   * `askew` of its way: its blade shows its face, not its edge alone, to who has it coming.
   */
  spin: 12.5,
  lean: 0.7,
  askew: -0.5,
  /** How long the hand that threw it still tells its place and its turn. */
  leaves: 0.28,
  /** The time from his hand at which it begins to go to the hand itself, coming home. */
  homes: 0.2,
  /** How long it takes to his hand once the host has it there; and far off, his bar emptied under it. */
  shut: 0.05,
  called: 0.22,
  /** How far from his hand `called` is for: nearer, `shut`. */
  far: 2.5,
  /** The longest it runs on past the last snapshot. */
  lead: 0.15,
  /** How fast it goes to where the snapshots have it, and its spin to the one that ends in his hand (a second). */
  pull: 14,
  phase: 3.5,
} as const;
