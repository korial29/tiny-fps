// The ride on a landing barge's deck (gait/deck.ts, the user, 2026-12-21: the soldiers stand still
// in the barge, braced, a little sway with the boat): metres, radians and seconds.

import { DECK } from '../../assault/deck';

/**
 * Where a rider stands: the barge's well deck from its bow, metres back along the heading (the
 * ramp's hinge to the stern deck's step, assault/deck.ts DECK.bow and .well), half its width
 * across (DECK.inner[1]) and how far off the deck's height, each with a little room for the drawn
 * state, a tick off the clock at most (13 m/s: 0.22 m). `grace`: ticks after the grounding the deck
 * still counts, as the drawn state eases him to his slot's last spot.
 */
export const WELL = {
  bow: DECK.bow - 0.3,
  stern: DECK.well + 0.25,
  half: DECK.inner[1] + 0.14,
  up: 0.6,
  grace: 30,
};

export const RIDE = {
  /** Seconds the brace takes to come on boarding, and to go once the ramp is down. */
  ease: 0.45,
  /** The swell under him: the barge's roll and pitch periods (assault/barge/data.ts ROLL_T, PITCH_T). */
  roll: 3.1,
  pitch: 2.3,
  /** How far the hips go to the side against the roll and fore and aft against the pitch. */
  sway: [0.016, 0.018] as const,
  /** The roll's push to his right against his left's: no two sides alike. */
  sides: [1.14, 0.88] as const,
  /** How much one wave's height differs from the next (0: all alike), and how fast that changes. */
  vary: 0.5,
  varyHz: 0.33,
  /** How far the knees give more on a deck, and how far the swell's heave bends them. */
  give: 0.015,
  bob: 0.011,
  /** The spine's and the chest's lean into the roll, which come after the hips (seconds). */
  lean: [0.022, 0.014] as const,
  lag: [0.16, 0.3] as const,
  /** The neck's take-back of the roll: the head stays level as the trunk rocks. */
  level: 0.6,
  /**
   * The chop the bow slaps through: a jolt in each span of `every` seconds, at no set moment and
   * of no set size (ready/life.ts jolting()), dying at `decay` and rocking at `rate` rad/s.
   */
  chop: { every: 0.83, decay: 4.2, rate: 12.5 },
  /** What a jolt does: the knees take it (m), the pelvis and the trunk nod with it, the heels lift (rad). */
  jolt: {
    drop: 0.024,
    aside: 0.012,
    pelvis: 0.035,
    spine: 0.035,
    chest: 0.04,
    neck: 0.06,
    shoulder: 0.045,
    /** The xeno's hunched back, each of its bends (ready/coil.ts). */
    hunch: 0.1,
    /** The heels' lift, as the foot's pitch: the left's and the right's. */
    heel: [0.11, 0.09] as const,
  },
  /** Seconds each joint takes a jolt after the deck: up the trunk to the head, then the arms. */
  after: { spine: 0.05, chest: 0.09, neck: 0.15, shoulder: 0.12 },
};
