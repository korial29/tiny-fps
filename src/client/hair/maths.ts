export const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
export const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A curve through [x, y] points, eased between them. */
export const curve = (pts: number[][], x: number) => {
  const k = pts.findIndex(p => p[0] >= x);
  const [a, b] = [pts[Math.max(k - 1, 0)], pts[k < 0 ? pts.length - 1 : k]];
  return a[1] + (b[1] - a[1]) * ease(0, 1, (x - a[0]) / (b[0] - a[0] || 1));
};
