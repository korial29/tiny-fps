// What each boss is called: the one table the roster, the bar, the conquest and the end screen read.

/** `kazehime`, the Hyōkō capital's goddess of the wind, is to come. */
export const BOSS_NAMES = {
  dictator: 'The Dictator',
  jarl: 'The Jarl',
  dreadnought: 'The Dreadnought',
  kazehime: 'Kazehime',
} as const;

/** The end screen's line for a boss beaten. */
export const beaten = (boss: keyof typeof BOSS_NAMES): string => `${BOSS_NAMES[boss]} beaten`;
