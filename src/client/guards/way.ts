// Places along a way: even steps, and a smooth way through a few.

/** The numbers from `a` to `b` in `n` equal steps. */
export const steps = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** A smooth way through the places `pts` (Catmull-Rom), `t` from 0 to the last. */
export const through = (pts: readonly (readonly number[])[], t: number): number[] => {
  const i = Math.min(pts.length - 2, Math.floor(t));
  const k = t - i;
  const p = [i - 1, i, i + 1, i + 2].map(n => pts[Math.min(pts.length - 1, Math.max(0, n))]);
  return pts[0].map(
    (_, d) =>
      0.5 *
      (2 * p[1][d] +
        (p[2][d] - p[0][d]) * k +
        (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * k * k +
        (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * k * k * k),
  );
};
