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
  // Tactics (the user, 2026-12-21): the tactics view's match (demo/rts/mount.ts) from the title
  // page's Battle, as the conquest's offensive plays it; its room itself plays capture the flag.
  // Multiplayer opened 2026-12-21 (lot 7): commander against commander on a server's tactics room
  // (src/server/tactics.ts), offered in both pickers.
  'tactics',
] as const;
export type GameMode = (typeof MODES)[number];

/**
 * The maps offered in some modes alone, by key, their default first: the insurgent city (the user,
 * 2027-01-01), with capture the flag since the same day though its two sides are not mirrored (revolt/ctf.ts).
 * Every other map is offered in all.
 */
export const SOME_MODES: Readonly<Record<string, readonly GameMode[]>> = {
  revolt: ['deathmatch', 'survival', 'ctf'],
};

/** Whether the menus, a room's next map and a server's settings offer `map` in `mode`. */
export const playsOn = (mode: GameMode, map = ''): boolean =>
  !Object.hasOwn(SOME_MODES, map) || SOME_MODES[map].includes(mode);

/**
 * The mode a map plays when none is asked (the user, 2026-12-19: "Landfall partout"): the landing
 * on Landfall, its first on a map of some modes alone, capture the flag on the others. Capture the flag
 * stays selectable on Landfall.
 */
export const defaultModeOn = (map = ''): GameMode =>
  map == 'landfall' ? 'assault' : Object.hasOwn(SOME_MODES, map) ? SOME_MODES[map][0] : 'ctf';

/** The mode of a rule set or of a roster's word: anything unknown plays capture the flag. */
export const modeOf = (mode: unknown): GameMode => MODES.find(m => m === mode) ?? 'ctf';
