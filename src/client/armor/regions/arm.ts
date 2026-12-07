import { smooth } from './types';
import { FLARE, RIDGE_EDGE, RIDGE_END, RIDGE_RISE } from '../data/regions';

/**
 * The forearm's plate (the user, 2026-11-13: its shape worked, after a trooper's armour, and down
 * to the wrist, `wrist`, the hand's joint being at 0.92 m): its top is
 * cut low in the crook of the elbow, at `y`, and rises by `rise` round to the elbow's point behind,
 * between the angles `a` round the arm; it flares by `flare` toward the elbow; and a flat ridge
 * `ridge` high runs down its outer side, from `x` out from the body's middle, fading to the wrist.
 * It stands `off` the arm, half a chest plate's thickness (the user, 2026-11-14: thinner).
 */
export const CUFF = {
  wrist: 0.935,
  y: 1.122,
  rise: 0.045,
  a: [35, 150],
  flare: 0.002,
  ridge: 0.003,
  x: 0.253,
  off: 0.006,
};
/**
 * The forearm's plate cast straight (the user, 2026-11-14: rectilinear, aggressive, not in rolls
 * over the muscles, still flared): its section a rounded square (`n`, a superellipse) round the
 * arm's line at `cx`, its half sizes across (`x`) and front to back (`z`) in straight lines between
 * the heights `y`: a steep taper from the wrist, then an angular break and the long run to the elbow
 * (the user, 2026-11-14: thin, an angular slope toward the hands, aggressive, down to the end of the
 * wrist, kept thin by its shape: a bevel pressed onto the skin lay on the arm in a tongue), at least
 * `floor` off the skin; then the flare and the ridge. Its end is cut to a point over the back of the
 * hand, an arrow (the user liked it: more), `cut` higher on the inside of the arm, in straight lines.
 */
export const CAST = {
  cx: 0.222,
  y: [0.935, 0.985, 1.14],
  x: [0.038, 0.045, 0.052],
  z: [0.039, 0.05, 0.059],
  floor: 0.002,
  n: 3,
  cut: 0.095,
};

/** The cast forearm plate's bottom by the angle `a` round the arm (degrees, + outward): lowest on the outside. */
export const castLow = (a: number) =>
  CUFF.wrist + (CAST.cut * Math.abs(((a - 90 + 540) % 360) - 180)) / 180;

export const cuff = (a: number) => CUFF.y + CUFF.rise * smooth(CUFF.a[0], CUFF.a[1], Math.abs(a));
export const vambrace = (x: number, y: number) =>
  CUFF.flare * smooth(FLARE[0], FLARE[1], y) +
  CUFF.ridge *
    smooth(CUFF.x, CUFF.x + RIDGE_EDGE, Math.abs(x)) *
    smooth(RIDGE_RISE[0], RIDGE_RISE[1], y) *
    (1 - smooth(RIDGE_END[0], RIDGE_END[1], y));

/**
 * The biceps' plate (the user, 2026-11-13: worked too, and thinner; 2026-11-14: thinner again): the
 * heights of its edges' middles, how far they slant (`cut`), and how far it stands off the arm, not
 * OFF.
 */
export const BICEPS = { y: [1.203, 1.315], cut: 0.018, off: 0.0045 };
