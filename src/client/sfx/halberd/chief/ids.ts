// The sounds of the guards' chief in his special attacks (render.ts), as SOUND has them (sfx/sounds.ts): numbers alone, for
// the main bundle; the caves' chunk makes and banks them.
export const CHIEF_IDS = {
  /** The slam: he loads it crouched, leaps, strikes; its ring over the ground, a loop. */
  CHIEF_SLAM_WIND: 361,
  CHIEF_SLAM_LEAP: 362,
  CHIEF_SLAM: 363,
  CHIEF_RING: 364,
  /** The crescent: held back, let go; it flies, a loop; a katana sends it back, it bursts on him. */
  CHIEF_CUT_WIND: 365,
  CHIEF_CUT: 366,
  CHIEF_BLADE: 367,
  CHIEF_RETURN: 368,
  CHIEF_BURST: 369,
  /** The whirl: it gathers speed, turns, a loop, sweeps by once a turn, strikes the player, runs down; then he has no breath left. */
  CHIEF_WHIRL_WIND: 370,
  CHIEF_WHIRL: 371,
  CHIEF_WHIRL_PASS: 372,
  CHIEF_WHIRL_HIT: 373,
  CHIEF_WHIRL_OFF: 374,
  CHIEF_WINDED: 375,
  /** He comes alone, as his bar appears. */
  CHIEF_COMES: 376,
} as const;
