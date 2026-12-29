// A lantern of the lost squad's, still lit, on the floor by the second weapon: its light is a glow of data.ts GLOWS.
import { spanAt } from '../../../shared/caves/layout';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { frame, rod, slab } from '../../yard/kit';
import { glowing, turned } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { PIECE } from '../rock/data';
import { LANTERN } from './data';

export const lantern = (spot: (p: Vec3, up: Vec3, l: number, seed: number) => Spot) => {
  const [x, y, z] = LANTERN.at;
  const at: Vec3 = [x, (spanAt(x, y + 1, z)?.[0] ?? y) + 0.01, z];
  const s = spot(at, [0, 1, 0], 1.6, 8900);
  const to = frame(at, LANTERN.yaw);
  const from = s.big.length;
  const ink = { out: s.big, tex: TEX.ROCK, w: 2 * s.slot('dark') + 1.5, to };
  slab(ink, [-0.09, 0, -0.09], [0.09, 0.05, 0.09], 0.015);
  slab(ink, [-0.08, 0.25, -0.08], [0.08, 0.29, 0.08], 0.015);
  for (const [a, b] of [
    [-0.07, -0.07],
    [0.07, -0.07],
    [0.07, 0.07],
    [-0.07, 0.07],
  ]) {
    rod(ink, [a, 0.04, b], [a, 0.26, b], 0.008, 5);
  }
  // Its handle, up over it.
  rod(ink, [-0.07, 0.28, 0], [-0.05, 0.38, 0], 0.006, 5);
  rod(ink, [0.07, 0.28, 0], [0.05, 0.38, 0], 0.006, 5);
  rod(ink, [-0.05, 0.38, 0], [0.05, 0.38, 0], 0.008, 5);
  for (let i = from; i < s.big.length; i += 10) {
    [s.big[i + 6], s.big[i + 7]] = [0, PIECE];
  }
  turned(
    s.big,
    [
      [to([0, 0.05, 0]), 0.045],
      [to([0, 0.15, 0]), 0.055],
      [to([0, 0.25, 0]), 0.04],
    ],
    8,
    glowing([2.6, 1.5, 0.5], [3, 2, 0.9]),
  );
};
