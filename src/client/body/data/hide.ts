// The Hunter's hide on his bare hands as numbers (hide.ts colours it, spots.ts spots it).

/**
 * The Hunter's hide on his hands (the user, 2026-11-26): how far its middle goes to his body's
 * light hide (HIDE_LIGHT), how much darker its edges are, how wide the light band is across the
 * hand (metres), and how strong the skin's grain is: its blotches, and its fine speckle.
 */
export const HAND_HIDE = { light: 0.55, edge: 0.24, wide: 0.021, grain: [0.11, 0.08] };
/**
 * Where on the hand the light band lies (metres in the hand's space): it fades in over the first
 * WRIST_FADE from the wrist, out over FINGERS_FADE from FINGERS on, and round the hand's middle
 * height MIDDLE_Y over MIDDLE_H.
 */
export const WRIST_FADE = 0.03;
export const FINGERS = 0.09;
export const FINGERS_FADE = 0.06;
export const MIDDLE_Y = -0.004;
export const MIDDLE_H = 0.032;
/**
 * The layer of the Hunter's hand's skin: part of the way from plain skin (-1) to the shader's skin
 * pass (SKIN_LAYER), which fades in between the two. All of it turned his olive hide to a man's
 * warm skin, lighter than his arm's beside it; this much keeps the pores and the grain.
 */
export const HAND_SKIN = -1.048;
/**
 * The size of the hand's own space as the shader's skin pass sees it (palmsOf()): under 1, its
 * pores and grain are that much larger than a man's (the user, 2026-11-26: more grain), a coarse
 * hide that reads from the eye's distance where a man's fine pores did not.
 */
export const GRAIN_SCALE = 0.6;

/**
 * The Hunter's hand's spots (the user, 2026-11-26: small spots, symmetric, along the hand's edges):
 * how many pairs on the back of the hand and on each finger, their radius (the least, and what the
 * largest adds, metres) there and there, and how far they lie over the skin.
 */
/** Their green: his body's spots' (HIDE_SPOT), lighter (the user, 2026-11-27), on the hand's lighter skin. */
export const HAND_SPOT: number[] = [0.17, 0.3, 0.15];
export const HAND_SPOTS = {
  back: 26,
  finger: 5,
  size: [0.0011, 0.0019],
  small: [0.0007, 0.0009],
  over: 0.00025,
};
/** The seed of the spots' sequence: the same spots at every build, on both hands. */
export const SPOT_SEED = 0x51f0a7d;
/**
 * The back's spots: how sharply they crowd toward the hand's edge, the angle round the palm they
 * start at and how far up onto the back they reach, the share of the hand's length they start at
 * and spread over, and how much smaller the furthest from the edge are.
 */
export const EDGE_CROWD = 1.7;
export const BACK_FROM = 0.3;
export const BACK_UP = 1.05;
export const BACK_START = 0.14;
export const BACK_SPREAD = 0.84;
export const BACK_SHRINK = 0.6;
/** The fingers' spots: the first of the rings they lie between and how many on, the angle round the finger they start at and how far round. */
export const FINGER_RING = 4;
export const FINGER_RINGS = 7;
export const FINGER_FROM = 0.35;
export const FINGER_ROUND = 0.6;
