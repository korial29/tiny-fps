// The landing's storm (index.ts), as SOUND has it (sfx/sounds.ts): numbers alone, for the main bundle to know them by.
export const STORM_IDS = {
  /**
   * The storm over the landing (the user, 2026-12-31: "rain and thunder, a storm"): the rain on the sand, the same drumming
   * on a roof, the swell and the wind, looped; three cracks of a near thunder, two rolls behind them, three of a far one.
   * Their chunk banks them (Audio.bank()).
   */
  STORM_RAIN: 394,
  STORM_ROOF: 395,
  STORM_SEA: 396,
  STORM_WIND: 397,
  STORM_CRACK_A: 398,
  STORM_CRACK_B: 399,
  STORM_CRACK_C: 400,
  STORM_ROLL_A: 401,
  STORM_ROLL_B: 402,
  STORM_FAR_A: 403,
  STORM_FAR_B: 404,
  STORM_FAR_C: 405,
  /**
   * Round the first barge (burst.ts; the user, 2026-12-31): a shell in the water beside the hull, three takes, played where it
   * bursts; the hull knocked, two takes, played centred for who stands on its deck.
   */
  STORM_BURST_A: 406,
  STORM_BURST_B: 407,
  STORM_BURST_C: 408,
  STORM_KNOCK_A: 409,
  STORM_KNOCK_B: 410,
} as const;
