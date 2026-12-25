// When the Jarl's body does what is also heard: his acts (acts/data.ts) and his sounds (sfx/boss/jarl/) read
// it here, so that a foot, a crack and their noises stay together.

/** His stride, two steps, in metres at so many m/s: a foot comes down each half of it. */
export const STRIDES = [
  [0, 0.8],
  [1.5, 1.8],
  [5.4, 3.5],
] as const;

/** Seconds into his RISE the haft breaks over his thigh; the mask goes. */
export const SNAPPED = 0.94;
export const RIPPED = 1.4;

/**
 * The tick his axe leaves his hand (BARE's first), from his feet's place, turned as he is (x his right,
 * y up, -z ahead): the middle it spins about, his fist, the ways its head and its edge go. The rule has
 * it start 1.4 m up at his middle: the flight's drawing starts here and goes over to it.
 */
export const RELEASED = {
  at: [0.23, 2.3, -1.31],
  grip: [0.37, 1.81, -0.97],
  head: [-0.22, 0.8, -0.55],
  edge: [-0.24, -0.59, -0.77],
} as const;
