// The shells' marks and craters as built (issue #964): in their own frame, y up, the spot at the
// origin, built once; placed on the sand's slope where the shell falls (groundAxes()).
import { SHELL_CORE, SHELL_R } from '../../../shared/assault/data';
import { ground } from '../../../shared/relief';
import type { World } from '../../../shared/world';
import { basis, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ring } from '../../shape/lathe';
import { disc } from '../../shape/solid';
import { CRATER_R, CRATER_SIDES, MARK_TUBE, RIM, SCORCH } from './data';

/** The level of detail the rings are turned at (DETAIL[1]). */
const LOD = 1;
/** Axes whose forward is up: a ring() lies flat round it. */
const FLAT = basis(0, Math.PI / 2);
const WHITE = [1, 1, 1];

export interface ShellModel {
  /** The mark's rings, white (tinted and lit as drawn): round the deadly core, and at the reach. */
  core: number[];
  reach: number[];
  /** A crater: a scorched disc in a low rim of sand. */
  crater: number[];
}

export const shellModel = (): ShellModel => {
  const [core, reach, rim, crater]: number[][] = [[], [], [], []];
  ring(core, SHELL_CORE, MARK_TUBE, LOD, [0, 0, 0], FLAT, WHITE);
  ring(reach, SHELL_R, MARK_TUBE * 0.6, LOD, [0, 0, 0], FLAT, WHITE);
  disc(crater, [0, 0, 0], [0, 1, 0], [1, 0, 0], CRATER_R, CRATER_SIDES, SCORCH);
  ring(rim, RIM.R, RIM.r, LOD, [0, 0, 0], FLAT, RIM.rgb);
  place(crater, rim, [0, 0, 0], basis(0, 0), [0, 0, 0], [1, RIM.flat, 1]);
  return { core, reach, crater };
};

/** Metres either side the slope is read over. */
const STEP = 0.75;

/**
 * Axes [right, up, forward] at (x, z) with up the sand's normal there (the relief's), so that a
 * flat piece lies on the slope; straight up where the world has no relief.
 */
export const groundAxes = (w: World, x: number, z: number): [Vec3, Vec3, Vec3] => {
  const h = (dx: number, dz: number) => ground(w, x + dx, z + dz);
  const [gx, gz] = [h(STEP, 0) - h(-STEP, 0), h(0, STEP) - h(0, -STEP)];
  if (!Number.isFinite(gx) || !Number.isFinite(gz)) {
    return basis(0, 0);
  }
  const n: Vec3 = [-gx, 2 * STEP, -gz];
  const l = Math.hypot(...n);
  const u: Vec3 = [n[0] / l, n[1] / l, n[2] / l];
  // Right across the slope, in the x-y plane, as basis(0, 0)'s is [1, 0, 0] on the flat.
  const m = Math.hypot(u[1], u[0]);
  const r: Vec3 = [u[1] / m, -u[0] / m, 0];
  // Forward = up × right, as basis(0, 0)'s [0, 0, -1].
  const f: Vec3 = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]];
  return [r, u, f];
};
