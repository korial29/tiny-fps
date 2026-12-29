// Where the motes of the drowned tunnel's water are, for day/flies.ts to draw: all along his way.
import { SWUM } from '../../../shared/caves/drowned.data';
import { hash } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import { drowned } from '../flow/stretch';
import { MOTES } from './data';

export const motes = (): Vec3[] =>
  SWUM.slice(1).flatMap((b, i) => {
    const a = SWUM[i];
    const n = Math.ceil(MOTES.each * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    return Array.from({ length: n }, (_, k): Vec3 => {
      const r = (m: number) => hash(i * 50 + k, m, 94);
      const t = (k + r(1)) / n;
      const at = a.map((v, c) => v + (b[c] - v) * t);
      return [
        at[0] + MOTES.off * (2 * r(2) - 1),
        at[1] + 0.9 + MOTES.up * (2 * r(3) - 1),
        at[2] + MOTES.off * (2 * r(4) - 1),
      ];
    }).filter(drowned);
  });
