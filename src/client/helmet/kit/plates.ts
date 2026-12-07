import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { BLOCK, CORNER, PLATE } from '../constants';
import { loft, pow, quad } from '../maths';
import {
  PLATE_BEVEL,
  PLATE_BEVEL_K,
  PLATE_CAP_IN,
  PLATE_CAP_OUT,
  PLATE_FRONT_K,
  STRIP_FROM,
  STRIP_H,
  STRIP_OUT,
  STRIP_TO,
} from '../data';

/**
 * Builds one side's ear plate (`side` -1 or 1), `plate` points round, into `plates`, and the light
 * strip on its back edge into `strips`.
 */
export const platePart = (side: number, plate: number, plates: number[], strips: number[]) => {
  const [cy, cz] = PLATE.c;
  const [hy, hz] = PLATE.r;
  const [x0, x1] = PLATE.x;
  // Along x out of the shell: the plate's full face, a bevel, then its flat front.
  const xs = [x0, x1 - PLATE_BEVEL, x1];
  const scale = [1, PLATE_BEVEL_K, PLATE_FRONT_K];
  loft(
    (t, s) => {
      const f = s * (xs.length - 1);
      const i = Math.min(Math.floor(f), xs.length - 2);
      const k = f - i;
      const x = xs[i] + (xs[i + 1] - xs[i]) * k;
      const c = scale[i] + (scale[i + 1] - scale[i]) * k;
      const th = t * TAU;
      return [
        x * side,
        cy + hy * c * pow(Math.sin(th), 2 / CORNER),
        cz + hz * c * pow(Math.cos(th), 2 / CORNER),
      ];
    },
    s => [(x0 + (x1 - x0) * s) * side, cy, cz],
    plate,
    [0, 0.5, 1],
    [
      [(x0 - PLATE_CAP_IN) * side, cy, cz],
      [(x1 + PLATE_CAP_OUT) * side, cy, cz],
    ],
    BLOCK,
    plates,
  );
  // A light strip up the plate's back edge, a hair out of its face.
  const x = (x1 + STRIP_OUT) * side;
  const [za, zb] = [cz + hz * STRIP_FROM, cz + hz * STRIP_TO];
  const [ya, yb] = [cy - hy * STRIP_H, cy + hy * STRIP_H];
  const m: Vec3 = [side, 0, 0];
  quad(
    strips,
    [
      [x, ya, za],
      [x, ya, zb],
      [x, yb, zb],
      [x, yb, za],
    ],
    m,
    [1, 1, 1],
  );
};
