// Assassination's numbers (assassination/, the mode agreed by the user on 2026-12-18; the figures set
// by the main session on the user's delegation, 2026-12-19).

/** The team that hunts the officer (red). */
export const ATTACKERS = 0;

/** The team that guards him (blue): its officer is one of its players. */
export const DEFENDERS = 1;

/** Times the officer must be downed for the attackers to win the round (Rules.scoreLimit in this mode). */
export const OFFICER_DOWNS = 2;

/** Seconds a round lasts (Rules.timeLimit in this mode): at its end the defenders win; no draw. */
export const ASSASSINATION_TIME = 240;

/**
 * The officer's health over his class's (kit.ts): half as much again, as no rank lifts it outside
 * conquest (the champion's extra health is his rank's). 8 becomes 12, a xenomorph's 12 becomes 18,
 * inside the snapshot's 5 bits of health (protocol/encode.ts).
 */
export const OFFICER_HP = 1.5;
