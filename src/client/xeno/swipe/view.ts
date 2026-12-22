// The xeno's claw swipe in its own view (data.ts): the striking hand's path, and its hands'
// bend, spread and paw, by the play head of swipe.ts. Writes into rows the caller keeps.
import { noise } from '../../../shared/maths/noise';
import { sample } from '../../clip/clip';
import { ease, span } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import {
  RAKE_BACK,
  RAKE_BOW,
  RAKE_CREEP,
  RAKE_EASE,
  RAKE_END,
  RAKE_HANDS,
  RAKE_HANDS_LAG,
  RAKE_HOLD,
  RAKE_JITTER,
  RAKE_RISE,
  RAKE_SEED,
  RAKE_SKEW,
  RAKE_STRIKE,
  RAKE_THRU,
  RAKE_WIND,
} from './data';

/** A point of the quadratic arc from `a` bowed toward `b` to `c`, at `u` (0 to 1). */
const arc = (a: number, b: number, c: number, u: number) =>
  (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * c;

/**
 * Where the striking hand on side `sd` (-1 left, 1 right) is `t` seconds into a swipe, in the view
 * (x out on its own side, y up, z ahead), from the hand `h` it would be at without one, into
 * `out`: drawn back and up from `h` to RAKE_WIND, driven ahead and in through RAKE_BOW to RAKE_END
 * at the strike, lingering there to RAKE_HOLD, then raking through down and back to `h`. `burst`
 * seeds this swipe's own small difference (the clock at its start). `h` itself before 0 and after
 * RAKE_BACK.
 */
export const rakeAt = (t: number, h: Readonly<Vec3>, out: Vec3, sd = 1, burst = 0): Vec3 => {
  const side = sd < 0 ? 1 : 0;
  const hold = RAKE_HOLD[side];
  for (let i = 0; i < 3; i++) {
    let v = h[i];
    if (t >= 0 && t < RAKE_BACK) {
      const sk = RAKE_SKEW[i] * side;
      const wind = RAKE_WIND[i] + sk;
      const end = RAKE_END[i] + sk + RAKE_JITTER[i] * (2 * noise(burst, i * 13.7, RAKE_SEED) - 1);
      const held = end + RAKE_CREEP[i] * (1 + 0.3 * sd);
      if (t < RAKE_RISE) {
        v = h[i] + (wind - h[i]) * ease(t / RAKE_RISE);
      } else if (t < RAKE_STRIKE) {
        const u = 1 - (1 - span(t, RAKE_RISE, RAKE_STRIKE)) ** RAKE_EASE;
        v = arc(wind, RAKE_BOW[i] + sk, end, u);
      } else if (t < hold) {
        // The slow motion at the impact: a creep, bowed a little, the hand all but still.
        const k = span(t, RAKE_STRIKE, hold);
        v = end + (held - end) * ease(k) + (i == 1 ? 0.004 * Math.sin(Math.PI * k) : 0);
      } else {
        // Raking through: out of the linger with a snap, then settling into the guard.
        const e = 1 - ease(span(t, hold, RAKE_BACK));
        v = arc(held, RAKE_THRU[i] + sk * 0.5, h[i], 1 - e * e);
      }
    }
    out[i] = v;
  }
  return out;
};

/**
 * RAKE_HANDS at `t` seconds into a swipe on side `sd` into `out`: the wrist's bend, the spread, the
 * hook, the paw, the set; the left's a little behind the right's (RAKE_HANDS_LAG).
 */
export const rakeHands = (t: number, out: number[], sd = 1): number[] =>
  sample(RAKE_HANDS, t - RAKE_HANDS_LAG[sd < 0 ? 1 : 0], out);
