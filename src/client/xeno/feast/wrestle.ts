// What the xenomorph and its prey do to each other in its glory kill, on the lock's ticks `e` and the
// kill's `v` (fateOf()): both are drawn from the same pulls and shoves, so one's moves the other.
import { clamp, ease } from './helpers';
import { swell } from './flex';
import { PULLS, SHOVES, IN, KILL } from './data/wrestle';
export { IN, KILL } from './data/wrestle';

/** In [-1, 1], one for each `i` of a kill. */
const dice = (v: number, i: number) => Math.sin(6.28 * (v * 5.3 + i * 0.618));

/** How hard it pulls on him: to its right (under 0 its left), and down on him. The last, its teeth in him, is always to its left: he falls that way. */
export const pull = (e: number, v: number): [number, number] => {
  let [side, down] = [0, 0];
  PULLS.forEach((at, i) => {
    const from = at + 2 * dice(v, i);
    const k = (0.85 + 0.25 * dice(v, i + 7)) * swell(e, from, from + 4, from + 5, from + 14);
    side += (i % 2 == +(v < 0.5) ? k : -k) * 0.9;
    down += k;
  });
  const last = swell(e, IN, KILL - 1, KILL + 2, KILL + 10);
  return [side - 1.2 * last, down + 0.6 * last];
};

/** How hard he shoves it off him. */
export const shove = (e: number, v: number): number =>
  SHOVES.reduce((sum, [at, k], i) => {
    const from = at + 2 * dice(v, i + 3);
    return sum + k * swell(e, from, from + 3, from + 5, from + 12);
  }, 0);

/** What is left of his strength, 1 to 0.25. */
export const strength = (e: number): number => 1 - 0.75 * ease(clamp((e - 60) / 50));
