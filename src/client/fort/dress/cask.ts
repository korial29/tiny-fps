// Barrels and vats of the dresses, hooped, on a round or a rounded plan.
import { ring, roundBox, swept } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import type { Ink } from '../../yard/kit';
import type { Piece } from '../props/piece';
import { upright } from './walls';

/** Staves on `plan` from `y0` to `y1`, bellied by `belly`, hoops at `hoops` (shares of the height). */
export const cask = (
  wood: Ink,
  iron: Ink,
  plan: readonly Rim[],
  [y0, y1]: readonly [number, number],
  belly: number,
  hoops: readonly number[],
  t = 0.035,
) => {
  const h = y1 - y0;
  const at = (k: number) => -belly * (2 * k - 1) ** 2;
  upright(wood, () =>
    swept(
      wood,
      plan,
      [
        [at(0) - 0.02, y0],
        [at(0.33) - 0.02, y0 + h * 0.33],
        [at(0.67) - 0.02, y0 + h * 0.67],
        [at(1) - 0.02, y1],
        [at(1) - 0.06, y1],
        [at(1) - 0.07, y1 - 0.05],
      ],
      true,
    ),
  );
  for (const k of hoops) {
    const y = y0 + h * k;
    swept(iron, plan, [
      [at(k) - 0.02, y - t - 0.01],
      [at(k), y - t],
      [at(k), y + t],
      [at(k) - 0.02, y + t + 0.01],
    ]);
  }
};

/** Four stood close in a piece's box; `draw` one at (x, z), its radius, its number. */
export const four = (
  { l, w }: Piece,
  draw: (x: number, z: number, r: number, i: number) => void,
) => {
  const r = Math.min(l, w) / 4 - 0.01;
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([x, z], i) => draw((x * l) / 4, (z * w) / 4, r, i));
};

/** The plan of a vat that fills a box: its corners well rounded. */
export const vatOf = ({ l, w }: Piece, n = 4): Rim[] =>
  roundBox(-l / 2, l / 2, -w / 2, w / 2, Math.min(l, w) * 0.36, n);

export const round = (x: number, z: number, r: number, n = 9): Rim[] => ring(x, z, r, n);
