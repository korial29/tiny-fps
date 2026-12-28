// The fort's rocks: rounded stones filling their boxes.
import type { Vec3 } from '../../mesh';
import { stone } from '../../shape/stone';
import { chance } from '../stuff';
import type { Stuff } from '../stuff';
import type { Piece } from './piece';

/** A rounded rock filling the half sizes `r` over (x, z), its foot under the ground. */
export const boulder = (out: number[], [x, y, z]: Vec3, [rx, ry, rz]: Vec3, shade = 1, lod = 3) => {
  const s = chance(x, z) * 40;
  const e = 0.62;
  const fat = (v: number) => Math.sign(v) * Math.abs(v) ** e;
  stone(
    out,
    lod,
    ([a, b, c]) => {
      const k =
        0.94 +
        0.05 * Math.sin(a * 5.1 + s) * Math.cos(c * 4.3 - s) +
        0.05 * Math.sin(b * 6.3 + c * 3.1 + s * 2);
      return [x + rx * fat(a) * k, y + ry * fat(b) * k, z + rz * fat(c) * k];
    },
    y,
    y + ry,
    s,
    shade,
    () => y - 0.3,
  );
};

export const rock = (out: number[], _: Stuff, p: Piece) => {
  const [x, , z] = p.to([0, 0, 0]);
  const [ax, , az] = p.to([p.l / 2, 0, p.w / 2]);
  const [rx, rz] = [Math.abs(ax - x), Math.abs(az - z)];
  const [cx, y, cz] = p.to([0, 0, 0]);
  boulder(out, [cx, y, cz], [rx * 1.06, p.h * 1.04, rz * 1.06], 0.95, 4);
  // Two stones at its foot.
  for (const k of [0, 1]) {
    const a = 6.28 * chance(x, z, k + 1);
    const r = 0.22 + 0.2 * chance(x, z, k + 5);
    boulder(
      out,
      [x + Math.cos(a) * rx * 1.1, y, z + Math.sin(a) * rz * 1.1],
      [r, r * 0.8, r],
      0.85,
      2,
    );
  }
};
