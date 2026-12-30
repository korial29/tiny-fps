// Where an animal may be: the world's brushes and ground, asked without allocating (called each frame).
import { atPoint, ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';

/** Whether the box of half side r round (x, y, z) meets no brush. */
export const free = (w: World, x: number, y: number, z: number, r: number): boolean => {
  // The grid's cells are far wider than r: the four corners' cells are all it touches.
  for (let k = 0; k < 4; k++) {
    const list = atPoint(w, x + (k & 1 ? r : -r), z + (k & 2 ? r : -r));
    for (let i = 0; i < list.length; i++) {
      const { min, max } = w.def.brushes[list[i]];
      if (
        x + r > min[0] &&
        x - r < max[0] &&
        y + r > min[1] &&
        y - r < max[1] &&
        z + r > min[2] &&
        z - r < max[2]
      ) {
        return false;
      }
    }
  }
  return true;
};

const way: Vec3 = [0, 0, 0];
const from: Vec3 = [0, 0, 0];
/** Metres free from (x, y, z) along (dx, dy, dz), at most `max`, for a sphere of radius `grow`. */
export const ahead = (
  w: World,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  max: number,
  grow: number,
): number => {
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  way[0] = dx / l;
  way[1] = dy / l;
  way[2] = dz / l;
  from[0] = x;
  from[1] = y;
  from[2] = z;
  return ray(w, from, way, max, grow);
};

/** The angle a brought to -pi..pi. */
export const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const lim = (v: number, m: number): number => Math.min(Math.max(v, -m), m);
/** The share of the way an eased value goes in dt at the rate k (1/s). */
export const ease = (k: number, dt: number): number => 1 - Math.exp(-k * dt);
