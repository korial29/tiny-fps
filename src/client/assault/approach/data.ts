// The shells that fall in the sea round the round's first barges (the user, 2026-12-31: "the first landing must
// take more time, with explosions close to the boat and shakes"): when and where (schedule.ts), what is seen
// (splash.ts, pass.ts) and what is felt aboard (index.ts, schedule.ts rock()). Shown alone: they hurt no one.
// The figures are the main session's and the render engineer's, the same day.

/**
 * The round's seconds the leader speaks aboard, from his first word to a little after his last (7.7 s at the longest): a
 * close burst hides several of his words, so only a few fall meanwhile, the farthest, seen more than heard.
 */
export const SPEECH = [1.5, 9.5];
/**
 * When: how many a barge while he speaks and after, and the round's seconds the first and the last of each fall
 * between: the last 1 s at least before the grounding at 15 s.
 */
export const WHEN = {
  far: { many: [2, 3], from: 2, to: SPEECH[1] - 0.8 },
  close: { many: [4, 5], from: SPEECH[1] + 0.2, to: 13.9 },
  /** Under 1, they come closer together toward the end; then the share of its slot each may stray by. */
  crowd: 0.85,
  stray: 0.3,
};

/** Where, metres. */
export const WHERE = {
  /**
   * From the hull as it bursts: while the leader speaks; then the first and the last of the close ones; and those of them
   * ahead of the bow, further, for its riders to see the water fly before they sail past it. Each give or take `loose`.
   */
  far: [13.5, 13.5],
  off: [8.5, 5.2],
  on: [10, 6.8],
  loose: 0.5,
  /** Never nearer than, nor further than. */
  least: 5,
  most: 14,
  /** Ahead of the bow, this far clear of the hull's sides at least, since the barge passes it a moment later. */
  clear: 3.6,
  /** The share that falls ahead, and the radians off the beam they do. The others fall abeam of the first metres of the hull. */
  ahead: 0.68,
  bearing: [0.95, 1.3],
  abeam: 5,
  /** Short of the lane's end: no column of water on the sand. */
  short: 5,
};

/** What is felt aboard: Effects.quake() (1: a tackle) at the nearest and the furthest. */
export const SHAKE = [0.42, 0.16];
/**
 * The hull knocked: its roll away from the burst (radians) and its heave (m) at the nearest, the period and the decay
 * of both, and when it is over, seconds. The swell's own roll gives way to it meanwhile, so that the deck stays within
 * DECK_SLACK (barge/data.ts) of the feet carried on it.
 */
export const ROCK = { roll: 0.066, heave: 0.011, period: 0.27, decay: 0.13, over: 0.4 };

/** The column: numbers of its sprites by kind (splash.ts), metres a second up, how much of that goes aside, seconds. */
export const COLUMN = {
  jets: 64,
  drops: 120,
  mist: 14,
  up: 52,
  /** The air's hold on it (1/s), then how it falls (m/s², halved): whole in half a second, for a rider to see it before his barge is past. */
  drag: 3,
  fall: 3.3,
  aside: [0.03, 0.2],
  /** Seconds the water keeps leaving, and the last of it takes to come down. */
  rise: 0.16,
  life: 2.7,
  /** The mist's, which the wind carries off. */
  drift: 4.2,
  /** Seconds the spray takes to go with the wind. */
  blown: 0.7,
};
/** The flash low in it: its life, its radius, its light. */
export const FLASH = { life: 0.13, r: 2.6, rgb: [1.7, 0.95, 0.42] };
/** The foam: its radius at first and at last, how fast it opens (1/s), its life; the rings and the slices of its disc. */
export const FOAM = { from: 1.2, to: 7.2, open: 0.75, life: 6, rings: 6, slices: 28 };
/** The water's own colour, lit by the sky's horizon: white-grey. */
export const WATER_RGB = [1.36, 1.38, 1.4];
