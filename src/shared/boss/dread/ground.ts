// Where the Dreadnought may stand (docs/DREADNOUGHT.md "The body"): as wide as its hull against walls and
// covers, on a floor it need not climb, in its bounds. Pure: the host runs it after the physics' step, which
// moves a man's body.
import { STEP_H } from '../../constants/core';
import { floorAt, shove } from '../../physics/collision';
import { f32, len } from '../../physics/maths';
import type { PlayerState } from '../../types';
import { ray } from '../../world';
import type { World } from '../../world';
import type { Lair } from '../data';
import { inside } from '../jarl/ground';
import { DREAD_BOX, TREAD } from './data';

const [R, H] = DREAD_BOX;

/** The points of its hull looked at for a floor: its middle, then its edge all round. */
const SOLE: readonly (readonly [x: number, z: number])[] = [
  [0, 0],
  ...Array.from({ length: 8 }, (_, k): [number, number] => {
    const a = (k * Math.PI) / 4;
    return [Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9];
  }),
];

/** Whether it stands at (x, z), its feet at `y`: a floor as high under its whole hull, in its bounds. */
export const stands = (w: World, lair: Lair, x: number, z: number, y: number): boolean =>
  inside(lair, x, z) &&
  SOLE.every(([dx, dz]) => Math.abs(floorAt(w, x + dx, z + dz, y + STEP_H) - y) <= TREAD);

/** After a step of its from (x, y, z): its hull pushed out of the walls, then put back where it has no floor, along x or z alone when that will do. */
export const tread = (
  w: World,
  lair: Lair,
  p: PlayerState,
  x: number,
  y: number,
  z: number,
): void => {
  if (p.down || p.lock) {
    return;
  }
  const [dx, dz] = shove(p, w, H, R);
  const d = len(dx, dz);
  if (d) {
    [p.x, p.z] = [f32(p.x), f32(p.z)];
    const v = (p.vx * dx + p.vz * dz) / d;
    if (v < 0) {
      [p.vx, p.vz] = [f32(p.vx - (v * dx) / d), f32(p.vz - (v * dz) / d)];
    }
  }
  const on = (px: number, pz: number) => stands(w, lair, px, pz, y);
  if (on(p.x, p.z) || !on(x, z)) {
    return;
  }
  if (on(p.x, z)) {
    [p.z, p.vz] = [z, 0];
  } else if (on(x, p.z)) {
    [p.x, p.vx] = [x, 0];
  } else {
    [p.x, p.z, p.vx, p.vz] = [x, z, 0, 0];
  }
};

/** Whether a wall or a cover stands within `feel` metres of its hull, the way of the unit (fx, fz): at its knee and at its chest, across its width. */
export const fronted = (
  w: World,
  { x, y, z }: Pick<PlayerState, 'x' | 'y' | 'z'>,
  [fx, fz]: readonly [number, number],
  feel: number,
): boolean =>
  [-0.95, -0.5, 0, 0.5, 0.95].some(k => {
    const [s, far] = [k * R, R * Math.sqrt(1 - k * k) + feel];
    return [0.7, 2].some(
      up => ray(w, [x - fz * s, y + up, z + fx * s], [fx, 0, fz], far) < far - 1e-4,
    );
  });
