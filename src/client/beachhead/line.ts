// A line through points (x, z) walked by distance: where a barrier's pieces are laid along it.

/** The line through `pts`: its length, and the point and unit tangent at distance d along it. */
export const walk = (pts: [number, number][]) => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) {
    at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = at[at.length - 1];
  const point = (d: number): [number, number, number, number] => {
    let i = 1;
    while (i < pts.length - 1 && at[i] < d) {
      i++;
    }
    const t = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      (b[0] - a[0]) / l,
      (b[1] - a[1]) / l,
    ];
  };
  return { total, point };
};
