// The landing's storm (index.ts), as SOUND has it (sfx/sounds.ts): numbers alone, for the main bundle to know them by.
export const STORM_IDS = {
  /**
   * The storm over the landing (the user, 2026-12-31: "rain and thunder, a storm"): the rain on the sand, the same drumming
   * on a roof, the swell and the wind, looped; three cracks of a near thunder, two rolls behind them, three of a far one.
   * Their chunk banks them (Audio.bank()).
   */
  STORM_RAIN: 404,
  STORM_ROOF: 405,
  STORM_SEA: 406,
  STORM_WIND: 407,
  STORM_CRACK_A: 408,
  STORM_CRACK_B: 409,
  STORM_CRACK_C: 410,
  STORM_ROLL_A: 411,
  STORM_ROLL_B: 412,
  STORM_FAR_A: 413,
  STORM_FAR_B: 414,
  STORM_FAR_C: 415,
  /**
   * Round the first barge (burst.ts; the user, 2026-12-31): a shell in the water beside the hull, three takes, played where it
   * bursts; the hull knocked, two takes, played centred for who stands on its deck.
   */
  STORM_BURST_A: 416,
  STORM_BURST_B: 417,
  STORM_BURST_C: 418,
  STORM_KNOCK_A: 419,
  STORM_KNOCK_B: 420,
} as const;
