// The motor pools of an open map: where each side's jeeps and planes will park, by the plan (data.ts).
// No setting's own. No DOM, no Node API.
import type { Spawn } from '../../world';
import { CAR_R, CAR_X, CAR_Z, PLANE_R, PLANE_X, PLANE_Z } from './data';
import type { Laid, MotorPool, Rect } from './types';

/** The ground red's pool takes, its flag at (x, z): kept clear of cover. */
export const poolCells = ([x, z]: readonly number[]): Rect[] =>
  [-1, 1].flatMap(s =>
    (
      [
        [PLANE_X, PLANE_Z, PLANE_R],
        [CAR_X, CAR_Z, CAR_R],
      ] as const
    ).map(([u, v, r]): Rect => [x + s * u - r, z + v - r, x + s * u + r, z + v + r]),
  );

/** Red's pool, then blue's, its half turn, on the ground at `y`. */
export const poolsOf = ({ w, l, bases: [[bx, bz]] }: Laid, y: number): [MotorPool, MotorPool] => {
  const spot = (u: number, v: number): Spawn => [bx + u, y, bz + v, 0];
  const red: MotorPool = {
    cars: [spot(-CAR_X, CAR_Z), spot(CAR_X, CAR_Z)],
    planes: [spot(-PLANE_X, PLANE_Z), spot(PLANE_X, PLANE_Z)],
  };
  const turn = ([x, h, z]: Spawn): Spawn => [w - x, h, l - z, Math.PI];
  return [
    red,
    {
      cars: [turn(red.cars[0]), turn(red.cars[1])],
      planes: [turn(red.planes[0]), turn(red.planes[1])],
    },
  ];
};
