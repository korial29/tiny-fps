// What the forest leaves clear (the user, 2026-11-29): its paths and the glade walked behind the
// first palms (shared/beach/forest.ts), where no tree stands and its mass lies down to the
// ground, and the bunker's hatch with its concrete collar, where its sheet is cut.
import { MOUTH, WALKED } from '../../shared/beach';
import { off, type Quad } from '../../shared/beach/forest';

/** How far the hatch's collar runs out round its opening, metres. */
export const COLLAR = 0.6;

/** True on the forest's paths and glade (`walked`: a generated beach's own), or within `m` metres of them: nothing grows there. */
export const cleared = (x: number, z: number, m = 1, walked: Quad[] = WALKED): boolean =>
  off(x, z, walked) < m;

/** True over the hatch's opening and its collar, a little more. */
export const collared = (x: number, z: number): boolean => {
  const [x0, z0, x1, z1] = MOUTH;
  const r = COLLAR + 0.5;
  return x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r;
};
