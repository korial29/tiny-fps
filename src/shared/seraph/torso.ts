// Seraphfall's torso (docs/SERAPH.md): the back the Halo route crosses, the sternum the Ribs route
// crosses, the ribs of the arcade (red's, passage 5) and the skull under the Halo.
import type { Brush } from '../world';
import { line, mine, piece } from './boxes';
import { MID } from './constants';
import { FRAME, KICK, LANE, LEVEL, TORSO } from './frame';
import { SHOULDER_Z } from './wing';

const [BX0, BX1] = TORSO.back;
const [SX0, SX1] = TORSO.sternum;

/** The back: one slab over the ribcage, from wing root to wing root. */
export const BACK = piece(
  line,
  'bone',
  BX0,
  LEVEL.high - 1,
  MID - TORSO.half,
  BX1,
  LEVEL.high,
  MID + TORSO.half,
  'x',
);

/** The sternum: the floor of the ribcage on the centre line, the arcades land on its two edges. */
export const STERNUM = piece(
  line,
  'bone',
  SX0,
  LEVEL.mid - 1,
  MID - TORSO.breast,
  SX1,
  LEVEL.mid,
  MID + TORSO.breast,
  'x',
);

// ---------------------------------------------------------------------------------------------
// Passage 5, the rib arcade: two ribs whose faces look at each other KICK.ribs apart over the void
// between the shoulder and the sternum. The first is run along from the shoulder, the second to the
// sternum; neither spans the void alone, so the kick from one to the other is the way.

const RM = (LANE.ribs[0] + LANE.ribs[1]) / 2;
/** The ribs' [foot, top], their thickness, and how far along z each goes: [far, near]. */
export const RIBS = {
  y: [LEVEL.mid - 2, LEVEL.high - 1],
  thick: 2,
  first: [SHOULDER_Z[0] - 14, SHOULDER_Z[0]],
  second: [MID + TORSO.breast, MID + TORSO.breast + 14],
};
const rib = (s: number, [z0, z1]: number[]): Brush => {
  const face = RM + (s * KICK.ribs) / 2;
  const [a, b] = [face, face + s * RIBS.thick].sort((p, q) => p - q);
  return piece(mine, 'rib', a, RIBS.y[0], z0, b, RIBS.y[1], z1, 'z');
};
/** Toward the tail (its face looks at +x), then toward the head. */
export const RIB_BOXES = [rib(-1, RIBS.first), rib(1, RIBS.second)];

// ---------------------------------------------------------------------------------------------
// The skull: a block past the back's head end, 3 m over it, pulled up onto from a jump.

export const SKULL = { x: [FRAME.head, FRAME.head + 12], half: 6, top: LEVEL.high + 3 };
export const SKULL_BOX = piece(
  line,
  'bone',
  SKULL.x[0],
  SKULL.top - 10,
  MID - SKULL.half,
  SKULL.x[1],
  SKULL.top,
  MID + SKULL.half,
  'x',
);

export const torso = (): Brush[] => [BACK, STERNUM, SKULL_BOX];
