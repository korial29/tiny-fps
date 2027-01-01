// The uprising's numbers (docs/UPRISING.md): proposals for the first playable version, to tune in play.

/** The arena's key in the map registry. */
export const REVOLT_MAP = 'revolt';
export const RELAYS = 3;
/** Rebels on their feet at most in each quarter. */
export const REBELS_EACH = 3;
/** The garrison of bots: three quarters and the leader. */
export const REBELS = RELAYS * REBELS_EACH + 1;
export const LIVES = 3;
/** Seconds before a dead rebel comes back while his relay is up. */
export const REBEL_BACK = 8;
/** Melee blows that break a relay. */
export const RELAY_BLOWS = 3;
/** Seconds the player has. */
export const UPRISING_TIME = 600;
