// Short tufts on the hill's grass (the user, 2027-01-02: it read as green paint): a few blades standing out of the painted
// turf near the eye, most at its ragged edge, some dry ones on the trenches' banks. None as high as a boot's top: they hide
// nobody. On MASS (foliage/layers.ts), as the marram is (marram.ts).
import { gy } from '../../../shared/beachhead/ground';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { turfAt } from '../../../shared/beachhead/flora';
import { hash } from '../../../shared/maths/hash';
import { MASS } from '../../foliage/layers';
import { blend } from '../../shape/vec';
import { offFloor, spoilAt } from '../trench/field';
import { TUFT as T } from './data';

/** Whether something solid stands on the ground at (x, y, z). */
const built = (x: number, y: number, z: number) =>
  BEACHHEAD.brushes.some(
    ({ min, max }) =>
      x > min[0] - 0.1 &&
      x < max[0] + 0.1 &&
      z > min[2] - 0.1 &&
      z < max[2] + 0.1 &&
      max[1] > y + 0.05 &&
      min[1] < y + 0.2,
  );

/** The tufts, into `o`. */
export const tufts = (o: number[]) => {
  const [x0, z0, x1, z1] = T.over;
  for (let i = 0; i < (x1 - x0) / T.each; i++) {
    for (let j = 0; j < (z1 - z0) / T.each; j++) {
      const h = (k: number) => hash(i, j, 380 + k);
      const [x, z] = [x0 + (i + h(0)) * T.each, z0 + (j + h(1)) * T.each];
      const grass = turfAt(x, z);
      const bank = grass > 0 || offFloor(x, z) < 0.4 ? 0 : spoilAt(x, z)[1];
      const many = grass > 0.95 ? T.inside : grass > 0.2 ? T.edge : bank > 0.3 ? T.bank : 0;
      if (h(2) >= many) {
        continue;
      }
      const y = bank ? spoilAt(x, z)[0] : gy(x, z);
      // A bank's box is under its own earth.
      if (!bank && built(x, y, z)) {
        continue;
      }
      for (let b = 0; b < T.blades; b++) {
        const q = (k: number) => hash(i * 512 + j, b * 8 + k, 383);
        const a = (2 * Math.PI * (b + q(0))) / T.blades;
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        const tall = T.high[0] + (T.high[1] - T.high[0]) * q(1);
        const [bx, bz] = [x + T.root * q(2) * ca, z + T.root * q(2) * sa];
        const lean = tall * (0.35 + 0.7 * q(3));
        const c = blend(T.rgb, T.straw, bank || q(4) < T.dry ? 0.6 + 0.4 * q(5) : 0.25 * q(5));
        const put = (px: number, py: number, pz: number, k: number) =>
          o.push(px, py, pz, 0.3 * ca, 0.9, 0.3 * sa, c[0] * k, c[1] * k, MASS, c[2] * k);
        put(bx - sa * T.wide, y - 0.02, bz + ca * T.wide, 0.55);
        put(bx + sa * T.wide, y - 0.02, bz - ca * T.wide, 0.55);
        put(bx + ca * lean, y + tall, bz + sa * lean, 1);
      }
    }
  }
};
