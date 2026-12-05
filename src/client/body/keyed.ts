// A movement through keys: one smooth curve a channel, at rest at both ends. No DOM.

/** The channels of `keys` ([moment, channel…], in order) at `s`: through every key, the pace kept on from one stretch to the next. */
export const keyed = (keys: number[][], s: number): number[] => {
  const n = keys.length - 1;
  let i = 0;
  while (i < n - 1 && keys[i + 1][0] < s) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1]];
  const h = b[0] - a[0];
  const t = Math.min(Math.max((s - a[0]) / h, 0), 1);
  const [t2, t3] = [t * t, t * t * t];
  const rate = (k: number, c: number) =>
    k > 0 && k < n ? (keys[k + 1][c] - keys[k - 1][c]) / (keys[k + 1][0] - keys[k - 1][0]) : 0;
  return a
    .slice(1)
    .map(
      (v, j) =>
        (2 * t3 - 3 * t2 + 1) * v +
        (t3 - 2 * t2 + t) * h * rate(i, j + 1) +
        (3 * t2 - 2 * t3) * b[j + 1] +
        (t3 - t2) * h * rate(i + 1, j + 1),
    );
};
