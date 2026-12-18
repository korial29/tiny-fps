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
  ruin: [STONE, BONE],
  terrace: [STONE, BONE],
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

/**
 * A piece of the body: a box from (x0, y0, z0) to (x1, y1, z1) and its kind, what the sculptor
 * draws over (LAYOUT, level.ts). Its brush is brushOf()'s.
 */
export const piece = (
  kind: Kind,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  along?: 'x' | 'z',
): Piece => ({ kind, min: [x0, y0, z0], max: [x1, y1, z1], ...(along ? { along } : {}) });

/**
 * The brush of a piece, a ghost: while the map is a grey box it is drawn, tinted by its kind; the
 * sculptor draws its mesh instead.
 */
export const brushOf = ({ kind, min, max }: Piece): Brush => {
  const [tex, tint] = LOOK[kind];
  return ghost({ min, max, top: tex, side: tex, ...(tint ? { tint } : {}) });
};

/** The middle of a piece's top: where a pack or a rack stands on it. */
export const on = (b: Pick<Brush, 'min' | 'max'>): Vec3 => [
  (b.min[0] + b.max[0]) / 2,
  b.max[1],
  (b.min[2] + b.max[2]) / 2,
];
