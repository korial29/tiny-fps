// The value of a track (types.ts) at a tick: a smooth curve through its keys that never goes past
// them, stopping only where the motion turns back; a blow's key is reached at full speed.
import { ring } from '../xeno/feast/flex';
import { clamp } from '../../shared/maths/clamp';
import type { Knock, Spot, Touch, Track } from './types';

/** How much faster than its mean speed a blow comes onto its key. */
const HIT = 2.4;

const slope = (k: Track, i: number, c: number) =>
  (k[i + 1][1][c] - k[i][1][c]) / (k[i + 1][0] - k[i][0]);
/** The speed through key `i`: none where the way turns back, at the ends and on a held value. */
const through = (k: Track, i: number, c: number) => {
  if (i <= 0 || i >= k.length - 1) {
    return 0;
  }
  const [a, b] = [slope(k, i - 1, c), slope(k, i, c)];
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
};

export const at = (k: Track, e: number): number[] => {
  const n = k.length - 1;
  if (e <= k[0][0] || !n) {
    return [...k[0][1]];
  }
  if (e >= k[n][0]) {
    return [...k[n][1]];
  }
  let i = 0;
  while (e >= k[i + 1][0]) {
    i++;
  }
  const h = k[i + 1][0] - k[i][0];
  const u = (e - k[i][0]) / h;
  const [u2, u3] = [u * u, u * u * u];
  return k[i][1].map((a, c) => {
    const b = k[i + 1][1][c];
    const out = through(k, i, c) * h;
    const into = k[i + 1][2] ? HIT * (b - a) : through(k, i + 1, c) * h;
    return (
      (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * out + (3 * u2 - 2 * u3) * b + (u3 - u2) * into
    );
  });
};

/** How far off its joint a touch holds the limb at `e`. */
export const offOf = ({ off }: Touch, e: number): Spot =>
  (!off ? [0, 0, 0] : typeof off[0] === 'number' ? off : at(off as Track, e)) as Spot;

/** What the blows throw the view by at `e`: [yaw, pitch, roll, lens], degrees. */
export const knocked = (ks: readonly Knock[], e: number): number[] =>
  ks.reduce(
    (v, k) => {
      const r = ring(e, k.at, k.over, k.beats);
      return v.map((x, i) => x + k.throw[i] * r);
    },
    [0, 0, 0, 0],
  );

/** Of the way from tick `a` to tick `b`, eased. */
export const over = ([a, b]: readonly [number, number], e: number): number => {
  const u = clamp((e - a) / (b - a));
  return u * u * (3 - 2 * u);
};
