// The landing's numbers (mode 'assault', docs/ASSAULT.md). The mode, its phases (the bunkers, then
// the summit), the barge waves and the two rounds with sides swapped are the user's (2026-12-19);
// the figures are the main session's, on the user's delegation the same day (issue #968).

/** The team that attacks the first round (red); blue attacks the second, the sides swapped. */
export const FIRST_ATTACK = 0;

/** The rounds of a match, the sides swapped between them. */
export const ROUNDS = 2;

/** Seconds a round lasts at most: it ends sooner when the attackers take the summit. */
export const ROUND = 360;

/** Seconds between two barge waves: a wave sets out on each lane every WAVE seconds of the round. */
export const WAVE = 10;

/** Seconds a barge runs from its lane's start to its grounding, where the ramp drops. */
export const RUN = 6;

/**
 * The slots of a barge, standing, in metres in its frame: [across, back], `across` to the right of
 * its heading, `back` behind the bow (BargeLane.to). Four runners a barge, two by two.
 */
export const SLOTS: readonly (readonly [across: number, back: number])[] = [
  [-0.8, 2.5],
  [0.8, 2.5],
  [-0.8, 4.1],
  [0.8, 4.1],
];

/** Seconds a bunker's zone must be held by the attackers alone, in total, for the bunker to fall. */
export const TAKE = 15;

/** Seconds the summit must be held by the attackers alone, in total, once unlocked, to win the round. */
export const HOLD = 20;

/** Seconds a defender lies down before he comes back at the rear (Assault.rear). */
export const DEFEND_DOWN = 5;

/** How high a zone (HoldZone) reaches over its foot, metres: a body whose feet are higher is out. */
export const HOLD_H = 4;

/** How far under a zone's foot feet still count, metres: the hill slopes away round it. */
export const HOLD_BELOW = 2;

/**
 * Rules.timeLimit in this mode, seconds: both rounds and a second to spare. The rounds end the match
 * themselves (Assault.done), never this clock.
 */
export const ASSAULT_TIME = ROUNDS * ROUND + 2;

/** No summit taken: the round's time on the wire (AssaultState.first) and in Assault.took. */
export const NONE = -1;
