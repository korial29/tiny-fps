import { STRIDE } from '../mesh';

/**
 * Blue's half from red's: z becomes `zed` - z, the normals follow, the triangles keep their front
 * (each one's second and third vertices swap).
 */
export const mirrorZ = (v: number[], zed: number): number[] => {
  const o = v.slice();
  for (let t = 0; t < v.length; t += 3 * STRIDE) {
    for (let k = 0; k < 3; k++) {
      const [i, j] = [t + k * STRIDE, t + ((3 - k) % 3) * STRIDE];
      for (let c = 0; c < STRIDE; c++) {
        o[i + c] = v[j + c];
      }
      o[i + 2] = zed - o[i + 2];
      o[i + 5] = -o[i + 5];
    }
  }
  return o;
};

/** The other side of a piece: x becomes -x, the normals follow, the triangles keep their front. */
export const mirrorX = (v: readonly number[]): number[] => {
  const o = v.slice();
  for (let t = 0; t < v.length; t += 3 * STRIDE) {
    for (let k = 0; k < 3; k++) {
      const [i, j] = [t + k * STRIDE, t + ((3 - k) % 3) * STRIDE];
      for (let c = 0; c < STRIDE; c++) {
        o[i + c] = v[j + c];
      }
      o[i] = -o[i];
      o[i + 3] = -o[i + 3];
    }
  }
  return o;
};
