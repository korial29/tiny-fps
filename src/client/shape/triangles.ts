// What is done to a mesh's triangles once built, over a flat array of them (mesh.ts STRIDE). No DOM.
import { STRIDE } from '../mesh';

/** Twice the area of the triangle at the float `t` of `o`, as a vector along its face's normal. */
export const areaAt = (o: number[], t: number): [number, number, number] => {
  const [a, b, c] = [t, t + STRIDE, t + 2 * STRIDE];
  const [ux, uy, uz] = [o[b] - o[a], o[b + 1] - o[a + 1], o[b + 2] - o[a + 2]];
  const [vx, vy, vz] = [o[c] - o[a], o[c + 1] - o[a + 1], o[c + 2] - o[a + 2]];
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
};

/** Runs `each` on the triangles of `o` from the float `from` on: where each of its three vertices starts. */
export const triangles = (o: number[], from: number, each: (at: number[]) => void) => {
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    each([t, t + STRIDE, t + 2 * STRIDE]);
  }
};

/** Drops the triangles of `o` that are `gone`, from the float `from` on. */
export const weed = (o: number[], from: number, gone: (at: number[]) => boolean) => {
  let w = from;
  triangles(o, from, at => {
    if (!gone(at)) {
      o.copyWithin(w, at[0], at[0] + 3 * STRIDE);
      w += 3 * STRIDE;
    }
  });
  o.length = w;
};
