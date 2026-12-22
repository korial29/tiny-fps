// The xeno's guard in its own view (data.ts VIEW_GUARD): both clawed hands up in the view's lower
// corners, breathing, drifting and flexing as a predator ready to strike, the sides out of phase.
// Seeded by the clock only: the same frames replay the same.
import { noise } from '../../../shared/maths/noise';
import { hash } from '../../../shared/maths/hash';
import { TAU } from '../../../shared/physics';
import { channel } from '../../clip/clip';
import type { Vec3 } from '../../mesh';
import {
  GESTURES,
  GESTURE_CELL,
  GESTURE_LATE,
  GESTURE_PACE,
  GESTURE_SIZE,
  GESTURE_WAVE,
  GUARD_BEND,
  GUARD_BEND_LAG,
  GUARD_BOB,
  GUARD_BREATH,
  GUARD_BREATHE,
  GUARD_BREATH_HZ,
  GUARD_BREATH_LAG,
  GUARD_BREATH_MIX,
  GUARD_BREATH_RATE,
  GUARD_BREATH_WANDER,
  GUARD_COCK,
  GUARD_CURL,
  GUARD_DIGIT,
  GUARD_DRIFT,
  GUARD_DRIFT_RATE,
  GUARD_LIFE,
  GUARD_LIFE_HZ,
  GUARD_LIFE_STEP,
  GUARD_RUN,
  GUARD_SEED,
  GUARD_SKEW,
  GUARD_SWAY,
  GUARD_TRAIL,
  GUARD_TURN,
  VIEW_GUARD,
} from './data';

/** Noise at `t` under this side's seed and channel `ch`, centred: in (-1, 1). */
const wob = (t: number, side: number, ch: number) => 2 * noise(t, ch * 17.3, GUARD_SEED + side) - 1;

/**
 * Where the guard puts the hand on side `sd` (-1 left, 1 right) at `clock` seconds, as the right
 * one (x out on its side), into `out`: `g` the pace's share (0 still), `k` the stride's cosine.
 */
export const guardAt = (clock: number, sd: number, g: number, k: number, out: Vec3): Vec3 => {
  const side = sd < 0 ? 1 : 0;
  const [a, b] = GUARD_BREATH_HZ;
  const ph = GUARD_BREATH_LAG * side;
  const depth = 1 + GUARD_BREATH_WANDER * wob(clock * GUARD_BREATH_RATE, side, 3);
  const breath =
    depth *
    (Math.sin(TAU * a * clock + ph) + GUARD_BREATH_MIX * Math.sin(TAU * b * clock + 2.1 * ph));
  const t = clock * GUARD_DRIFT_RATE[side];
  for (let i = 0; i < 3; i++) {
    out[i] =
      VIEW_GUARD[i] +
      GUARD_SKEW[i] * side +
      GUARD_BREATH[i] * breath +
      GUARD_DRIFT[i] * wob(t, side, i) +
      GUARD_RUN[i] * g +
      GUARD_BOB[i] * g * k;
  }
  return out;
};

/** The guard's breath on `side` at `t`, by its two sines: what the wrist, then the digits follow. */
const breathOf = (t: number, side: number) => {
  const ph = GUARD_BREATH_LAG * side;
  return (
    Math.sin(TAU * GUARD_BREATH_HZ[0] * t + ph) +
    GUARD_BREATH_MIX * Math.sin(TAU * GUARD_BREATH_HZ[1] * t + 2.1 * ph)
  );
};

/** A slow drift of its own for each channel `ch` of each side, in (-1, 1): two sines, smooth to any order. */
const lifeOf = (t: number, side: number, ch: number) => {
  const c = ch + 8 * side;
  return (
    0.6 * Math.sin(TAU * (GUARD_LIFE_HZ[0] + GUARD_LIFE_STEP[0] * c) * t + 2.4 * c) +
    0.4 * Math.sin(TAU * (GUARD_LIFE_HZ[1] + GUARD_LIFE_STEP[1] * c) * t + 4.1 * c + 1)
  );
};

/** The gesture of the clock's cell `n`: its hand (0 right, 1 left), kind (GESTURES), start (seconds), size and pace. */
export const gestureOf = (n: number, out: number[]): number[] => {
  out[0] = +(hash(n, 1, GUARD_SEED) < 0.5);
  // One or two on from the last: never the same kind twice in a row.
  out[1] = (n + Math.floor(n / 3)) % GESTURES.length;
  out[2] = n * GESTURE_CELL + GESTURE_LATE * hash(n, 3, GUARD_SEED);
  out[3] = GESTURE_SIZE[0] + GESTURE_SIZE[1] * hash(n, 4, GUARD_SEED);
  out[4] = GESTURE_PACE[0] + GESTURE_PACE[1] * hash(n, 5, GUARD_SEED);
  return out;
};
/** gestureOf()'s row, written each frame. */
const NOW = [0, 0, 0, 0, 0];

/**
 * The guard's wrist and claws on side `sd` at `clock` into `out`: 0 the wrist's bend (radians,
 * - the claws up), 1 its roll (+ the thumb's side up), 2 the claws' mean curl, 3 to 7 what each
 * digit adds to it (index to little, the thumb). `calm`, 0 to 1: how much of a gesture shows.
 */
export const guardHand = (clock: number, sd: number, calm: number, out: number[]): number[] => {
  const side = sd < 0 ? 1 : 0;
  out[0] =
    GUARD_COCK[side] +
    GUARD_BEND * breathOf(clock - GUARD_BEND_LAG, side) +
    GUARD_SWAY * lifeOf(clock, side, 5);
  out[1] = GUARD_TURN * lifeOf(clock, side, 6);
  out[2] = GUARD_CURL[side];
  for (let d = 0; d < 5; d++) {
    out[3 + d] =
      GUARD_DIGIT[d] *
      (GUARD_BREATHE * breathOf(clock - GUARD_TRAIL[d], side) +
        GUARD_LIFE * lifeOf(clock, side, d));
  }
  if (calm > 0) {
    const [hand, kind, from, size, pace] = gestureOf(Math.floor(clock / GESTURE_CELL), NOW);
    if (hand == side) {
      const g = GESTURES[kind];
      const t = (clock - from) / pace;
      const k = size * calm;
      out[0] += k * channel(g, 1, t);
      out[1] += k * channel(g, 2, t);
      for (let d = 0; d < 5; d++) {
        out[3 + d] += k * GUARD_DIGIT[d] * channel(g, 0, t - GESTURE_WAVE[d]);
      }
    }
  }
  return out;
};
