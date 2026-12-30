// How the sounds of the chief's specials go in time (slam.ts, crescent.ts, whirl.ts), and what they are brought to.
import type { Curve } from '../current';

export const held = (v: number): Curve => [[0, v]];
/** `c`, its times shares of `secs`. */
export const over = (secs: number, c: Curve): Curve => c.map(([t, v]) => [t * secs, v]);
/** Up in `on` s, `v` strong, then down to nothing at `end`. */
export const burst = (v: number, end: number, on = 0.0008): Curve => [
  [0, 0],
  [on, v],
  [end * 0.3, v * 0.45],
  [end * 0.6, v * 0.14],
  [end, 0],
];
/** `c` read at `t`. */
const read = (c: Curve, t: number): number => {
  const k = c.findIndex(([at]) => at > t);
  if (k <= 0) {
    return k ? c.at(-1)![1] : c[0][1];
  }
  const [[t0, a], [t1, b]] = [c[k - 1], c[k]];
  return a + ((b - a) * (t - t0)) / (t1 - t0);
};
/** `c` cut `from` to `to` times a second, evenly, down to `1 - depth` of it between two beats. */
export const fluttered = (c: Curve, from: number, to: number, depth: number): Curve => {
  const end = c.at(-1)![0];
  const step = 1 / (8 * Math.max(from, to));
  const out: [number, number][] = [];
  for (let t = 0; t < end; t += step) {
    const beats = from * t + ((to - from) * t * t) / (2 * end);
    out.push([t, read(c, t) * (1 - depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * beats)))]);
  }
  return [...out, [end, 0]];
};

/** The peak each is brought to, a loop's under it: how loud each plays is levels.ts's. */
export const [PEAK, LOOP] = [0.95, 0.5];
/** A loop's length and what its end and its start share of it, seconds. */
export const LOOPS = { secs: 1.2, seam: 0.3 };
export const steady = (v: number): Curve => [
  [0, v],
  [LOOPS.secs + LOOPS.seam, v],
];
