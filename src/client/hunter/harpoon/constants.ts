/**
 * Seconds the harpoon takes to unfold as it comes to hand (drawHarpoon()'s `open`, eased): slow
 * enough to be seen (the user, 2026-11-24), SOUND.HARPOON_OPEN timed on it.
 */
export const HARPOON_DRAW = 1.1;
/** Metres a fired bolt is drawn leaving the muzzle; past this the flying ball alone shows it. */
export const HARPOON_GONE = 1.2;
/** Metres behind its seat the next bolt starts as it feeds in. */
export const HARPOON_BACK = 0.9;
/** The share of the harpoon's reload (swapOf()) at which the next bolt starts in, and its sound. */
export const HARPOON_RACK = 0.35;
/** Seconds the fired bolt takes to leave the drawn tube (HARPOON_GONE). */
export const HARPOON_OUT = 0.09;
