// The Hyoko's pines, heavy with snow.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { rod } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { SNOW } from './data';

/** Tiers of dark boughs, a cap of snow on each. */
export const frosted = (_: number[], s: Stuff, [x, y, z]: Vec3, h: number) => {
  rod(s.of('wood', 0.5), [x, y - 0.5, z], [x, y + h * 0.4, z], h * 0.022, 4);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers;
    const y0 = y + h * (0.16 + 0.76 * k);
    const off = 0.03 * h * (chance(x, z, i) - 0.5);
    const [tall, r] = [h * 0.34 * (1 - 0.35 * k), h * 0.18 * (1 - 0.7 * k)];
    rod(s.of('olive', 0.7), [x + off, y0, z - off], [x, y0 + tall, z], r, 5, 0);
    // From a quarter up, wider than the boughs there.
    const foot: Vec3 = [x + off * 0.72, y0 + tall * 0.28, z - off * 0.72];
    rod(s.own(SNOW, 0.62, TEX.WALL), foot, [x, y0 + tall * 1.04, z], r * 0.8, 5, 0);
  }
};
