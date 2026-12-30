// How the marine's pistol and rifle are played (combat/gunfire.ts), apart from their recipes, which stay
// in the weapons' chunk: this file is in the entry.

/** dB over the weapons' bus (LEVELS in ../../audio.ts): the own shot, centred, then another's where he is. */
export const SHOT_DB = { pistol: [-3.85, -0.95], rifle: [-5.5, -3.5] } as const;
/** The reloads' and their last click's, the own and another's alike: clearly under that gun's shot (the user, 2026-12-30). */
export const RELOAD_DB = { pistol: -1.2, rifle: -3.2 } as const;
export const READY_DB = { pistol: -2.5, rifle: -3.5 } as const;
/** How far a shot's pitch strays either way: more is heard as a toy. */
export const DRIFT = 0.015;
/** How many takes of a shot there are. */
export const TAKES = 4;
