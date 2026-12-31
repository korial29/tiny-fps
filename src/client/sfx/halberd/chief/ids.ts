// The sounds of the guards' chief in his special attacks (render.ts), as SOUND has them (sfx/sounds.ts): numbers alone, for
// the main bundle; the caves' chunk makes and banks them.
export const CHIEF_IDS = {
  /** The slam: he loads it crouched, leaps, strikes; its ring over the ground, a loop. */
  CHIEF_SLAM_WIND: 377,
  CHIEF_SLAM_LEAP: 378,
  CHIEF_SLAM: 379,
  CHIEF_RING: 380,
  /** The crescent: held back, let go; it flies, a loop; a katana sends it back, it bursts on him. */
  CHIEF_CUT_WIND: 381,
  CHIEF_CUT: 382,
  CHIEF_BLADE: 383,
  CHIEF_RETURN: 384,
  CHIEF_BURST: 385,
  /** The whirl: it gathers speed, turns, a loop, sweeps by once a turn, strikes the player, runs down; then he has no breath left. */
  CHIEF_WHIRL_WIND: 386,
  CHIEF_WHIRL: 387,
  CHIEF_WHIRL_PASS: 388,
  CHIEF_WHIRL_HIT: 389,
  CHIEF_WHIRL_OFF: 390,
  CHIEF_WINDED: 391,
  /** He comes alone, as his bar appears. */
  CHIEF_COMES: 392,
  /** Beaten, he vanishes: the current drawn in round him for a second, the blow, what crackles after it. */
  CHIEF_VANISH: 443,
} as const;
