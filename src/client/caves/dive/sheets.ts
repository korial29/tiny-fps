// The still water of the pool he dives in and of the well he comes up in, seen from over it and from under it: sheets
// on the stream's layer (rock/water.ts), with no flow and no stone near, so without foam.
import { LEVEL } from '../../../shared/caves/drowned.data';
import { spanAt } from '../../../shared/caves/layout';
import { CELL } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import { STREAM } from '../rock/data';
import { SHEETS } from './data';

export const sheetsOf = (light: (p: Vec3, n: Vec3) => number): number[] => {
  const out: number[] = [];
  const wet = (x: number, z: number) => !!spanAt(x, LEVEL, z);
  for (const [x0, z0, x1, z1] of SHEETS.boxes) {
    for (let z = z0; z < z1; z += CELL) {
      for (let x = x0; x < x1; x += CELL) {
        // Half a cell into the rock all round: its skin is smoother than the cells.
        const near = [-0.3, 0, CELL, CELL + 0.3];
        if (!near.some(a => near.some(b => wet(x + a, z + b)))) {
          continue;
        }
        const corner = (a: number, b: number) => {
          const p: Vec3 = [x + a, LEVEL, z + b];
          return [
            ...p,
            ...[0, 1, 0],
            ...[SHEETS.depth, 1.2, STREAM],
            Math.min(1.9, light(p, [0, 1, 0])),
          ];
        };
        const q = [corner(0, 0), corner(0, CELL), corner(CELL, CELL), corner(CELL, 0)];
        for (const e of [0, 1, 2, 0, 2, 3]) {
          out.push(...q[e]);
        }
      }
    }
  }
  return out;
};
