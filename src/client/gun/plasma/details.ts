// The plasma pistol's small parts near (the user, 2026-12-06: its details finer): a collar round
// the emitter and a seam round the nose. Model space as sidearm.ts.
import type { Out } from '../../verts';
import { tube } from '../loft';
import type { Paint } from '../loft';
import { metal, shade } from '../paint';

/** The dark violet of a seam between two panels of the body. */
const seam: Paint = shade([0.03, 0.01, 0.07], [0.09, 0.03, 0.18]);

/** The battery's foot seated, forward and up (reload.ts's SEAT), and its way up the grip. */
const FOOT = [-0.0434, -0.0868];
const UP = [0.447, 0.894];
/** The lip round the mouth of the battery's seat: how far up from the battery's foot, and its radius. */
export const LIP = [
  [0.017, 0.0168],
  [0.0195, 0.0198],
  [0.031, 0.0202],
];

/** Appends the details (near only): round the body's nose and round the battery's mouth. */
export const details = (out: Out) => {
  // A collar round the emitter, a millimetre proud of the nose, its front sloping in under the
  // emitter's glow.
  tube(
    out,
    [
      [0.193, 0.0777, 0.0141, 0.0141],
      [0.196, 0.0772, 0.0156, 0.0156],
      [0.2015, 0.0768, 0.0105, 0.0105],
    ],
    12,
    metal(0.3),
  );
  // A seam round the nose, ahead of the printed circuit, on the body's own 16 sides.
  tube(
    out,
    [
      [0.164, 0.0814, 0.0203, 0.0203],
      [0.1665, 0.0811, 0.0199, 0.0199],
    ],
    16,
    seam,
  );
  // A rounded lip round the mouth of the battery's seat under the grip, its top in the shell.
  tube(
    out,
    LIP.map(([d, r]) => [FOOT[0] + UP[0] * d, FOOT[1] + UP[1] * d, r, r]),
    8,
    metal(0.3),
  );
};
