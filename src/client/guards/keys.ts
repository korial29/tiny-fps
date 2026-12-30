// Moments of a guard (data/moment.ts) as rows of numbers, and the smooth way from one to the next: through each of them,
// never past one that is a turning point, still where two are the same.
import { PARTS } from './data/moment';
import type { Moment } from './data/moment';

/** Where each part's numbers start in a row. */
export const AT = {} as Record<keyof Moment, number>;
/** Each number's part. */
export const PART_OF: (keyof Moment)[] = [];
for (const [part, n] of PARTS) {
  AT[part] = PART_OF.length;
  for (let i = 0; i < n; i++) {
    PART_OF.push(part);
  }
}
/** How many numbers a row has. */
export const N = PART_OF.length;

export const flat = (m: Moment): number[] => PARTS.flatMap(([part]) => [...m[part]]);

export interface Track {
  at: number[];
  rows: number[][];
  /** The slope at each key, in each number. */
  slopes: number[][];
}

/** The way through `keys`, each number less `base`'s: what a move lays over the carry. */
export const trackOf = (
  keys: readonly (readonly [at: number, moment: Moment])[],
  base: Moment,
): Track => {
  const b = flat(base);
  const at = keys.map(([t]) => t);
  const rows = keys.map(([, m]) => flat(m).map((v, j) => v - b[j]));
  const slopes = rows.map((row, i) =>
    row.map((v, j) => {
      if (!i || i === rows.length - 1) {
        return 0;
      }
      const [d0, d1] = [at[i] - at[i - 1], at[i + 1] - at[i]];
      const [p, q] = [(v - rows[i - 1][j]) / d0, (rows[i + 1][j] - v) / d1];
      const [w0, w1] = [2 * d1 + d0, d1 + 2 * d0];
      return p * q <= 0 ? 0 : (w0 + w1) / (w0 / p + w1 / q);
    }),
  );
  return { at, rows, slopes };
};

/** The number `j` of `k` at `t`: the first key's before them, the last's after. */
export const along = (k: Track, j: number, t: number): number => {
  const { at, rows, slopes } = k;
  const n = at.length - 1;
  if (t <= at[0] || t >= at[n]) {
    return rows[t <= at[0] ? 0 : n][j];
  }
  let i = 0;
  while (t >= at[i + 1]) {
    i++;
  }
  const d = at[i + 1] - at[i];
  const u = (t - at[i]) / d;
  const [u2, u3] = [u * u, u * u * u];
  return (
    (2 * u3 - 3 * u2 + 1) * rows[i][j] +
    (u3 - 2 * u2 + u) * d * slopes[i][j] +
    (3 * u2 - 2 * u3) * rows[i + 1][j] +
    (u3 - u2) * d * slopes[i + 1][j]
  );
};
