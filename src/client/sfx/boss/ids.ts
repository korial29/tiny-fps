/**
 * The capitals' bosses since they send their guards (2027-01-01): a blow of the Jarl's axe in somebody (boss/jarl/arcs.ts); his
 * cinematic's (boss/jarl/film.data.ts): the great fire, a loop, his breath in the mask, his plates moving, two takes, the axe's
 * energy as it comes to hand, his order and his guards' answer; the other two bosses' orders. Their chunks bank them (Audio.bank()).
 */
export const BOSS_IDS = {
  JARL_HIT: 444,
  JARL_FIRE: 445,
  JARL_INHALE: 446,
  JARL_EXHALE: 447,
  JARL_PLATES_A: 448,
  JARL_PLATES_B: 449,
  JARL_HEFT: 450,
  JARL_BARK: 451,
  JARL_ANSWER: 452,
  DREAD_ORDER: 453,
  KAZE_ORDER: 454,
} as const;
