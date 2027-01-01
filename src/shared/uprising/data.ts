// The uprising's numbers (docs/UPRISING.md): proposals for the first playable version, to tune in play.
import { TICK_HZ } from '../constants/core';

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
/** Downs of the leader that win (Rules.scoreLimit). */
export const UPRISING_DOWNS = 1;
/** The leader's rank over the player's, in a ranked room: his health at most is the officer's besides (OFFICER_HP). */
export const LEADER_RANKS = 2;

/** Metres round its relay that a quarter's rebels go to: what they see or hear beyond it does not draw them there. */
export const GROUND_R = 24;
/** The same round the square, for the leader once he is out. */
export const SQUARE_R = 20;
/** Metres a rebel sees the player from, and half the angle he sees: at his post, and once he knows of him. */
export const SIGHT = 34;
export const CONE = 1.3;
export const ALERT_CONE = Math.PI;
/** Ticks he looks for a player he sees or hears no more before he goes back to his post. */
export const MEMORY_TICKS = 6 * TICK_HZ;
/** Metres a shot, a sprint, a hard landing and a blow on a relay are heard from, through the walls. */
export const SHOT_HEARD = 32;
export const SPRINT_HEARD = 9;
export const LANDING_HEARD = 12;
export const RELAY_HEARD = 20;
/** Metres from the player under which no rebel comes back, hidden from him or not. */
export const BACK_CLEAR = 7;
/** Metres from his post, and from where he looks for the player, within which he stands. */
export const POST_AT = 1.2;
export const LOOK_AT = 2;
