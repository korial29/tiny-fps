// Seraphfall's sword (docs/SERAPH.md, passage 9): the blade through the chest and its guard under
// the body, the floor the Chains route crosses the centre line on. Written once, on the line.
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { MID, type Piece, type Vec3 } from './constants';
import { FRAME, LANE, LEVEL } from './frame';

/**
 * The guard: a bar along z under the chest, as wide as the Ribs' lane over it, `half` either side
 * of the centre line. The blade goes through its middle, `blade` half-wide. `gap` is the void
 * between the anchor's tongue and the guard's end: a sprint jump and a dash reach its edge 2 m up
 * with the hands, not the feet (REACH.dash would be a hand's width too far).
 */
export const GUARD = { x: LANE.ribs, half: 16, blade: 1, gap: 10 };
export const GUARD_BOX = piece(
  'sword',
  GUARD.x[0],
  LEVEL.low - 1,
  MID - GUARD.half,
  GUARD.x[1],
  LEVEL.low,
  MID + GUARD.half,
  'z',
);
const blade = (y0: number, y1: number): Piece =>
  piece(
    'sword',
    FRAME.chest - GUARD.blade,
    y0,
    MID - GUARD.blade,
    FRAME.chest + GUARD.blade,
    y1,
    MID + GUARD.blade,
  );
/** Under the guard down to Hell, and over it up to the sternum: two boxes, the guard between. */
export const BLADE = [blade(LEVEL.hell + 1, LEVEL.low - 1), blade(LEVEL.low, LEVEL.mid - 1)];

/** The super armour: on the guard, on the centre line, clear of the blade. */
export const PLATE: Vec3 = [GUARD.x[0] + 1.5, LEVEL.low, MID];

export const sword = (): Brush[] => [GUARD_BOX, ...BLADE].map(brushOf);
