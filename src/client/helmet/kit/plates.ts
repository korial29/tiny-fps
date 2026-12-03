import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { BLOCK, CORNER, PLATE } from '../constants';
import { loft, pow, quad } from '../maths';

/**
 * Builds one side's ear plate (`side` -1 or 1), `plate` points round, into `plates`, and the light
 * strip on its back edge into `strips`.
 */
export const platePart = (side: number, plate: number, plates: number[], strips: number[]) => {
  const [cy, cz] = PLATE.c;
  const [hy, hz] = PLATE.r;
  const [x0, x1] = PLATE.x;
  // Along x out of the shell: the plate's full face, a bevel, then its flat front.
  const xs = [x0, x1 - 0.014, x1];
  const scale = [1, 0.97, 0.7];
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
      [(x0 - 0.001) * side, cy, cz],
      [(x1 + 0.0005) * side, cy, cz],
    ],
    BLOCK,
    plates,
  );
  // A light strip up the plate's back edge, a hair out of its face.
  const x = (x1 + 0.0012) * side;
  const [za, zb] = [cz + hz * 0.45, cz + hz * 0.62];
  const [ya, yb] = [cy - hy * 0.55, cy + hy * 0.55];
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
