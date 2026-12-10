// The closest point on a triangle, as barycentric weights: a measuring helper (pose-report's
// clearance), written once. Points are read from a flat array by offset so a caller sweeping a
// mesh's vertices allocates nothing.

/**
 * The closest point to `p` on the triangle a b c (Ericson, Real-Time Collision Detection 5.1.5):
 * its barycentric weights on a, b and c, written to `w`. Points are three floats from `P`'s
 * offsets (place first); scalars only, as it runs some millions of times a move.
 */
export const nearest = (
  P: ArrayLike<number>,
  p: number,
  a: number,
  b: number,
  c: number,
  w: Float64Array,
): Float64Array => {
  const [abx, aby, abz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
  const [acx, acy, acz] = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
  const [px, py, pz] = [P[p], P[p + 1], P[p + 2]];
  const set = (u: number, v: number, t: number) => ((w[0] = u), (w[1] = v), (w[2] = t), w);
  const d1 = abx * (px - P[a]) + aby * (py - P[a + 1]) + abz * (pz - P[a + 2]);
  const d2 = acx * (px - P[a]) + acy * (py - P[a + 1]) + acz * (pz - P[a + 2]);
  if (d1 <= 0 && d2 <= 0) {
    return set(1, 0, 0);
  }
  const d3 = abx * (px - P[b]) + aby * (py - P[b + 1]) + abz * (pz - P[b + 2]);
  const d4 = acx * (px - P[b]) + acy * (py - P[b + 1]) + acz * (pz - P[b + 2]);
  if (d3 >= 0 && d4 <= d3) {
    return set(0, 1, 0);
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return set(1 - v, v, 0);
  }
  const d5 = abx * (px - P[c]) + aby * (py - P[c + 1]) + abz * (pz - P[c + 2]);
  const d6 = acx * (px - P[c]) + acy * (py - P[c + 1]) + acz * (pz - P[c + 2]);
  if (d6 >= 0 && d5 <= d6) {
    return set(0, 0, 1);
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const t = d2 / (d2 - d6);
    return set(1 - t, 0, t);
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return set(0, 1 - t, t);
  }
  const den = 1 / (va + vb + vc);
  return set(1 - (vb + vc) * den, vb * den, vc * den);
};
