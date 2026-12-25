// The marine's shoulder bell as numbers: metres from the right arm's joint at rest (+x out, -z the
// front), his size (hers is `fem` of it).

/**
 * The marine's shoulder bell (the user, 2026-11-13, on a picture of a trooper's armour: a big round
 * shell over each shoulder, hanging over the top of the arm): from the arm's joint at rest, its
 * middle across, its radius out and fore and aft, its top, how far round it goes each side of
 * straight out (rad), its length at its outer middle and how much shorter at its ends, and how much
 * it flares at its rim; and her bell's size to his.
 */
export const BELL = {
  x: -0.012,
  r: [0.09, 0.092],
  top: 0.064,
  a: 1.9,
  len: 0.2,
  cut: 0.075,
  flare: 0.06,
  fem: 0.8,
};
/** The share of its length that is its dome, a quarter of a round; under it the bell is straight. */
export const DOME = 0.55;

/**
 * Its inner edge seated on the body (the user, 2026-12-24): its top leans `lean` in toward the neck,
 * and its two ends draw in toward its middle, from `from` of the way round on (the front end's, the
 * back's), by `ends` ([down it, how far at the front end, at the back end]). Before its back end it
 * swells by `swell` ([out, up]) round `at` ([from, most, to] of the way round, eased in over the
 * heights `down`), clear of the shoulder blade: it lay along the skin there, which came through it in
 * a ragged line; now it goes into the skin square.
 */
export const SEAT = {
  lean: 0.045,
  from: [0.6, 0.84],
  ends: [
    [0, 0, 0],
    [0.1, 0.05, 0],
    [0.2, 0.058, 0.002],
    [0.4, 0.052, 0.022],
    [0.6, 0.048, 0.04],
    [0.8, 0.048, 0.032],
    [1, 0.052, 0.04],
  ],
  swell: [0.0095, 0.017],
  at: [-0.1, 0.7, 1.2],
  down: [0, 0.15],
};

/** What a shoulder piece hangs on (bend.ts), in its own size from the arm's joint: heights, places across (+ out), and how much the heights rise outwards. */
export interface Hang {
  y: [number, number];
  x: [number, number];
  tilt: number;
  /** How much of the collarbone's turn the trunk's part takes, the rest the chest's. */
  ride: number;
}

/** A bell's thickness (m). */
export const SHELL = 0.007;

/**
 * What the bell hangs on (bend.ts): the trunk over the first height `y` and in past the first `x`,
 * the arm's swing under the second and out past the second, between them its share of both. Turned
 * whole with the trunk, the arm came out through it; with the arm, its inner edge stood up off the
 * neck and the chest (the user, 2026-12-24).
 */
export const HANG: Hang = { y: [0.11, -0.05], x: [-0.1, -0.03], tilt: 0.4, ride: 0.5 };

/**
 * How the laser rifle's butt presses the front of the right bell's rim in as it passes (press.ts):
 * `most` metres at most, `way` up and back, at the first distance `near` of the stock's middle line from
 * the rim (its points `rim`, round it and down it), none from the second on, nor with the butt, `butt`
 * behind the grip, past `reach` of the arm's joint; and the share of it a point of the bell takes, none
 * at the first place and whole at the second, fore (`z`) and down it (`y`).
 */
export const PRESS = {
  most: 0.024,
  way: [0.4, 1],
  near: [0.018, 0.045],
  rim: [
    [-0.7, 1],
    [-0.55, 1],
    [-0.4, 1],
    [-0.6, 0.8],
    [-0.4, 0.8],
    [-0.2, 0.8],
    [-0.4, 0.65],
  ],
  butt: 0.34,
  reach: 0.2,
  z: [0, -0.05],
  y: [0.03, -0.05],
};
