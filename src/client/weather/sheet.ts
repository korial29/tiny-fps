// The storm's sea sheet: Landfall's (landfall/shore.ts lagoon()) carries no swell out past the relief's lattice, where
// its lines are 16 m and more apart. Lines of its own here, ever further apart. No DOM.
import { FRAME } from '../../shared/beachhead/frame';
import { raise } from '../../shared/relief';
import { clamp } from '../../shared/maths/clamp';
import type { WorldDef } from '../../shared/world';
import { DEEP, FALL, LIFT, SEA } from '../landfall/data';
import { SHEET } from './data';

/** Metres past the lattice each line is: ever further apart, then a few out to the far clip. */
export const past = (): number[] => {
  const o: number[] = [];
  for (let d = SHEET.step, s = SHEET.step; d < SHEET.reach; s *= SHEET.grow, d += s) {
    o.push(d);
  }
  return [...o, ...SHEET.rings];
};

/** The sea's vertices, in the renderer's format, `c.x` the water's depth: where a corner of the bed is under it. */
export const sheet = (def: WorldDef): number[] => {
  const r = raise(def.relief!);
  const level = FRAME.water + LIFT;
  const out = past();
  const [x1, z1] = [r.x0 + (r.nx - 1) * r.cell, r.z0 + (r.nz - 1) * r.cell];
  const xs = [...out.map(d => r.x0 - d).reverse()];
  for (let i = 0; i < r.nx; i++) {
    xs.push(r.x0 + i * r.cell);
  }
  const zs = [...out.map(d => r.z0 - d).reverse()];
  for (let j = 0; j < r.nz; j++) {
    zs.push(r.z0 + j * r.cell);
  }
  zs.push(...out.map(d => z1 + d));
  xs.push(x1 + 1100);
  const bed = (x: number, z: number) => {
    const i = clamp(Math.round((x - r.x0) / r.cell), 0, r.nx - 1);
    const j = clamp(Math.round((z - r.z0) / r.cell), 0, r.nz - 1);
    return Math.max(r.h[i + j * r.nx] - FALL * Math.max(r.x0 - x, 0), DEEP);
  };
  const v: number[] = [];
  const at = (x: number, z: number) => [x, level, z, 0, 1, 0, level - bed(x, z), 0, SEA, 0];
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      if (Math.min(bed(a, c), bed(b, c), bed(b, d), bed(a, d)) < level) {
        const [p, q, s, t] = [at(a, c), at(b, c), at(b, d), at(a, d)];
        v.push(...p, ...s, ...q, ...p, ...t, ...s);
      }
    }
  }
  return v;
};
