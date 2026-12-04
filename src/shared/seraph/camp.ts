// Seraphfall's camps (docs/SERAPH.md): the perch at a wing's tip, red's, with its spawns and racks.
import type { Spawn } from '../world';
import { mine, piece } from './boxes';
import type { Vec3 } from './constants';
import { LEVEL, PERCH, WING } from './frame';

const [X0, X1] = PERCH.x;
const [Z0, Z1] = PERCH.z;

/** The platform: every route leaves it by its front edge (z = Z0), toward the body. */
export const PERCH_BOX = piece(mine, 'perch', X0, LEVEL.perch - 2, Z0, X1, LEVEL.perch, Z1);

/** The flag, on the perch's middle. */
export const BASE: Vec3 = [WING.flag[0], LEVEL.perch, WING.flag[1]];

/** Eight, in two rows behind the flag, facing the body (yaw 0 looks toward -z). */
export const SPAWNS: Spawn[] = [27, 33, 44, 50].flatMap((x): Spawn[] => [
  [x, LEVEL.perch, 187.5, 0],
  [x + 3, LEVEL.perch, 190, 0],
]);

/** The racks, along the front of the perch either side of the flag: the gun, the katana, the rail gun, the rifle. */
export const GUNS: Vec3 = [31, LEVEL.perch, 181];
export const BLADES: Vec3 = [49, LEVEL.perch, 181];
export const RAILS: Vec3 = [24.5, LEVEL.perch, 184];
export const RIFLES: Vec3 = [59.5, LEVEL.perch, 184];
/** The rocket launcher's, between the katana's and the rifle's, nearer the edge. */
export const ROCKETS: Vec3 = [54, LEVEL.perch, 178.5];
