// The xeno's claw swipe in its own view (data.ts): the striking hand's path, and its hands'
// bend, spread and paw, by the play head of swipe.ts. Writes into rows the caller keeps.
import { sample } from '../../clip/clip';
import { ease, span } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import {
  RAKE_BACK,
  RAKE_BOW,
  RAKE_DIP,
  RAKE_EASE,
  RAKE_END,
  RAKE_HANDS,
  RAKE_RECOIL,
  RAKE_RISE,
  RAKE_SLASH,
  RAKE_WIND,
} from './data';

/**
 * Where the striking hand is `t` seconds into a swipe, in the view (x out on its own side, y up,
 * z ahead), from the hand `h` it would be at without one, into `out`: up from `h` to RAKE_WIND, then
 * along the arc through RAKE_BOW to RAKE_END, then back low to `h`. `h` itself before 0 and after
 * RAKE_BACK.
 */
export const rakeAt = (t: number, h: Readonly<Vec3>, out: Vec3): Vec3 => {
  for (let i = 0; i < 3; i++) {
    let v = h[i];
    if (t >= 0 && t < RAKE_BACK) {
      if (t < RAKE_RISE) {
        v = h[i] + (RAKE_WIND[i] - h[i]) * ease(t / RAKE_RISE);
      } else if (t < RAKE_SLASH) {
        const u = 1 - (1 - span(t, RAKE_RISE, RAKE_SLASH)) ** RAKE_EASE;
        v = (1 - u) * (1 - u) * RAKE_WIND[i] + 2 * u * (1 - u) * RAKE_BOW[i] + u * u * RAKE_END[i];
      } else {
        // Back to the guard in a low arc through the view's lower third, recoiling toward the eye.
        const k = span(t, RAKE_SLASH, RAKE_BACK);
        const bow = Math.sin(Math.PI * k);
        v =
          RAKE_END[i] +
          (h[i] - RAKE_END[i]) * ease(k) -
          (i == 1 ? RAKE_DIP * bow : i == 2 ? RAKE_RECOIL * bow : 0);
      }
    }
    out[i] = v;
  }
  return out;
};

/** RAKE_HANDS at `t` seconds into a swipe into `out`: the wrist's bend, the spread, the hook, the paw. */
export const rakeHands = (t: number, out: number[]): number[] => sample(RAKE_HANDS, t, out);
