// The landing's storm (the user, 2026-12-31): its numbers, shared by what is drawn and what is heard.

/** When lightning strikes and how it flashes (strikes.ts). */
export const STRIKE = {
  /** Seconds of a slot: one strike at most in each, somewhere in its first `spread` seconds. */
  slot: 11,
  spread: 7,
  /** The share of slots with a strike. */
  chance: 0.75,
  /** Metres from the eye, nearest and farthest: most are far (the draw is squared from the far end). */
  near: 350,
  far: 3200,
  /** Radians either side of straight out to sea (-x) it may stand at. */
  arc: 1.9,
  /** Seconds from the first stroke to the second, and of the light's decay after each: two pulses at most, no strobe. */
  again: 0.38,
  decay: 0.13,
  /** The second stroke's share of the first. */
  second: 0.6,
};
/** Metres a second the thunder travels. */
export const SOUND_SPEED = 343;
