import { LAYOUT } from '../../shared/moon';
import { UP, lit } from '../moonbase/brick';
import { GLOW } from '../flag/flag';
import { dress, place, smooth } from '../mesh';
import { moonbase } from '../moonbase';
import { hull } from '../moonbase/moonhull';

const POLE = dress(
  smooth(
    [
      [1, 0],
      [1, 1],
    ],
    6,
  ),
  [0.5, 0.52, 0.56],
);
const BLOB = dress(
  smooth(
    [
      [0, -1],
      [1, 0],
      [0, 1],
    ],
    6,
  ),
  [1, 1, 1],
);
/** The wrecked lander's hull, its length along -z. */
export const SHIP = dress(
  smooth(
    [
      [0, 0],
      [0.5, 1.6],
      [0.85, 3.5],
      [1, 6],
      [1, 10],
      [0.8, 12.5],
      [0.55, 14],
      [0, 14],
    ],
    12,
  ),
  [0.9, 0.9, 0.92],
);
/** An antenna's dish, a lens facing -z. */
export const DISH = dress(
  smooth(
    [
      [0, 0],
      [2.2, 0.6],
      [0, 0.9],
    ],
    12,
  ),
  [0.8, 0.82, 0.86],
);
/** A light mast standing at height y: a pole h high, a foot, a glowing lamp. */
export const mast = (
  o: number[],
  x: number,
  z: number,
  y: number,
  h = 10,
  rgb = [1, 0.93, 0.75],
) => {
  place(o, POLE, [x, y, z], UP, [0, 0, 0], [0.2, 0.2, h]);
  place(o, POLE, [x, y, z], UP, [0, 0, 0], [0.5, 0.5, 0.5]);
  lit(o, GLOW, () => place(o, BLOB, [x, y + h + 0.4, z], UP, [0, 0, 0], [0.55, 0.55, 0.45], rgb));
};

/** Red's half: everything but the landing pads (pad.ts), the crater, the stars and the Earth, on the map's LAYOUT. */
export const base = (o: number[]) => {
  moonbase(o);
  hull(o);
  for (const [x, z] of LAYOUT.masts.slice(0, LAYOUT.masts.length / 2)) {
    mast(o, x, z, 0);
  }
};
