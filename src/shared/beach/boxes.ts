import type { Brush } from '../world';
import { BLUE, RED, ZED, type Vec3 } from './constants';
import { walked } from './ground';

// ---------------------------------------------------------------------------------------------
// Boxes.

export const box = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  top: number,
  tint?: Vec3,
): Brush => ({ min: [x0, y0, z0], max: [x1, y1, z1], top, side: top, ...(tint ? { tint } : {}) });
export const ghost = (b: Brush): Brush => ({ ...b, ghost: true });

export const flip = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
  ...(b.tint ? { tint: b.tint === RED ? BLUE : b.tint } : {}),
});
export const flipPoint = ([x, y, z]: Vec3): Vec3 => [x, y, ZED - z];
export const both = (l: Vec3[], ...mid: Vec3[]): Vec3[] => [...l, ...l.map(flipPoint), ...mid];

/** A piece of the wreck or of a camp for whoever draws it: what it is and its box. */
export interface Piece {
  kind: string;
  min: Vec3;
  max: Vec3;
}
/**
 * A piece as a generator makes it: what the scenery draws (client/hulk/) and the ghost brush it
 * draws it on, collided with. level.ts lists the brushes and the pieces in their fixed orders.
 */
export interface Part {
  kind: string;
  brush: Brush;
}
export const part = (kind: string, b: Brush): Part => ({ kind, brush: ghost(b) });
/** The piece a part is drawn as: its kind and its brush's corners. */
export const pieceOf = ({ kind, brush: { min, max } }: Part): Piece => ({ kind, min, max });

/** The highest and the lowest ground under a rectangle. */
export const under = (x0: number, z0: number, x1: number, z1: number): [number, number] => {
  const l = [0, 0.25, 0.5, 0.75, 1].flatMap(u =>
    [0, 0.25, 0.5, 0.75, 1].map(v => walked(x0 + (x1 - x0) * u, z0 + (z1 - z0) * v)),
  );
  return [Math.max(...l), Math.min(...l)];
};
/**
 * A piece lying on the sand: its top `h` over the highest ground under it (to 1/32 m), its foot
 * half a metre under the lowest.
 */
export const lay = (
  kind: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
  tex: number,
  tint?: Vec3,
): Part => {
  const [hi, lo] = under(x0, z0, x1, z1);
  return part(kind, box(x0, lo - 0.5, z0, x1, Math.round((hi + h) * 32) / 32, z1, tex, tint));
};
/** The middle of a piece's top: where a pack or a rack stands on it. */
export const on = (b: Brush): Vec3 => [
  (b.min[0] + b.max[0]) / 2,
  b.max[1],
  (b.min[2] + b.max[2]) / 2,
];
