// The escort mode's numbers (mode 'escort', vip/: "a VIP that moves only near the player", agreed
// by the user on 2026-12-18; the rules and figures set by the main session on the user's
// delegation, 2026-12-19). The folder is vip/, as escort/ holds the conquest officers' escorts.

/** The team that escorts the VIP (red): he is one of its bots. */
export const ESCORTS = 0;

/** The team that stops him (blue). */
export const STOPPERS = 1;

/** Metres from the VIP within which a living escort (not himself) lets him walk on; else he stops and crouches. */
export const ESCORT_R = 6;

/** Metres from blue's flag stand (the extraction) at which the VIP is out and red wins. */
export const EXTRACT_R = 2;

/** Times the VIP must be downed for blue to win (Rules.scoreLimit in this mode). */
export const VIP_DOWNS = 3;

/** Seconds a match lasts (Rules.timeLimit in this mode): at its end blue wins; no draw. */
export const ESCORT_TIME = 300;

/**
 * The VIP's health over his class's (kit.ts): double. 8 becomes 16, a xenomorph's 12 becomes 24,
 * inside the snapshot's 5 bits of health (protocol/encode.ts).
 */
export const VIP_HP = 2;

/**
 * The VIP's walking pace, metres a second (a runner's is RUN_SPEED, 6): his kit's run. He keeps the
 * sprint, the dash and the double jump of his class for the run-ups and leaps of his route alone
 * (Highline's is roofs apart), never on the walk (bot/vip/).
 */
export const VIP_PACE = 3.5;

/** Metres from the route a VIP's place still counts toward his progress along it. */
export const ROUTE_NEAR = 3;

/**
 * Metres past his progress so far that a stretch of the route may start and still count: a route
 * that passes under or beside a later stretch does not jump him forward.
 */
export const ROUTE_AHEAD = 10;

/** Metres from the VIP beyond which his team's bots close in on him (bot/vip/), inside ESCORT_R. */
export const FOLLOW_R = 3.5;
