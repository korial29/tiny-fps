import { STRIDE } from '../mesh';
import { noise } from '../../shared/maths/noise';
import { Z } from './constants';

/** Three octaves of the kit's value noise (in 0..1), weighted 0.55, 0.3 and 0.15. */
export const fbm = (x: number, y: number, s: number) =>
  noise(x, y, s) * 0.55 + noise(x * 2, y * 2, s + 1) * 0.3 + noise(x * 4, y * 4, s + 2) * 0.15;

/** Blue's half from red's: z becomes Z - z, the normals follow, the triangles keep their front. */
export const mirror = (v: number[]) => {
  const o: number[] = [];
  for (let t = 0; t < v.length; t += 3 * STRIDE) {
    for (const k of [0, 2, 1]) {
      const i = t + k * STRIDE;
      o.push(
        v[i],
        v[i + 1],
        Z - v[i + 2],
        v[i + 3],
        v[i + 4],
        -v[i + 5],
        ...v.slice(i + 6, i + 10),
      );
    }
  }
  return o;
};
