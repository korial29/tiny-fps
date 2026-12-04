// Curves that never stop at a key: the bombs' throws are built on them, so that no joint freezes
// between two poses (an ease from key to key stops at each).

/** A key: its time, then its numbers. */
export type Beat = readonly number[];

/** The numbers of `keys` at `t`: through every key at a speed that carries on, still at both ends. */
export const flow = (keys: readonly Beat[], t: number): number[] => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) {
    i++;
  }
  const [a, b] = [keys[i], keys[i + 1]];
  const h = b[0] - a[0];
  const x = Math.min(1, Math.max(0, (t - a[0]) / h));
  const [x2, x3] = [x * x, x * x * x];
  /** The speed through the key `k`. */
  const speed = (k: number, n: number) =>
    k > 0 && k < keys.length - 1
      ? (keys[k + 1][n] - keys[k - 1][n]) / (keys[k + 1][0] - keys[k - 1][0])
      : 0;
  const out: number[] = [];
  for (let n = 1; n < a.length; n++) {
    out.push(
      (2 * x3 - 3 * x2 + 1) * a[n] +
        (x3 - 2 * x2 + x) * h * speed(i, n) +
        (3 * x2 - 2 * x3) * b[n] +
        (x3 - x2) * h * speed(i + 1, n),
    );
  }
  return out;
};
