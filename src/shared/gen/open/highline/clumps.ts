// Highline's cover on an open map: each kind's footprint for the plan and its boxes. Every box is
// `sheer` and `slick`: shot over at its real height, but nobody climbs on it, so the bots' mesh
// makes no hop of it. The greenery's are collided only: the client draws its leaves. Heights over the floor, metres. No DOM, no Node API.
import { TEX } from '../../../types';
import type { Brush } from '../../../world';
import type { Palette } from '../../highline/data';
import type { Clump, ClumpKind, Vec3 } from '../types';

export const CLUMPS: readonly ClumpKind[] = [
  { k: 'grove', size: [6, 6], tall: true, weight: 3 },
  { k: 'plant', size: [6, 4], tall: true, weight: 3 },
  { k: 'pavilion', size: [12, 5], tall: true, weight: 2 },
  { k: 'container', size: [8, 3], tall: true, weight: 2 },
  { k: 'hedge', size: [9, 2], tall: false, weight: 4 },
  { k: 'skylight', size: [7, 4], tall: false, weight: 2 },
  { k: 'crates', size: [4, 3], tall: false, weight: 3 },
  { k: 'screen', size: [6, 1], tall: false, weight: 2 },
];

type Part = [lo: Vec3, hi: Vec3, top: number, side: number, tint?: Vec3, ghost?: true];
const { CONCRETE, GLASS, PAINT, STEEL } = TEX;

/** A kind's boxes, its long side L along x, D across: a grove is trees in a planter whose hedge hides a head, a plant two casings on a plinth, a pavilion a glass room under a slab. */
const PARTS: Record<string, (L: number, D: number, p: Palette) => Part[]> = {
  grove: (L, D, p) => [
    [[0, 0, 0], [L, 0.9, D], CONCRETE, CONCRETE, p.trim],
    [[0.6, 0.9, 0.6], [L - 0.6, 2.2, D - 0.6], PAINT, PAINT, undefined, true],
  ],
  plant: (L, D, p) => [
    [[0, 0, 0], [L, 0.3, D], CONCRETE, CONCRETE, p.facades[0]],
    [[0.3, 0.3, 0.3], [L / 2 - 0.2, 3, D - 0.3], STEEL, CONCRETE, p.steel],
    [[L / 2 + 0.2, 0.3, 0.3], [L - 0.3, 2.5, D - 0.3], STEEL, CONCRETE, p.steel],
  ],
  pavilion: (L, D, p) => [
    [[0, 0, 0], [L, 0.3, D], CONCRETE, CONCRETE, p.trim],
    [[0.7, 0.3, 0.7], [L - 0.7, 3.1, D - 0.7], GLASS, GLASS, p.glass],
    [[0.1, 3.1, 0.1], [L - 0.1, 3.5, D - 0.1], CONCRETE, CONCRETE, p.trim],
  ],
  container: (L, D, p) => [[[0, 0, 0], [L, 2.9, D], PAINT, PAINT, p.paints[0]]],
  hedge: (L, D, p) => [
    [[0, 0, 0], [L, 0.7, D], CONCRETE, CONCRETE, p.trim],
    [[0.3, 0.7, 0.3], [L - 0.3, 1.25, D - 0.3], PAINT, PAINT, undefined, true],
  ],
  skylight: (L, D, p) => [
    [[0, 0, 0], [L, 0.5, D], CONCRETE, CONCRETE, p.trim],
    [[0.4, 0.5, 0.4], [L - 0.4, 1.15, D - 0.4], GLASS, GLASS, p.glass],
  ],
  crates: (L, D, p) => [
    [[0, 0, 0], [1.9, 1.3, 1.9], PAINT, PAINT, p.paints[1]],
    [[2.1, 0, 0.5], [L, 1.1, D], STEEL, STEEL, p.steel],
  ],
  screen: (L, D, p) => [[[0, 0, 0.2], [L, 1.2, D - 0.2], CONCRETE, CONCRETE, p.trim]],
};

/** A clump's boxes on the floor at `y`. */
export const clumpBrushes = ({ k, q }: Clump, y: number, p: Palette): Brush[] => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const at = ([a, h, b]: Vec3): Vec3 =>
    w >= d ? [q[0] + a, y + h, q[1] + b] : [q[0] + b, y + h, q[1] + a];
  return PARTS[k](Math.max(w, d), Math.min(w, d), p).map(
    ([lo, hi, top, side, tint, ghost]): Brush => ({
      min: at(lo),
      max: at(hi),
      top,
      side,
      tint,
      sheer: true,
      slick: true,
      ...(ghost ? { ghost } : {}),
    }),
  );
};
