// The pieces set by hand (data.ts), on the marks of the skin's own dressing (dress/index.ts).
import type { Vec3 } from '../../mesh';
import { crag } from '../dress/crag';
import type { Spot } from '../dress/spot';
import { camp } from './camp';
import { BEND_ROCKS, FALL_ROCKS } from './data';
import { lantern } from './lantern';
import { nest } from './nest';

export const setting = (spot: (p: Vec3, up: Vec3, l: number, seed: number) => Spot) => {
  [FALL_ROCKS, BEND_ROCKS].forEach((rocks, k) =>
    rocks.forEach(([x, y, z, r, h, green], i) => {
      const s = spot([x, y, z], [0, 1, 0], 1.2, 8800 + 100 * k + i);
      crag(s.big, s.p, r, h, s.slot(i % 3 ? 'rock' : 'warm'), s.l, green);
    }),
  );
  nest(spot);
  camp(spot);
  lantern(spot);
};
