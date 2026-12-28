// A prop's own frame, for what draws it.
import type { Prop } from '../../../shared/fort/data';
import type { Vec3 } from '../../mesh';

/** A prop in its own frame: x along its long side, z across, from the middle of its foot. */
export interface Piece {
  l: number;
  h: number;
  w: number;
  to: (p: Vec3) => Vec3;
  /** Its middle, for its chances. */
  at: [number, number];
}

export const pieceOf = ({ box: [x0, x1, y0, y1, z0, z1] }: Prop): Piece => {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const long = x1 - x0 >= z1 - z0;
  return {
    l: long ? x1 - x0 : z1 - z0,
    w: long ? z1 - z0 : x1 - x0,
    h: y1 - y0,
    to: long ? ([x, y, z]) => [cx + x, y0 + y, cz + z] : ([x, y, z]) => [cx - z, y0 + y, cz + x],
    at: [cx, cz],
  };
};
