// The Jarl's cinematic in time (docs/JARL.md "The start and the end"), seconds into its 9 (shared/boss/wave.ts INTRO): his
// acting (jarl/acts/command.ts), his guards' (jarl/guards.ts), its camera (data.ts) and its sounds are all timed by these.
export const BEATS = {
  /** He hears them: his breath stops, his head comes up. */
  hears: 1.35,
  /** His head round over his left shoulder, and there. */
  glances: [1.7, 2.2],
  /** His whole weight comes round after it, and stands. */
  turns: [2.55, 4.85],
  /** His feet down as he turns, each a tread: left, right, by turns. */
  treads: [3.05, 3.5, 3.95, 4.42, 4.82],
  /** His axe off his shoulder, and his left hand shut on its haft. */
  hefts: [4.0, 5.05],
  /** He looks the player over, and has seen enough. */
  looks: [5.15, 6.6],
  /** The order: he winds it up, throws his arm out, and it is out. */
  winds: 6.95,
  throws: 7.95,
  ordered: 8.13,
  /** Seconds from his order's beginning to his arm thrown out when it is given alone, the cinematic skipped (jarl/acts/data.ts COMMAND.wound). */
  alone: 0.42,
  /** The camera's cuts. */
  cuts: [3.3, 6.55],
} as const;
