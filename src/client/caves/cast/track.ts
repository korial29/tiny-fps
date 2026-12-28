// Eased ways through keys of a scene: smooth, with no swing past a key, so that what holds still between two
// equal ones is still.

/** A key: its time, then the values there. */
export type Key = readonly [at: number, ...values: number[]];

/** The slope at the key `i` for the value `j`: none where the way turns back, else between its two sides'. */
const slope = (keys: readonly Key[], i: number, j: number): number => {
  const [a, b, c] = [keys[i - 1], keys[i], keys[i + 1]];
  if (!a || !c) {
    return 0;
  }
  const [p, q] = [(b[j] - a[j]) / (b[0] - a[0]), (c[j] - b[j]) / (c[0] - b[0])];
  return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
};

/** The values of `keys` at `t`: the first's before them, the last's after. */
export const through = (keys: readonly Key[], t: number): number[] => {
  const n = keys.length - 1;
  if (t <= keys[0][0] || t >= keys[n][0]) {
    return keys[t <= keys[0][0] ? 0 : n].slice(1);
  }
  let i = 0;
  while (t >= keys[i + 1][0]) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1]];
  const d = b[0] - a[0];
  const u = (t - a[0]) / d;
  const [u2, u3] = [u * u, u * u * u];
  return a
    .slice(1)
    .map(
      (v, k) =>
        (2 * u3 - 3 * u2 + 1) * v +
        (u3 - 2 * u2 + u) * d * slope(keys, i, k + 1) +
        (3 * u2 - 2 * u3) * b[k + 1] +
        (u3 - u2) * d * slope(keys, i + 1, k + 1),
    );
};
