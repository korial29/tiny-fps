// Seraphfall's torso (docs/SERAPH.md): the back the Halo route crosses, the sternum the Ribs route
// crosses, the ribs of the arcade (red's, passage 5) and the skull under the Halo.
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { MID, type Piece } from './constants';
import { FRAME, KICK, LANE, LEVEL, TORSO } from './frame';
import { SHOULDER_Z } from './wing';

const [BX0, BX1] = TORSO.back;
const [SX0, SX1] = TORSO.sternum;

/** The back: one slab over the ribcage, from wing root to wing root. */
export const BACK = piece(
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
// between the shoulder and the sternum. The first is run along from the shoulder and stops well
// short of the middle; the second starts past it and ends on the sternum. Neither is reached from
// the other's floor by a jump and a second jump, and a kick off the first that does not land on
// the second falls: the kick from rib to rib is the way, both ways.

const RM = (LANE.ribs[0] + LANE.ribs[1]) / 2;
/**
 * The ribs' [foot, top], their thickness, and how far along z each goes: [far, near]. `first` is 6 m
 * long: a run along it ends 14 m from the sternum, 2 m more than its last kick carries. `second`
 * starts 13.5 m from the shoulder: a jump and a second jump come to it under its foot.
 */
export const RIBS = {
  y: [LEVEL.mid - 2, LEVEL.high - 1],
  thick: 2,
  first: [SHOULDER_Z[0] - 6, SHOULDER_Z[0]],
  second: [MID + TORSO.breast, MID + TORSO.breast + 6.5],
};
const rib = (s: number, [z0, z1]: number[]): Piece => {
  const face = RM + (s * KICK.ribs) / 2;
  const [a, b] = [face, face + s * RIBS.thick].sort((p, q) => p - q);
  return piece('rib', a, RIBS.y[0], z0, b, RIBS.y[1], z1, 'z');
};
/** Toward the tail (its face looks at +x), then toward the head. */
export const RIB_BOXES = [rib(-1, RIBS.first), rib(1, RIBS.second)];

// ---------------------------------------------------------------------------------------------
// The skull: a block past the back's head end, 3 m over it, pulled up onto from a jump.

export const SKULL = { x: [FRAME.head, FRAME.head + 12], half: 6, top: LEVEL.high + 3 };
export const SKULL_BOX = piece(
  'bone',
  SKULL.x[0],
  SKULL.top - 10,
  MID - SKULL.half,
  SKULL.x[1],
  SKULL.top,
  MID + SKULL.half,
  'x',
);

/** The torso's pieces on the centre line (the ribs are red's, RIB_BOXES). */
export const TORSO_PIECES = [BACK, STERNUM, SKULL_BOX];

export const torso = (): Brush[] => TORSO_PIECES.map(brushOf);
