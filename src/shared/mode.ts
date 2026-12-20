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

/**
 * The mode a map plays when none is asked (the user, 2026-12-19: "Landfall partout"): the landing
 * on Landfall, capture the flag on the others. Capture the flag stays selectable on Landfall.
 */
export const defaultModeOn = (map?: string): GameMode => (map == 'landfall' ? 'assault' : 'ctf');

/** The mode of a rule set or of a roster's word: anything unknown plays capture the flag. */
export const modeOf = (mode: unknown): GameMode => MODES.find(m => m === mode) ?? 'ctf';
