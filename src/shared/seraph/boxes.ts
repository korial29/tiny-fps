// Seraphfall's boxes (docs/SERAPH.md): how a piece is written, noted for the sculptor and mirrored.
import type { Brush } from '../world';
import {
  BLUE,
  BONE,
  GOLD,
  ICHOR,
  IRON,
  METAL,
  PAINT,
  PLUME,
  RED,
  STEEL,
  STONE,
  ZED,
  type Kind,
  type Piece,
  type Vec3,
} from './constants';

/** The texture and the ambient tint a kind of piece is drawn with while the map is a grey box. */
const LOOK: Record<Kind, [tex: number, tint: Vec3]> = {
  feather: [PAINT, PLUME],
  bone: [STONE, BONE],
  rib: [STONE, BONE],
  limb: [STONE, BONE],
  vertebra: [STONE, BONE],
  link: [METAL, IRON],
  stair: [METAL, IRON],
  halo: [PAINT, GOLD],
  sword: [STEEL, IRON],
  heart: [STONE, ICHOR],
  sinew: [STONE, ICHOR],
  perch: [STONE, BONE],
  crust: [STONE, IRON],
  crag: [STONE, IRON],
  islet: [STONE, IRON],
};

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

/** The mirror image of a brush across z = MID; a red accent turns blue. */
export const flip = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
  ...(b.tint ? { tint: b.tint === RED ? BLUE : b.tint } : {}),
});
export const flipPoint = ([x, y, z]: Vec3): Vec3 => [x, y, ZED - z];
export const both = (l: Vec3[], ...mid: Vec3[]): Vec3[] => [...l, ...l.map(flipPoint), ...mid];

/** Red's pieces and the centre line's, in the order they are written: what LAYOUT lists. */
export const mine: Piece[] = [];
export const line: Piece[] = [];

/**
 * A piece of the body: a box from (x0, y0, z0) to (x1, y1, z1), noted in `l` with its kind. While
 * the map is a grey box the brush is drawn, tinted by its kind; the sculptor turns it into a ghost.
 */
export const piece = (
  l: Piece[],
  kind: Kind,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  along?: 'x' | 'z',
): Brush => {
  const [tex, tint] = LOOK[kind];
  const b = box(x0, y0, z0, x1, y1, z1, tex, tint);
  l.push({ kind, min: b.min, max: b.max, ...(along ? { along } : {}) });
  return ghost(b);
};

/** The middle of a piece's top: where a pack or a rack stands on it. */
export const on = (b: Brush): Vec3 => [
  (b.min[0] + b.max[0]) / 2,
  b.max[1],
  (b.min[2] + b.max[2]) / 2,
];
