// The military equipment of the trenches' five round zones (the user, 2026-12-22: "larger round zones holding
// military equipment (scenery)"): where each large piece stands and the boxes that stop a body on it, which
// client/beachhead/trench/gear/ draws it over. Nothing here is used, taken or manned. Every round keeps a way
// 2 m wide between any two of its entrances (trenches.test.ts). The small things on the walls are the
// drawing's alone. No DOM, no Node API.
import { box, ghost } from '../beach/boxes';
import { WOOD } from '../beach/constants';
import { TEX } from '../types';
import type { Brush } from '../world';
import { gy } from './ground';

/** A box round a piece's middle, from its floor: x0, y0, z0, x1, y1, z1. */
type Part = [number, number, number, number, number, number];
/** A large piece: its middle on the floor, half its size along x and z, its height, what it sounds of; its boxes when it is not one. */
export interface Piece {
  at: [x: number, z: number];
  half: [number, number];
  high: number;
  tex: number;
  parts?: Part[];
}

/** One trail of the howitzer on the side `s`, splayed: a box a step. */
const trail = (s: 1 | -1): Part[] =>
  [0, 1, 2, 3].map(k => {
    const [x, z] = [0.6 + 0.48 * k, 0.42 + 0.22 * k];
    const [a, b] = [s * (z - 0.16), s * (z + 0.32)];
    return [x, 0, Math.min(a, b), x + 0.48, 0.62 - 0.1 * k, Math.max(a, b)];
  });

/** Every large piece by its name. */
export const GEAR = {
  // The mortar pit (135, 22): the mortar in its middle, its rounds in a rack, crates and rounds' tubes.
  mortar: {
    at: [135.2, 22],
    half: [0.75, 0.42],
    high: 1.5,
    tex: TEX.METAL,
    parts: [
      [-0.08, 0, -0.38, 0.68, 0.14, 0.38],
      [-0.08, 0, -0.16, 0.38, 0.85, 0.16],
      [-0.46, 0, -0.24, -0.08, 1.52, 0.24],
      [-0.66, 0, -0.42, -0.46, 0.5, 0.42],
    ],
  },
  bombs: { at: [134.05, 18.6], half: [0.95, 0.28], high: 0.74, tex: WOOD },
  mortarCrates: { at: [132.2, 23.95], half: [0.5, 0.35], high: 0.98, tex: WOOD },
  tubes: { at: [137.72, 24.28], half: [0.4, 0.4], high: 0.82, tex: WOOD },
  // The ammunition dump (147, 31.4): the stack under its tarpaulin, shells on a pallet, crates.
  stack: {
    at: [147, 28.05],
    half: [1.45, 0.62],
    high: 1.6,
    tex: WOOD,
    parts: [
      [-1.45, 0, -0.62, 0.04, 1.6, 0.62],
      [0.04, 0, -0.62, 1.45, 1.28, 0.62],
      [0.3, 1.28, -0.5, 1.1, 1.6, 0.02],
    ],
  },
  shells: { at: [149.42, 33.82], half: [0.62, 0.55], high: 0.98, tex: TEX.METAL },
  crates: { at: [144.15, 29.1], half: [0.52, 0.5], high: 1.22, tex: WOOD },
  longCrates: { at: [148.1, 35.05], half: [0.95, 0.32], high: 0.78, tex: WOOD },
  // The radio post (133, 83): the sets on their table, the generator, the mast, the dish, jerrycans.
  radios: {
    at: [134.25, 80.4],
    half: [1.1, 0.4],
    high: 1.25,
    tex: WOOD,
    parts: [
      [-1.1, 0, -0.4, 1.1, 0.8, 0.4],
      [-0.95, 0.8, -0.38, 0.85, 1.22, 0.1],
    ],
  },
  generator: { at: [136.15, 82.55], half: [0.4, 0.58], high: 0.88, tex: TEX.METAL },
  mast: { at: [132.1, 80], half: [0.1, 0.1], high: 6.8, tex: TEX.METAL },
  dish: { at: [134.1, 86.15], half: [0.36, 0.36], high: 1.3, tex: TEX.METAL },
  cans: { at: [129.72, 83.55], half: [0.2, 0.5], high: 0.5, tex: TEX.METAL },
  // The field gun (136, 102): the howitzer laid to the sea, its shells, its charges.
  howitzer: {
    at: [135.9, 102],
    half: [2.52, 1.4],
    high: 2.3,
    tex: TEX.METAL,
    parts: [
      [-0.55, 0, -0.62, 0.6, 1.3, 0.62],
      [-0.72, 0, -1.12, 0.28, 0.98, -0.7],
      [-0.72, 0, 0.7, 0.28, 0.98, 1.12],
      [-0.95, 1.3, -0.24, -0.05, 1.95, 0.24],
      [-1.4, 1.82, -0.2, -0.95, 2.35, 0.2],
      ...trail(1),
      ...trail(-1),
    ],
  },
  gunShells: { at: [136, 106.3], half: [1.1, 0.3], high: 0.86, tex: WOOD },
  charges: { at: [132.5, 99.55], half: [0.36, 0.6], high: 0.8, tex: WOOD },
  // The aid post (149, 91): two stretchers on trestles, chests, cases.
  stretcher: { at: [149.2, 94.3], half: [1.05, 0.34], high: 0.78, tex: TEX.FABRIC },
  stretcher2: { at: [151.6, 92.65], half: [0.34, 1.05], high: 0.78, tex: TEX.FABRIC },
  chests: { at: [146.62, 93.45], half: [0.5, 0.38], high: 0.98, tex: TEX.METAL },
  cylinders: { at: [146.55, 88.75], half: [0.42, 0.36], high: 1.2, tex: TEX.METAL },
} satisfies Record<string, Piece>;
export type GearName = keyof typeof GEAR;

/** The floor under the piece's middle: it stands level on it. */
export const gearFloor = ({ at }: Piece): number => gy(at[0], at[1]);

/** The piece's boxes, from under the floor up. */
export const gearBoxes = (g: Piece): Brush[] => {
  const [x, z] = g.at;
  const y = gearFloor(g);
  const all: Part[] = g.parts ?? [[-g.half[0], 0, -g.half[1], g.half[0], g.high, g.half[1]]];
  return all.map(([x0, y0, z0, x1, y1, z1]) =>
    ghost(box(x + x0, y0 ? y + y0 : y - 0.4, z + z0, x + x1, y + y1, z + z1, g.tex)),
  );
};

/** Every box of the equipment. */
export const GEAR_BOXES: Brush[] = Object.values(GEAR).flatMap(g => gearBoxes(g));
