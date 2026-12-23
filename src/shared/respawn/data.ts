// The numbers of the wait and the place a player put down comes back at, in capture the flag and
// deathmatch (respawn/index.ts, room/haven.ts).

/** Seconds a player put down lies before he is back, in capture the flag and deathmatch (the user, 2026-12-23: 10 s; 2 before). */
export const RESPAWN_DOWN = 10;

/**
 * Metres from his own flag's base a player comes back at in capture the flag, the least and the most
 * (the user, 2026-12-23: "at random near his camp but far from the flag", so that nobody reappears
 * on the runner taking it; the figures are the main session's).
 */
export const CAMP_RING = [25, 50] as const;

/** Metres kept from every foe up, the first of these that some point of the camp has. */
export const CAMP_CLEAR = [20, 10, 0] as const;
