// The den's war pylons (docs/JARL.md; the user, 2027-01-01), covers two men wide in the place of its carved totems: an
// eight-sided shaft clad in his armour's plates, a war mask of steel as the Jarl's at its head on both its faces, lit red.
import { TOTEM, TOTEMS } from '../../shared/den/data';
import { gy } from '../hulk/common';
import { WALL } from './data';
import { STEEL, bolt, claws, lamp, plate, plating, rect, spear, standing, warMask } from './steel';
import type { To } from './steel';

const N = 8;
/** The half width of an octagon's side a metre from its middle. */
const HALF = Math.tan(Math.PI / N);

/** An eight-sided drum from y0 to y1, its faces r0 and r1 from the middle. */
const drum = (
  x: number,
  z: number,
  yaw: number,
  [y0, r0, y1, r1]: readonly number[],
  m = STEEL,
) => {
  for (let i = 0; i < N; i++) {
    const to = standing(x, z, yaw + (2 * Math.PI * i) / N);
    const at: To = ([u, v, w]) => {
      const r = r0 + (r1 - r0) * v;
      return to([u * r * HALF, y0 + (y1 - y0) * v, r + w]);
    };
    plate(at, rect(-1, 0, 1, 1), { z: -0.12, deep: 0.12, cut: 0.045, m });
  }
};

export const pylons = () => {
  TOTEMS.forEach(([x, z, yaw], n) => {
    const { r, tall } = TOTEM;
    drum(x, z, yaw, [-0.4, r - 0.06, 0.42, r - 0.06]);
    drum(x, z, yaw, [0.42, r - 0.12, 0.66, r - 0.24], plating(0.45));
    drum(x, z, yaw, [0.66, 0.74, tall - 0.5, 0.74], plating(0.36));
    drum(x, z, yaw, [2.62, 0.86, 2.86, 0.86]);
    drum(x, z, yaw, [tall - 0.5, 0.78, tall - 0.18, 0.78]);
    drum(x, z, yaw, [tall - 0.18, 0.7, tall, 0.34]);
    spear(standing(x, z, yaw), 0, tall - 0.05, 0.7, 0.16, 0);
    for (const s of [0, 1]) {
      const way = yaw + s * Math.PI;
      const to = standing(x, z, way);
      // His breastplate, a keel down it and the clan's claws across.
      plate(
        to,
        [
          [-0.42, 0.72],
          [0.42, 0.72],
          [0.74, 1.5],
          [0.66, 2.5],
          [-0.66, 2.5],
          [-0.74, 1.5],
        ],
        { z: 0.6, deep: 0.34, cut: 0.07, m: plating(WALL.light) },
      );
      plate(
        to,
        [
          [-0.09, 0.85],
          [0.09, 0.85],
          [0.15, 2.2],
          [0, 2.42],
          [-0.15, 2.2],
        ],
        { z: 0.93, deep: 0.08 },
      );
      for (const e of [-1, 1]) {
        lamp(to, [e * 0.24, 2.3], [e * 0.58, 2.18], 0.945, 0.06);
        bolt(to, [e * 0.34, 0.9], 0.94, 0.05);
      }
      claws(to, [0.38, 1.5], 0.947, 0.62, n * 2 + s);
      const [dx, dz] = [-Math.sin(way), -Math.cos(way)];
      warMask([x + 0.24 * dx, gy(x, z) + 2.95, z + 0.24 * dz], way, 4.9, -0.3);
      // Its flanks: a long plate each, a lamp up it.
      const side = standing(x, z, way + Math.PI / 2);
      plate(
        side,
        [
          [-0.3, 0.8],
          [0.3, 0.8],
          [0.42, 2.4],
          [0.3, 4.3],
          [0, 4.62],
          [-0.3, 4.3],
          [-0.42, 2.4],
        ],
        { z: 0.7, deep: 0.2, cut: 0.06, m: plating(WALL.light * 0.85) },
      );
      lamp(side, [0, 1.2], [0, 2.3], 0.905, 0.07);
      lamp(side, [0, 3], [0, 4], 0.905, 0.07, 0.3);
    }
  });
};
