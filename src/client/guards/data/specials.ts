// The guards' chief's body through his three special attacks (moment.ts; the user, 2026-12-30: "good for the chief and his attacks"),
// whose keys are in slam.ts, crescent.ts and whirl.ts: seconds from the start of each, whose blows are the rule's own
// (shared/caves/chief/data.ts). He stands on his rest pose, not the gait's (move.ts): a moment is all of him.
/** How long each part's lag (LATE, moves.ts) is in these, seconds to its one; how near a blow it is all gone by. */
export const LAGS = { by: 0.9, near: 0.14 };
/** How fast he comes off the gait's legs on his own, and back, a second. */
export const OWN = 9;
/** The left fist on his thigh, by the seconds from the end of the whirl: 0 on the shaft, 1 there. */
export const PROPS: readonly (readonly [at: number, on: number])[] = [
  [0.3, 0],
  [0.54, 1],
  [1.08, 1],
  [1.3, 0],
];
/** Out of breath: so many a second at first and at the end; how far each opens the chest and the spine (degrees), lifts his hips (metres) and his collarbones (degrees). */
export const HEAVE = { hz: [1.75, 1.15], chest: 6, spine: 3.5, head: 4, hips: 0.014, collar: 7 };
/**
 * His feet as he turns: each stands for half a turn under the hip that is over it, the other coming round; how far from the line he
 * goes along, how far ahead of him and behind at the most, how high it comes; the turn it keeps to the ground (degrees), its heel up as it leaves; how
 * much of its half turn it stays put for, on the ball the rest.
 */
export const PIVOT = { off: 0.16, stays: 0.5, most: 0.35, lift: 0.11, yaw: 32, heel: 24 };
