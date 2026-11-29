// What the forest leaves clear (the user, 2026-11-29): its paths and the glade walked behind the
// first palms (shared/beach/forest.ts), where no tree stands and its mass lies down to the
// ground, and the bunker's hatch with its concrete collar, where its sheet is cut.
import { BUNKER, WALKED, ZED } from '../../shared/beach';

/** How far the hatch's collar runs out round its opening, metres. */
export const COLLAR = 0.6;

/** Metres from (x, z) to the nearest walked rectangle of the forest: 0 in one. */
export const off = (x: number, z: number): number =>
  Math.min(
    ...WALKED.map(([x0, z0, x1, z1]) =>
      Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)),
    ),
  );

/** True on the forest's paths and glade, or within `m` metres of them: nothing grows there. */
export const cleared = (x: number, z: number, m = 1): boolean => off(x, z) < m;

/** True over the hatch's opening and its collar, a little more. */
export const collared = (x: number, z: number): boolean => {
  const [x0, x1] = BUNKER.HATCH;
  const r = BUNKER.W + COLLAR + 0.5;
  return x > x0 - COLLAR - 0.5 && x < x1 + COLLAR + 0.5 && Math.abs(z - ZED / 2) < r;
};
