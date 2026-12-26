// Where Kazehime's fight is, and what her winds share to be drawn there: her floor, what a cover stops, a point of her
// as she was last drawn, a mark on the floor. Nothing allocated a frame but her point's.
import { DECK, FLOOR } from '../../../shared/altar/data';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { kazeKit } from '../../kaze/kit';
import type { Point } from '../../kaze/data/joints';
import { drawn } from '../../kaze/state';
import type { Vec3 } from '../../mesh';
import type { Floats } from '../../verts';
import { POINT, point } from '../storm/write';
import { LIFT } from './data';

/** The floor of the nave, and its marks' height. */
export const GROUND = DECK;
export const FLAT = GROUND + LIFT;
const [X0, Z0, X1, Z1] = FLOOR;
/** Whether (x, z) is on it. */
export const within = (x: number, z: number): boolean => x > X0 && x < X1 && z > Z0 && z < Z1;

const [O, D]: [Vec3, Vec3] = [
  [0, 0, 0],
  [0, 0, 0],
];
/** How far a box lets go `up` metres over the floor from (x, z) along (dx, dz), a unit, `far` at most: the rule's own ray (gales.ts stops(), wind.ts sheltered()). */
export const clear = (
  w: World,
  x: number,
  z: number,
  dx: number,
  dz: number,
  up: number,
  far: number,
): number => {
  [O[0], O[1], O[2]] = [x, GROUND + up, z];
  [D[0], D[1], D[2]] = [dx, 0, dz];
  return ray(w, O, D, far);
};

/** Where her `name` is, else `up` metres over her feet. */
export const herPoint = (name: Point, x: number, y: number, z: number, up: number): Vec3 =>
  drawn.at && kazeKit.point ? kazeKit.point(drawn.at, name) : [x, y + up, z];

/** Numbers of a quad. */
export const QUAD = 6 * POINT;
/** Writes a rectangle lying on the floor from (ax, az) to (bx, bz), `half` wide each side, coloured `ca` at its start and `cb` at its end. */
export const bar = (
  a: Floats,
  w: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  y: number,
  half: number,
  ca: readonly number[],
  cb: readonly number[] = ca,
): number => {
  const d = Math.hypot(bx - ax, bz - az) || 1;
  const [sx, sz] = [(-(bz - az) / d) * half, ((bx - ax) / d) * half];
  w = point(a, w, ax - sx, y, az - sz, ca);
  w = point(a, w, ax + sx, y, az + sz, ca);
  w = point(a, w, bx + sx, y, bz + sz, cb);
  w = point(a, w, ax - sx, y, az - sz, ca);
  w = point(a, w, bx + sx, y, bz + sz, cb);
  w = point(a, w, bx - sx, y, bz - sz, cb);
  return w;
};
