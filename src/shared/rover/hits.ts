import { forward, gapTo, heightOf } from '../physics';
import { cylinder } from '../plasma';
import { reach as shipReach, struck as shipStruck } from '../ship/hits';
import { hidden } from '../world';
import type { Body } from '../physics';
import type { PlayerState, Rover } from '../types';
import type { World } from '../world';
import type { Vec3 } from './constants';
import { clamp } from '../maths/clamp';
import { ROVER, min, max, abs, sqrt } from './constants';
import { footprint, hulls } from './geometry';

/**
 * Where a shot from `o` along the unit `d` meets the vehicle's body within `m` metres: the
 * distance, or Infinity. A rover's body is its footprint()'s circles, BODY_H tall; a ship's is
 * ship.ts's spheres.
 */
export const struck = (r: Rover, o: Vec3, d: Vec3, m: number): number => {
  if (r.ship) {
    return shipStruck(r, o, d, m);
  }
  const t = min(
    ...footprint(r).map(([x, y, z]) => cylinder(o, d, { x, y, z }, ROVER.RB, ROVER.BODY_H)),
  );
  return t <= m ? t : Infinity;
};

/** The distance from `c` to the nearest point of the vehicle's body (struck()'s), 0 inside. */
export const reach = (r: Rover, c: Vec3): number =>
  r.ship
    ? shipReach(r, c)
    : min(
        ...footprint(r).map(([x, y, z]) => {
          const side = max(0, sqrt((c[0] - x) ** 2 + (c[2] - z) ** 2) - ROVER.RB);
          const up = max(0, y - c[1], c[1] - y - ROVER.BODY_H);
          return sqrt(side * side + up * up);
        }),
      );

/**
 * Whether a cut of `p` with this reach and arc (blade.ts's strike(), for a hull) meets the
 * vehicle: its hull() within reach of his centre on the floor plane, inside the arc round his look
 * (the hull's own angular radius counts), the heights overlapping and no brush before it.
 */
export const slashed = (
  w: World,
  r: Rover,
  p: PlayerState,
  { reach, arc }: { reach: number; arc: number },
): boolean => hulls(r).some(h => cuts(w, h, p, reach, arc));

/** Whether a cut of `p` with this reach and arc meets the body `h`. */
const cuts = (w: World, h: Body, p: PlayerState, reach: number, arc: number): boolean => {
  // From the nearest point of the hull's axis to him.
  const [dx, dz, y] = gapTo(h, p.x, p.z);
  const d = sqrt(dx * dx + dz * dz);
  const tall = heightOf(p);
  if (d - h.r > reach || p.y >= y + h.h || y >= p.y + tall) {
    return false;
  }
  const [fx, fz] = forward(p.yaw);
  const off = d > h.r ? abs(Math.atan2(fz * dx - fx * dz, -fx * dx - fz * dz)) : 0;
  const wide = d > h.r ? Math.asin(h.r / d) : Math.PI;
  const chest = p.y + 0.7 * tall;
  return (
    off <= arc + wide &&
    !hidden(w, [p.x, chest, p.z], [p.x - dx, clamp(chest, y, y + h.h), p.z - dz])
  );
};
