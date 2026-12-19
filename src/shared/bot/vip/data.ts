// The bots' numbers in escort (bot/vip/, mode 'escort'; the behaviour and the figures set by the
// main session on the user's delegation, 2026-12-19). Distances along the route are metres along
// the VIP's route (vip/route.ts) from where he stands now. Tuned on Highline's first rounds (8 bots,
// skills 0 to 7): step 1's stopgap lost all 8 at 47 %; with these figures red won 3 of 8, and on
// the bench (6 matches of 8 minutes) first rounds 3 to 3, all rounds blue 10 of 14 (2026-12-19).
import { TICK_HZ } from '../../constants/core';

/** Red's bots nearest the VIP that keep by him as his guards ('bodyguard'), inside ESCORT_R. */
export const GUARDS = 2;

/**
 * The guard ahead stands GUARD_AHEAD metres on along the route and GUARD_SIDE to its side, off
 * the VIP's own way; the other GUARD_BEHIND metres back along it and GUARD_SIDE to the other side.
 * Both well inside ESCORT_R (6 m), so that a guard caught a metre or two off its spot still lets
 * him walk on.
 */
export const GUARD_AHEAD = 3.5;
export const GUARD_BEHIND = 2.5;
export const GUARD_SIDE = 1.5;

/** Metres on along the route of the point the VIP's way is reckoned toward (wayOf()). */
export const WAY_LOOK = 8;

/**
 * Metres before a leg of the route (a run-up, a leap: Route.legs) from which the guards make for its
 * end with the VIP rather than for their spots by him (landingOf()).
 */
export const LEG_NEAR = 3;

/**
 * Metres from the VIP within which a guard makes for a leg's end with him: farther, it catches him
 * up first. From afar the nav's quickest way to the leg's end is often another (Highline's lower
 * roofs), and he waited alone at the run-up.
 */
export const LEG_WITH = 5;

/**
 * Metres round the VIP within which a guard with a blade or claws runs at an enemy it sees close
 * by, and takes a health pack or its home rack: past it, it keeps by him.
 */
export const GUARD_HUNT = 6;
export const GUARD_MEND = 8;

/**
 * Red's other bots scout ahead ('scout'): the k-th of them, by id, SCOUT_AHEAD + k × SCOUT_STEP
 * metres on along the route from the VIP, clearing the next stretch. Within HIGH_R metres of the
 * route's end, they take the high ground near the extraction instead (highGround()).
 */
export const SCOUT_AHEAD = 18;
export const SCOUT_STEP = 10;
export const HIGH_R = 45;

/**
 * The high ground near the extraction: the HIGH_SPOTS highest points of the mesh on rings HIGH_IN
 * to HIGH_OUT metres round it, one every HIGH_STEP metres, HIGH_RAYS points a ring.
 */
export const HIGH_SPOTS = 4;
export const HIGH_IN = 6;
export const HIGH_OUT = 30;
export const HIGH_STEP = 6;
export const HIGH_RAYS = 16;

/** Metres above the extraction from which the floor under each point of the rings is looked for. */
export const HIGH_UP = 10;

/** Metres round the VIP's comeback spot (Convoy.spot()) at which red's bots hold while he is down. */
export const HOLD_R = 3;

/**
 * The share of blue's bots, rounded down, nearest the VIP that harass his guards ('harass'): one
 * in three. The others lie in ambush on his route ahead ('ambush').
 */
export const HARASS_SHARE = 1 / 3;

/**
 * The k-th ambusher, by id, waits by the point AMBUSH_AHEAD + k × AMBUSH_STEP metres on along the
 * route from the VIP: at a point of the mesh AMBUSH_SIDE metres off it (AMBUSH_RAYS round it) that
 * the VIP's eye cannot see and that sees the route there, else at the route itself. 30 m on and 6 m
 * off, by the route, gave blue no fewer first rounds (8 of 8 as 45 and 12, before the regroup).
 */
export const AMBUSH_AHEAD = 45;
export const AMBUSH_STEP = 10;
export const AMBUSH_SIDE = 12;
export const AMBUSH_RAYS = 8;

/**
 * Within DEFEND_R metres of the route's end, all of blue falls back to defend the extraction
 * ('defend', urgent): the k-th of n on a ring DEFEND_SPOT metres round it. 25 m gave blue 8 first
 * rounds of 8 to 7: the VIP fell on the last run-up, to ambushers on the extraction's roof.
 */
export const DEFEND_R = 45;
export const DEFEND_SPOT = 6;

/**
 * Ticks after each down of the VIP that blue leaves him to come back (on his comeback spot, among
 * those who downed him): no blade's run at prey, no harass, every bot to its ambush ahead. Without
 * it, blades downed him twice at the same spot, a few seconds apart; with it red won 3 first rounds
 * of 8 to 1, as assassination's regroup did for its officer.
 */
export const REGROUP_TICKS = 10 * TICK_HZ;

/**
 * The share of its sight by which a blue bot counts the VIP nearer when it chooses whom to fight
 * (combat.ts fight()): 1 puts him with a carrier of its flag, first in sight. 1, 0.5 and 0 each gave
 * blue 7 first rounds of 8, before the regroup.
 */
export const VIP_FIRST = 0.5;

/** The share of its sight by which a red bot counts nearer a foe within NEAR (12 m) of the VIP. */
export const VIP_GUARD = 1;

/** Ticks between two choices of a scout's or an ambusher's spot (half a second). */
export const SPOT_EVERY = 30;
