// The lorry's bed: planks for its floor and its drop sides, irons and hooks, lamps and flaps at its tail.
import type { Vec3 } from '../../../mesh';
import { block } from '../../../shape/rounded';
import { BED } from './data';
import { board, plate } from './kit';
import type { Inks } from './kit';

/** Boards one over the other between x0 and x1 along a side, their grain along it, straps over them. */
const side = (
  k: Inks,
  place: (x: number, y: number, z: number) => Vec3,
  x0: number,
  x1: number,
  straps: readonly number[],
) => {
  const { floor, side: top, half, boards } = BED;
  const h = (top - floor) / boards;
  board(k.gap, place, [x0, x1, floor - 0.02, top - 0.02], half - 0.03, 0.008);
  for (let i = 0; i < boards; i++) {
    const y = floor + i * h;
    board(k.wood, place, [x0, x1, y + 0.008, y + h - 0.008], half - 0.022, 0.022, (x, v) => [
      // One plank of the texture's eight, drawn out over the whole board.
      0.03 + ((x - x0) / (x1 - x0)) * 0.44 + (i % 2) * 0.5,
      0.25 * i + 0.04 + ((v - y) / h) * 0.18,
    ]);
  }
  for (const x of straps) {
    board(
      k.paint,
      place,
      [x - 0.04, x + 0.04, floor - 0.1, top + 0.01],
      half,
      0.022,
      undefined,
      false,
    );
  }
};

export const bed = (k: Inks, l: number) => {
  const { x0, y0, floor, side: top, half } = BED;
  const x1 = l - 0.06;
  block(k.paint, [x0, y0, -half + 0.03], [x1, floor, half - 0.03], 0.04, 0.03, 1);
  for (const e of [-1, 1]) {
    side(
      k,
      (x, y, z) => [x, y, e * z],
      x0,
      x1,
      [0.03, 0.27, 0.5, 0.73, 0.97].map(t => x0 + t * (x1 - x0)),
    );
    // A mud flap, a lamp.
    board(
      k.gap,
      (a, y, z) => [l - 0.14 + z, y, a],
      [e * 0.98 - 0.2, e * 0.98 + 0.2, 0.36, 0.88],
      0,
      0.02,
    );
    plate(k.red, [l - 0.045, 0.89, e * 0.72], [0, 0, 1], [1, 0, 0], 0.15, 0.1, 0.03);
  }
  // The board at its head, closed up to the tilt; the tailgate.
  board(
    k.wood,
    (z, y, d) => [x0 + 0.02 - d, y, z],
    [-half + 0.02, half - 0.02, floor - 0.06, top + 0.1],
    0,
    0.02,
    (z, y) => [y, z],
  );
  side(k, (x, y, z) => [l - 0.055 + (z - half), y, x], -half, half, [-1.1, -0.38, 0.38, 1.1]);
};
