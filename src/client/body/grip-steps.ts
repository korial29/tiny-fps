import { GRIP_STEPS, GRIP_STILL } from './data/steps';

/** The own grip's values as last drawn: the clock, each value as eased and as drawn. */
export interface Steps {
  at: number;
  raw: number[];
  out: number[];
  /** Each value slowing to rest: held where it was when it began to (stepped()). */
  slow: boolean[];
}

export const stepsOf = (): Steps => ({ at: NaN, raw: [], out: [], slow: [] });

/**
 * The own grip's values `v` (curls, point, push, cup...) at the time `clock`, seconds, as they are
 * drawn: moving, on GRIP_STEPS a unit (a hand built once a step, then kept: hand() in glove.ts);
 * slowing to rest under GRIP_STILL, held at the exact value it was at until it moves a step; at
 * rest, exactly as eased, so a grip at rest is the hand master built. `n` the steps a unit.
 */
export const stepped = (k: Steps, clock: number, v: number[], n = GRIP_STEPS): number[] => {
  const dt = clock - k.at;
  if (dt === 0 && v.every((x, i) => x === k.raw[i])) {
    // The same frame drawn again.
    return k.out;
  }
  k.at = clock;
  v.forEach((x, i) => {
    const was = k.raw[i];
    k.raw[i] = x;
    if (was === undefined || Math.abs(x - was) < 1e-12) {
      // At rest, to the bit.
      k.out[i] = x;
      k.slow[i] = false;
    } else if (dt > 0 && Math.abs(x - was) < GRIP_STILL * dt) {
      // Slowing to rest: from the step it was on to where it is, then held there, nearer its
      // rest than a step, until it moves a step away.
      if (!k.slow[i] || Math.abs(x - k.out[i]) >= 1 / n) {
        k.out[i] = x;
      }
      k.slow[i] = true;
    } else {
      k.out[i] = Math.round(x * n) / n;
      k.slow[i] = false;
    }
  });
  return k.out;
};
