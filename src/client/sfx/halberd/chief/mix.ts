// When and how loud what the guards' chief does in his specials is heard (index.ts); what it sounds like is slam.ts's, crescent.ts's and whirl.ts's.

/** Seconds past which a moment is no longer worth its sound: the page was away. */
export const LATE = 0.2;
/** Seconds before a blow that its sound starts, its loudest then the blow itself; the whirl's sweep before the blade is by. */
export const LEAD = { cut: 0.09, pass: 0.1 };
/** Of the warning again, for a second blow below half his health: dB, under the first blow it starts on, not to pile up on it (2026-12-31). */
export const AGAIN = -4;

/** A sound that goes with a thing in flight, or with him: its level over levels.ts's, dB, and the metres within which it is whole. */
export interface Gone {
  db: number;
  near: number;
  /** Its pitch as it comes and as it goes away, a share up and down: far more than the air does, to be heard to pass. */
  bend: number;
  /** How much steeper than the inverse law it falls off: 1, as it. */
  steep: number;
}
export const RING_HEARD: Gone = { db: 0, near: 2, bend: 0.16, steep: 1.3 };
export const BLADE_HEARD: Gone = { db: 0, near: 2, bend: 0.24, steep: 1.2 };
export const WHIRL_HEARD: Gone = { db: 0, near: 2.5, bend: 0, steep: 1 };
/** A loop's level follows what it is asked for this late, seconds (audio.ts Loop): it is asked for that much ahead. */
export const LAG = 0.08;
/** Metres up a flying crescent and a ring are heard from; over how many seconds each fades in as it leaves. */
export const LOW = 0.5;
export const RISES = 0.06;

/** What wounds him is known by what was this near to him, metres: the ring, the crescent, the whirl round its own reach. */
export const TOUCHED = { ring: 1.2, blade: 2, whirl: 1.2 };
/** A crescent sent back bursts on him when it is gone this near to him, metres. */
export const HOME = 3.2;

/** His grunts: dB over the voices' level and how they fade with distance, metres up him, seconds one starts before its blow. */
export const GRUNT = { db: 12, pain: 15, tall: 1.7, lead: 0.11 };
export const CARRIES = [
  [2, 0],
  [8, -3],
  [16, -8],
  [30, -20],
] as const;
