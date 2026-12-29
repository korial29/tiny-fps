// The still water of the pool he dives in and of the well he comes up in: sheets on the stream's layer (rock/water.ts),
// with no flow and no stone near, so without foam. From over it, the stream's own pixel; from under it, surface.ts's.
import { LEVEL } from '../../../shared/caves/drowned.data';
import { spanAt } from '../../../shared/caves/layout';
import { CELL } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import { STREAM } from '../rock/data';
import { SHEETS, UNDER } from './data';

const wet = (x: number, z: number) => !!spanAt(x, LEVEL, z);

/** Metres to the nearest rock at the water's level, `UNDER.edge` at most, 0 in it. */
const offRock = (x: number, z: number) => {
  for (let r = 0; r < UNDER.edge; r += 0.1) {
    for (let a = 0; a < (r ? 16 : 1); a++) {
      if (!wet(x + r * Math.cos(a * 0.3927), z + r * Math.sin(a * 0.3927))) {
        return r;
      }
    }
  }
  return UNDER.edge;
};

/** The sheets; each point's normal has 0 at the rock to 1 off it for its height: how much of the surface there is. */
export const sheetsOf = (light: (p: Vec3, n: Vec3) => number): number[] => {
  const out: number[] = [];
  for (const [x0, z0, x1, z1] of SHEETS.boxes) {
    const corners = new Map<string, number[]>();
    const corner = (x: number, z: number) => {
      const k = `${x},${z}`;
      let c = corners.get(k);
      if (!c) {
        const p: Vec3 = [x, LEVEL, z];
        const l = Math.min(1.9, light(p, [0, 1, 0]));
        c = [...p, 0, offRock(x, z) / UNDER.edge, 0, SHEETS.depth, UNDER.still, STREAM, l];
        corners.set(k, c);
      }
      return c;
    };
    for (let z = z0; z < z1; z += CELL) {
      for (let x = x0; x < x1; x += CELL) {
        // Half a cell into the rock all round: its skin is smoother than the cells.
        const near = [-0.3, 0, CELL, CELL + 0.3];
        if (!near.some(a => near.some(b => wet(x + a, z + b)))) {
          continue;
        }
        const q = [
          corner(x, z),
          corner(x, z + CELL),
          corner(x + CELL, z + CELL),
          corner(x + CELL, z),
        ];
        for (const e of [0, 1, 2, 0, 2, 3]) {
          out.push(...q[e]);
        }
      }
    }
  }
  return out;
};
