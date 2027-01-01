// A front's own frame: across it, up it, out of it, whichever way it faces.
import type { Vec3 } from '../../mesh';
import type { To } from '../kit';
import type { Front } from './data';

/** Takes [along, up, out] to the world: `along` is the world's own x or z, out is 0 on the wall. */
export const frontOf = ({ box: [x0, x1, , , z0, z1], face: [axis, e] }: Front): To =>
  axis === 0
    ? ([a, y, o]: Vec3): Vec3 => [(e > 0 ? x1 : x0) + e * o, y, a]
    : ([a, y, o]: Vec3): Vec3 => [a, y, (e > 0 ? z1 : z0) + e * o];
/** Whether the frame is a mirror of the world's: its smooth sheets then turn over. */
export const mirrored = ({ face: [axis, e] }: Front) => (axis === 0 ? e > 0 : e < 0);
