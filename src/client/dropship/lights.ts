// The dropship's position lights.
import type { Vec3 } from '../mesh';
import { paired } from '../caves/ship/kit';
import { LIGHTS } from './data';
import { box } from './solid';

/** Small lamps glowing (-2) in `rgb`, at the tail and at the end of each yoke. */
export const lights = (out: number[], rgb: number[], lod: number) =>
  paired(out, o => {
    for (const c of lod ? LIGHTS : LIGHTS.slice(0, 1)) {
      const h: Vec3 = lod ? [0.05, 0.05, 0.05] : [0.12, 0.09, 0.12];
      box(o, [...c], h, rgb, { l: -2, foot: 1, but: lod > 2 ? [] : [0, 1] });
    }
  });
