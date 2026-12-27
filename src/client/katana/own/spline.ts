// A curve through keys [t, values...] whose speed has no corner (a clamped cubic spline): its keys may
// lie as they come, and it starts and ends at the speeds given (0: at rest).
export interface Curve {
  keys: number[][];
  /** The slope of each value at each key. */
  slopes: number[][];
}

/** Solves the spline's slopes once, at load: the values' second derivatives go on through every key. */
export const curve = (keys: number[][], from?: number[], to?: number[]): Curve => {
  const n = keys.length - 1;
  const width = keys[0].length - 1;
  const slopes = keys.map(() => Array.from({ length: width }, () => 0));
  const h = Array.from({ length: n }, (_, i) => keys[i + 1][0] - keys[i][0]);
  for (let j = 0; j < width; j++) {
    const rise = h.map((d, i) => (keys[i + 1][j + 1] - keys[i][j + 1]) / d);
    const [a, b] = [from?.[j] ?? 0, to?.[j] ?? 0];
    // The tridiagonal system swept down, then up.
    const [c, d]: number[][] = [[0], [a]];
    for (let i = 1; i < n; i++) {
      const [l, r] = [1 / h[i - 1], 1 / h[i]];
      const k = 2 * (l + r) - l * c[i - 1];
      c[i] = r / k;
      d[i] = (3 * (rise[i - 1] * l + rise[i] * r) - l * d[i - 1]) / k;
    }
    slopes[n][j] = b;
    for (let i = n - 1; i >= 0; i--) {
      slopes[i][j] = i ? d[i] - c[i] * slopes[i + 1][j] : a;
    }
  }
  return { keys, slopes };
};

/** The curve at `t`, held at its ends: into `out`, from its place `o` on; `speed`: its slope there instead. */
export const sample = (
  { keys, slopes }: Curve,
  t: number,
  out: number[],
  o = 0,
  speed = false,
): number[] => {
  let i = keys.length - 2;
  while (i > 0 && keys[i][0] > t) {
    i--;
  }
  const [a, b, m, n] = [keys[i], keys[i + 1], slopes[i], slopes[i + 1]];
  const h = b[0] - a[0];
  const u = Math.min(Math.max((t - a[0]) / h, 0), 1);
  const [u2, u3] = [u * u, u * u * u];
  for (let j = 0; j < m.length; j++) {
    const by = b[j + 1] - a[j + 1];
    out[o + j] = speed
      ? ((6 * u - 6 * u2) * by) / h + (3 * u2 - 4 * u + 1) * m[j] + (3 * u2 - 2 * u) * n[j]
      : a[j + 1] + (3 * u2 - 2 * u3) * by + (u3 - 2 * u2 + u) * h * m[j] + (u3 - u2) * h * n[j];
  }
  return out;
};
