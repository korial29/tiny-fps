// The fall of a halberd let go of (drop.ts). Metres, seconds, radians.
export const DROP = {
  /** The seconds of a step, and the pull down. */
  step: 1 / 240,
  g: 9.8,
  /** How far up it from its butt its two ends are followed. */
  ends: [0.05, 1.84],
  /** Their share of what the shaft's length asks of them: the blade's gives less. */
  gives: [0.68, 0.32],
  /** How far over the floor each end's line lies; how far its blade and its beak reach off it. */
  low: [0.026, 0.031],
  blade: 0.235,
  beak: 0.185,
  /** The share of his hands' speed it keeps, and what its fall adds at each end: aside, ahead, up. */
  keeps: 0.4,
  aside: [0.35, 0.7],
  ahead: [0.25, 0.1],
  up: [0.25, 0.1],
  /** How fast the floor stops it, a second; how much of its fall it gives back; how fast it tips onto its flat. */
  rubs: 7,
  bounce: 0.24,
  flat: 14,
  /** How fast his body shoves it aside, a second, from when it is out of his hands. */
  shoved: 1.6,
  clear: 0.12,
  /** It may lie still from `least` on, and is let be after `most`, his body still too. */
  least: 0.8,
  most: 3,
} as const;
