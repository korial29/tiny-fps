// The bots' numbers in assassination (bot/assassination/, mode 'assassination'; the behaviour and
// the figures set by the main session on the user's delegation, 2026-12-19). Tuned on Highline's
// bot-only rounds (8 bots, skills 0 to 7, three rounds each): with the first figures (the officer's
// spots within 24 m of his base, flight at half health, no pause after a down) red won 16 rounds of
// 16; a deathmatch hunt, as before these bots, 14 of 16. The figures below give red 13 of 24, 1.50
// downs a round (2026-12-19).
import { TICK_HZ } from '../../constants/core';

/** The defenders' bots nearest their officer that keep by him as his guards ('bodyguard'). */
export const GUARDS = 2;

/**
 * The share of the attackers' bots, rounded down, that fight the nearest guard or interceptor
 * ('engage') rather than hunt the officer ('hunt'): one in three (the main session on the user's
 * delegation, 2026-12-19; one in two gave red 13 rounds of 16 to 11).
 */
export const ENGAGE_SHARE = 1 / 3;

/**
 * Metres from the officer a guard stands, toward the threat, and the angle either side of it the
 * two guards spread over (radians): a few metres, between him and the nearest attacker, apart
 * enough that one blast does not take both.
 */
export const GUARD_R = 5;
export const GUARD_SPREAD = 0.6;

/**
 * Metres round the officer within which an interceptor runs at the attacker nearest him; past it,
 * it waits SCREEN metres from the officer toward that attacker, between them. INTERCEPT_R takes in
 * the whole of Highline (240 m): the interceptors meet the attackers on their way, far from the
 * officer (120 m gave red 18 rounds of 24 to 13).
 */
export const INTERCEPT_R = 250;
export const SCREEN = 12;

/**
 * The officer's spots round his base: rings SPOT_IN to SPOT_OUT metres off it, one every SPOT_STEP
 * metres, SPOT_RAYS points a ring, on the mesh. He holds the one farthest from the attackers; a
 * wide ring lets him leave his base's roof, a dead end where they cornered him (within 24 m, red
 * won every round).
 */
export const SPOT_IN = 4;
export const SPOT_OUT = 148;
export const SPOT_STEP = 8;
export const SPOT_RAYS = 24;

/**
 * Metres a spot counts nearer the attackers per metre of his walk there (he keeps to a spot rather
 * than run across the roofs for a metre's gain), and metres it counts farther when the nearest
 * attacker's eye cannot see it (cover).
 */
export const SPOT_WALK = 0.3;
export const SPOT_COVER = 30;

/** Ticks between two choices of the officer's spot (half a second). */
export const SPOT_EVERY = 30;

/**
 * The share of his health at most under which the officer flees ('flee', urgent): away from the
 * attackers to a health pack within FLEE_PACK metres that he is nearer than they are, else to the
 * spot farthest from them. Holding his spot or fleeing, he fights only when cornered: an attacker
 * within CORNER metres. A flight from three quarters of his health gave red 13 rounds of 16 to 8;
 * a corner of 8 m, 16 rounds of 24 to 13.
 */
export const FLEE_HP = 0.5;
export const FLEE_PACK = 40;
export const CORNER = 12;

/**
 * The attackers' regroup ('regroup') while the officer is down and REGROUP_TICKS after he went down:
 * at the point of the mesh REGROUP metres off his base toward theirs, on his respawn's side, far
 * enough that he stands up out of their fire. Without it they shot him again as he stood up by his
 * base (8 s gave red 15 rounds of 16, 30 s 11; 40 s no fewer; 100 m no fewer than 80).
 */
export const REGROUP = 80;
export const REGROUP_TICKS = 30 * TICK_HZ;

/**
 * Metres round the officer within which a guard with a blade or claws runs at an attacker it sees
 * close by (prey()): past it, it keeps by him.
 */
export const GUARD_HUNT = 10;
