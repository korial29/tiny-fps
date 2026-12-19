/** The game modes a room plays, capture the flag first (the default). */
export const MODES = [
  'ctf',
  'survival',
  'deathmatch',
  'zone',
  'assassination',
  'escort',
  'boss',
  'assault',
] as const;
export type GameMode = (typeof MODES)[number];

/** The mode of a rule set or of a roster's word: anything unknown plays capture the flag. */
export const modeOf = (mode: unknown): GameMode => MODES.find(m => m === mode) ?? 'ctf';
