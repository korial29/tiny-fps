// Cuts the map's drawn triangles to a mark's box: what is left is the mark's own mesh, ending where
// the face ends.
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';

/** A mark's box: its middle, its three axes, and how far it goes along each, metres either way. */
export interface Box {
  p: Vec3;
  axes: [Vec3, Vec3, Vec3];
  lo: Vec3;
  hi: Vec3;
}

/** A triangle cut by six planes has nine corners at most. */
const MOST = 9;
let [from, into] = [new Float32Array(3 * (MOST + 1)), new Float32Array(3 * (MOST + 1))];

/**
 * The triangle at `i` of `v` cut to the box `b`, as triangles into `out` from the float `at`: three
 * corners each, x, y, z in the box's own axes, metres from its middle. How many triangles; none
 * past `room` of them, and -1 for too many.
 */
export const cut = (
  v: Float32Array,
  i: number,
  { p, axes, lo, hi }: Box,
  out: Float32Array,
  at: number,
  room: number,
): number => {
  let n = 3;
  for (let k = 0; k < 3; k++) {
    const a = i + k * STRIDE;
    const [x, y, z] = [v[a] - p[0], v[a + 1] - p[1], v[a + 2] - p[2]];
    for (let j = 0; j < 3; j++) {
      from[k * 3 + j] = x * axes[j][0] + y * axes[j][1] + z * axes[j][2];
    }
  }
  for (let j = 0; j < 3; j++) {
    for (const side of [1, -1]) {
      const end = side > 0 ? hi[j] : -lo[j];
      let m = 0;
      for (let k = 0; k < n; k++) {
        const [a, b] = [k * 3, ((k + 1) % n) * 3];
        const [da, db] = [end - side * from[a + j], end - side * from[b + j]];
        if (da >= 0) {
          into[m * 3] = from[a];
          into[m * 3 + 1] = from[a + 1];
          into[m * 3 + 2] = from[a + 2];
          m++;
        }
        if (da >= 0 !== db >= 0) {
          const t = da / (da - db);
          for (let c = 0; c < 3; c++) {
            into[m * 3 + c] = from[a + c] + (from[b + c] - from[a + c]) * t;
          }
          m++;
        }
      }
      [from, into] = [into, from];
      n = m;
      if (n < 3) {
        return 0;
      }
    }
  }
  if (n - 2 > room) {
    return -1;
  }
  let w = at;
  for (let k = 1; k < n - 1; k++) {
    for (const c of [0, k * 3, k * 3 + 3]) {
      out[w++] = from[c];
      out[w++] = from[c + 1];
      out[w++] = from[c + 2];
    }
  }
  return n - 2;
};
