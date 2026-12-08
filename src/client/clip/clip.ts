// Keyframe clips for the one-off moves (a jump's take-off): rows of channel values at key times,
// eased from one key to the next, each channel as late as its lag (the hips lead, then the chest,
// then the arms). A cue is a clip's play head, started by a sim event (EV bits) and moved on by the
// frame's real dt. Sampling writes into a row the caller keeps: nothing is allocated per frame.
// Visual only: nothing here feeds the simulation or the prediction.
import { clamp } from '../../shared/maths/clamp';
import { back, ease } from '../shape/ease';

/** How a channel goes into a key from the one before. */
export const EASE = {
  LINEAR: 0,
  /** Smoothstep: away and into the key with no speed. */
  SMOOTH: 1,
  /** Fast away, slowing into the key. */
  OUT: 2,
  /** Slow away, fast into the key (a fall onto it). */
  IN: 3,
  /** Away with no speed, past the key by about a tenth of the way and back onto it: an overshoot that settles. */
  BACK: 4,
} as const;

/** The share of the way at `u` (0 to 1) for the easing `e` (EASE). */
export const eased = (e: number, u: number): number => {
  const k = clamp(u);
  return e == EASE.SMOOTH
    ? ease(k)
    : e == EASE.OUT
      ? 1 - (1 - k) * (1 - k)
      : e == EASE.IN
        ? k * k
        : e == EASE.BACK
          ? back(k)
          : k;
};

export interface Clip {
  /** Seconds of each key, rising, the first at 0. */
  at: readonly number[];
  /** One row of channel values a key, all of the same length. */
  keys: readonly (readonly number[])[];
  /** The easing into each key from the one before (EASE); the first's is not used. */
  ease: readonly number[];
  /** Seconds each channel runs late: it holds the first key that long. Absent: none. */
  lag?: readonly number[];
}

/** The clip's length, seconds: its last key, its latest channel's included. */
export const length = (c: Clip): number => {
  let late = 0;
  for (const l of c.lag ?? []) {
    late = Math.max(late, l);
  }
  return c.at[c.at.length - 1] + late;
};

/** The channel `j` of the clip `c` at `t` seconds: the first key before 0, the last after the end. */
export const channel = (c: Clip, j: number, t: number): number => {
  const s = t - (c.lag?.[j] ?? 0);
  const { at, keys } = c;
  if (s <= 0) {
    return keys[0][j];
  }
  let i = 1;
  while (i < at.length - 1 && at[i] < s) {
    i++;
  }
  const a = keys[i - 1][j];
  return a + (keys[i][j] - a) * eased(c.ease[i], (s - at[i - 1]) / (at[i] - at[i - 1]));
};

/** Every channel of the clip `c` at `t` seconds into `out`, which it returns. */
export const sample = (c: Clip, t: number, out: number[]): number[] => {
  const n = c.keys[0].length;
  for (let j = 0; j < n; j++) {
    out[j] = channel(c, j, t);
  }
  return out;
};

/** `out` = `a` mixed `k` of the way to `b`, channel by channel, returned. */
export const blend = (
  a: readonly number[],
  b: readonly number[],
  k: number,
  out: number[],
): number[] => {
  for (let j = 0; j < a.length; j++) {
    out[j] = a[j] + (b[j] - a[j]) * k;
  }
  return out;
};

/** A clip's play head: seconds since it started, Infinity when it never did. */
export interface Cue {
  t: number;
}

export const cue = (): Cue => ({ t: Infinity });

/** Starts the cue again when the step's events `ev` hold one of the `bits` (EV): true if it did. */
export const fire = (q: Cue, ev: number, bits: number): boolean => {
  if (ev & bits) {
    q.t = 0;
    return true;
  }
  return false;
};

/** Moves the cue on by the frame's dt, seconds. */
export const tick = (q: Cue, dt: number) => {
  q.t += dt;
};

/** Whether the cue is within the clip `c`'s length. */
export const playing = (q: Cue, c: Clip): boolean => q.t < length(c);
