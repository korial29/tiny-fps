// The frigate's blocks: houses, mast, funnel and turret, each eight-sided with its corners cut and its
// walls leaning in, flat shaded.
import type { Vec3 } from '../../mesh';
import { facets } from '../../shape/sweep';
import { TONES, type Block } from './data';

/** Lays `b` into `o`, carried by `by`. */
export const block = (o: number[], b: Block, by: Vec3 = [0, 0, 0]) => {
  const mid = b.z ?? 0;
  const ring = (y: number, aft: number, fore: number, side: number): Vec3[] => {
    const [x0, x1, w] = [b.x[0] + aft, b.x[1] - fore, b.half - side];
    const c = Math.min(b.cut, w * 0.6);
    const plan = [
      [x0 + c, -w],
      [x1 - c, -w],
      [x1, c - w],
      [x1, w - c],
      [x1 - c, w],
      [x0 + c, w],
      [x0, w - c],
      [x0, c - w],
    ];
    return plan.map(([x, z]) => [x + by[0], y + by[1], z + mid + by[2]]);
  };
  const rings = [
    ring(b.foot, 0, 0, 0),
    ...b.up.map(([y, ...into]) => ring(y, ...(into.slice(0, 3) as [number, number, number]))),
  ];
  const top = rings[rings.length - 1];
  const roof = [0, 1, 2].map(d => top.reduce((s, p) => s + p[d] / top.length, 0)) as Vec3;
  facets(o, rings, i => TONES[b.up[i][4]]);
  // The roof apart: facets() turns a face away from its rings' middle, which a flat lid lies in.
  facets(o, [top, [[roof[0], roof[1] + 0.05, roof[2]]]], () => TONES.deck);
};
