// The caves' sounds (render.ts), as SOUND has them (sfx/sounds.ts): numbers alone, for the main bundle to know them by.
export const CAVES_IDS = {
  /**
   * The caves' (caves/; the user, 2026-12-28): one of the brood about to drop on him, claws on the rock, the grit
   * they loosen, a throat's rattle; drops on stone and in a pool, the shafts' wind, the stream and its fall, looped;
   * the clearing's insects, looped, and two birds; the marine taken across the chasm, his shots, the crawler's leap,
   * his yell, his scream, his body on the rock, what rises in it, his weapon down the chasm; the ship's engines,
   * looped, its ramp, its rotors, its flight and its skids on the ground. Their chunk banks them (Audio.bank()).
   */
  CAVES_WARN: 309,
  CAVES_CLAWS: 310,
  CAVES_GRIT: 311,
  CAVES_RATTLE: 312,
  CAVES_DRIP: 313,
  CAVES_PLINK: 314,
  CAVES_WIND: 315,
  CAVES_STREAM: 316,
  CAVES_FALL: 317,
  CAVES_INSECTS: 318,
  CAVES_BIRD: 319,
  CAVES_CHIRP: 320,
  CAVES_SHOT: 321,
  CAVES_LEAP: 322,
  CAVES_YELL: 323,
  CAVES_SCREAM: 324,
  CAVES_THUD: 325,
  CAVES_GURGLE: 326,
  CAVES_CLATTER: 327,
  CAVES_ENGINE: 328,
  CAVES_RAMP: 329,
  CAVES_SPIN: 330,
  CAVES_LIFT: 331,
  CAVES_LAND: 332,
  /**
   * The own feet in the caves (caves/feet.ts; the user, 2026-12-29): STEP, WADE, JUMP, DOUBLE and LAND with the rock's echo in
   * them, a passage's then a big hall's.
   */
  CAVES_STEP: 333,
  CAVES_STEP_HALL: 334,
  CAVES_WADE: 335,
  CAVES_WADE_HALL: 336,
  CAVES_JUMP: 337,
  CAVES_JUMP_HALL: 338,
  CAVES_DOUBLE: 339,
  CAVES_DOUBLE_HALL: 340,
  CAVES_FEET: 341,
  CAVES_FEET_HALL: 342,
} as const;
/** The way out of the gorge blown and buried behind him (rockfall/; the user, 2026-12-31). */
export const ROCKFALL_IDS = { CAVES_ROCKFALL: 393 } as const;
