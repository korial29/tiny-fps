// The plasma pistol's small parts near (the user, 2026-12-06: its details finer): a collar round
// the emitter and a lip round the battery's mouth. Model space as sidearm.ts.
import type { Out } from '../../verts';
import { tube } from '../loft';
import { chromed } from './paint';
import { FOOT, LIP } from './data';

// The names importers take from here.
export { LIP } from './data';

const UP = [0.447, 0.894];

/** Appends the details (near only): round the emitter and round the battery's mouth. */
export const details = (out: Out) => {
  // A collar round the emitter, standing out of the front block's face, its front sloping in
  // under the emitter's glow.
  tube(
    out,
    [
      [0.2035, 0.0758, 0.0135, 0.0135],
      [0.2058, 0.0757, 0.0146, 0.0146],
      [0.2078, 0.0756, 0.0104, 0.0104],
    ],
    12,
    chromed(0.3),
  );
  // A rounded lip round the mouth of the battery's seat under the grip, its top in the shell.
  tube(
    out,
    LIP.map(([d, r]) => [FOOT[0] + UP[0] * d, FOOT[1] + UP[1] * d, r, r]),
    8,
    chromed(0.3),
  );
};
