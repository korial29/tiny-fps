// Whether an eye sees a point past the map's boxes (the user, 2026-12-17: the pyramid's top must
// not be a camping spot that sees both flags). A box blocks the line where it crosses it: the
// forest's solid stands as tall as the trees, and off the clearings and paths the crowns stand
// in the way as the forest's mass does where nothing is walked. No DOM, no Node API.
type Box = { min: number[]; max: number[] };
type Vec3 = [number, number, number];

/** Whether the segment a to b crosses the box (slabs), ends excluded by a hair. */
const crosses = (a: Vec3, b: Vec3, { min, max }: Box): boolean => {
  let [t0, t1] = [1e-3, 1 - 1e-3];
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < min[i] || a[i] > max[i]) {
        return false;
      }
      continue;
    }
    let [u, v] = [(min[i] - a[i]) / d, (max[i] - a[i]) / d];
    if (u > v) {
      [u, v] = [v, u];
    }
    [t0, t1] = [Math.max(t0, u), Math.min(t1, v)];
    if (t0 > t1) {
      return false;
    }
  }
  return true;
};

/** Whether the eye at `a` sees `b`: no box crosses the line, nor what `over` stands to (the ground, the trees' crowns) under it. */
export const sees = (
  a: Vec3,
  b: Vec3,
  boxes: Box[],
  over: (x: number, z: number) => number,
): boolean => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]));
  for (let k = 1; k < n; k++) {
    const t = k / n;
    const [x, y, z] = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
    if (over(x, z) > y) {
      return false;
    }
  }
  return !boxes.some(box => crosses(a, b, box));
};
