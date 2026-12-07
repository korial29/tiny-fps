import { LAYOUT } from '../../shared/moon';
import { TAU } from '../../shared/physics';
import { UP, face, lit } from '../moonbase/brick';
import { GLOW, ring } from '../flag/flag';
import { dress, place, smooth } from '../mesh';
import type { Vec3 } from '../mesh';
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
/**
 * A landing pad (radius 13) with its painted rings and 24 lights; its ship is drawn by craft.ts.
 * The disc tops out 2 cm above the pad's metal brush (0.25): level with it, the two fought for the depth buffer.
 */
const pad = (o: number[], px: number, pz: number) => {
  place(
    o,
    dress(
      smooth(
        [
          [13, 0],
          [13, 0.27],
          [0, 0.27],
        ],
        32,
      ),
      [0.13, 0.13, 0.15],
    ),
    [px, 0, pz],
    UP,
    [0, 0, 0],
    1,
  );
  ring(o, [px, 0.29, pz], 7.6, 8, [0.8, 0.8, 0.82]);
  for (let i = 0; i < 24; i++) {
    const t = (i * TAU) / 24;
    const [x, z] = [px + 11.6 * Math.cos(t), pz + 11.6 * Math.sin(t)];
    const q = (a: number, b: number): Vec3 => [x + a, 0.31, z + b];
    lit(o, 1.8, () =>
      face(
        o,
        [q(-0.25, -0.25), q(0.25, -0.25), q(0.25, 0.25), q(-0.25, 0.25)],
        i % 3 ? [1, 0.95, 0.8] : [1, 0.45, 0.1],
        [x, -5, z],
      ),
    );
  }
};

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

/** Red's half: everything but the crater, the stars and the Earth, on the map's LAYOUT. */
export const base = (o: number[]) => {
  moonbase(o);
  hull(o);
  for (const [px, pz] of LAYOUT.pads.slice(0, LAYOUT.pads.length / 2)) {
    pad(o, px, pz);
  }
  for (const [x, z] of LAYOUT.masts.slice(0, LAYOUT.masts.length / 2)) {
    mast(o, x, z, 0);
  }
};
