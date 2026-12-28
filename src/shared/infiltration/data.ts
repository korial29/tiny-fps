// The infiltration's numbers (docs/INFILTRATION.md; the main session's proposal of 2026-12-28, to
// tune by the user's play). Metres, radians and seconds; the _TICKS are host ticks.
import { TICK_HZ } from '../constants/core';

/** The arena it is played on (WorldDef.fort, src/shared/fort/): the conquest's assassination. */
export const FORT_MAP = 'fort';

/** Lives the player has: the last death loses. */
export const LIVES = 3;
/** Downs of the officer that win (Rules.scoreLimit), and seconds the match lasts (Rules.timeLimit). */
export const INFILTRATION_DOWNS = 1;
export const INFILTRATION_TIME = 480;

/** The officer's bodyguards, and the guards who walk a round, one each. */
export const BODYGUARDS = 2;
export const GUARDS = 8;
/** The blue bots in all: the officer, his bodyguards, the guards. */
export const GARRISON = 1 + BODYGUARDS + GUARDS;

/** How far a guard sees a standing player by night, and what crouching and sprinting multiply it by. */
export const NIGHT_REACH = 28;
export const CROUCHED = 0.5;
export const SPRINTED = 1.35;
/** m/s over his class's run from which a player sprints, to the eye and to the ear. */
export const SPRINT_OVER = 0.5;
/** Half the angle a guard sees, in the calm, and once alerted; what an alerted one's distance is multiplied by. */
export const CONE = 1;
export const ALERT_CONE = 1.4;
export const ALERT_REACH = 1.4;
/** Metres under the eyes of who is looked at that the line of sight ends: at his shoulders. */
export const SHOULDERS = 0.2;

/** Seconds in sight that fill a doubt at arm's length and at the end of a guard's sight: about 1 s half-way. */
export const FILL_NEAR = 0.25;
export const FILL_FAR = 1.75;
/** Seconds a full doubt takes to empty out of sight. */
export const EMPTY = 4;
/** The doubt from which a guard goes to look: a noise fills it as far. */
export const HALF = 0.5;

/** Ticks a guard in doubt stands turned to what he saw or heard, stays there once he got to it, and looks for it at most. */
export const HALT_TICKS = 0.6 * TICK_HZ;
export const LOOK_TICKS = 3 * TICK_HZ;
export const LOOK_MAX = 15 * TICK_HZ;

/** Metres a shot, a blast, a sprint and a hard landing are heard from, through the walls. */
export const SHOT_HEARD = 45;
export const BLAST_HEARD = 60;
export const SPRINT_HEARD = 9;
export const LANDING_HEARD = 12;
/** m/s of a landing from which it is heard: a drop of about 2 m, unless it is rolled out. */
export const LANDING_HARD = 9;
/** Ticks before a guard places a noise again: he does not follow a sprinter step by step by ear. */
export const HEAR_TICKS = TICK_HZ;

/** How far a body lying is seen, and how many ticks between two looks of a guard for one. */
export const BODY_REACH = 16;
export const BODY_EVERY = 6;
/** Metres a guard hit out of nowhere looks the way the blow came from: he knows the side, not the place. */
export const HIT_GUESS = 12;

/** Metres round the guard who raises it that an alarm calls the others, and ticks with nobody seeing the player that end it. */
export const ALARM_R = 40;
export const CALM_TICKS = 20 * TICK_HZ;
/** Metres from the last place seen where the search round it starts, or ticks on the way there. */
export const SEARCH_AT = 3;
export const SEARCH_AFTER = 8 * TICK_HZ;
/** Ticks at each point of the search, the nearest and the farthest ring of them, and the turn from one to the next (the golden angle). */
export const SEARCH_TICKS = 3 * TICK_HZ;
export const SEARCH_RINGS = [5, 9, 13];
export const SEARCH_TURN = 2.4;

/** Ticks a guard gives a point of his round he cannot get to before he goes on to the next, and how fast his look turns, radians a tick. */
export const ROUND_MAX = 40 * TICK_HZ;
export const GUARD_TURN = 0.07;
/** Metres from what he goes to look at where a guard stops. */
export const LOOK_AT = 1.5;
/** Ticks a guard stops at each point of his round, metres from it he has got there, and how far his look sweeps there, how slowly. */
export const ROUND_STOP = 1.2 * TICK_HZ;
export const ROUND_AT = 1.2;
export const ROUND_SWEEP = 0.6;
export const LOOK_SWEEP = 1.2;
export const SWEEP_SLOW = 40;
/** Metres from the officer his bodyguards stand, and the angle off his look. */
export const FLANK_R = 2.2;
export const FLANK_YAW = 2;

/** m/s a guard walks his round at, and one in doubt, or the officer on his way to his shelter. */
export const WALK = 1.9;
export const BRISK = 3.6;

/** Silent kill: the angle off a guard's look from which the player is behind him. */
export const BEHIND = 1.9;

/** The officer is known once the player has had him within these metres and this angle of his look, in sight; ticks between two tries. */
export const SPOT_REACH = 45;
export const SPOT_CONE = 0.5;
export const SPOT_EVERY = 6;

/** Seconds the match's first line stays on the player's screen. */
export const LINE_TIME = 8;
