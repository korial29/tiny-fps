import { noise } from '../../shared/maths/noise';

/** Three octaves of the kit's value noise (in 0..1), weighted 0.55, 0.3 and 0.15. */
export const fbm = (x: number, y: number, s: number) =>
  noise(x, y, s) * 0.55 + noise(x * 2, y * 2, s + 1) * 0.3 + noise(x * 4, y * 4, s + 2) * 0.15;
