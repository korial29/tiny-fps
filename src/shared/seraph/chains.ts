// Seraphfall's chains, red's (docs/SERAPH.md, passages 6 and 9): the stair under the
// wing, the deck beside it, the anchor and its tongue toward the sword's guard, and the walk round.
// Every box here touches the next: this is the route a body walks.
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { MID } from './constants';
import { LANE, LEVEL, PERCH } from './frame';
import { flight } from './stairs';
import { GUARD } from './sword';

const [CX0, CX1] = LANE.chains;
const EDGE = PERCH.z[0];

/**
 * The stair: an upper flight from the perch's edge, a landing `land` metres long (the vault's,
 * passage 6), a lower flight to the anchor. A sprint keeps its speed on it both ways; with steps
 * of 0.4 by 0.5 m the camera rises as on a slope (client/effects.ts STEP_EASE).
 */
export const STAIR = { rise: 0.4, tread: 0.5, upper: 29, lower: 24, land: 3.5 };
const STEP = [STAIR.rise, STAIR.tread];
const LAND_TOP = 4;
const LAND_Z = EDGE - STAIR.upper * STAIR.tread;
export const LANDING = piece(
  'link',
  CX0,
  LAND_TOP - 1,
  LAND_Z - STAIR.land,
  CX1,
  LAND_TOP,
  LAND_Z,
  'z',
);
const flights = [
  ...flight('stair', 'z', -1, EDGE, LANE.chains, LEVEL.perch, [STAIR.upper, ...STEP]),
  ...flight('stair', 'z', -1, LANDING.min[2], LANE.chains, LAND_TOP, [STAIR.lower, ...STEP]),
];
const FOOT = LANDING.min[2] - STAIR.lower * STAIR.tread;
/** The floor under the stair: 2 m under the guard, so that the guard's edge is caught from a jump. */
export const DEEP = LEVEL.low - 2;

/**
 * The anchor: the floor the stair ends on, out to the Ribs' lane; and its tongue toward the guard,
 * which stops GUARD.gap short of it (passage 9).
 */
const TIP = MID + GUARD.half + GUARD.gap;
export const ANCHOR = piece('link', CX0, DEEP - 1, FOOT - 9, GUARD.x[1], DEEP, FOOT, 'x');
export const TONGUE = piece(
  'link',
  GUARD.x[0] + 1,
  DEEP - 1,
  TIP,
  GUARD.x[1] - 1,
  DEEP,
  FOOT - 9,
  'z',
);

/**
 * The facing chain (passage 6): a deck `long` metres long, `off` metres out from the stair's flank,
 * a step under the anchor and 10.25 m under the stair's landing. Off the landing a walk or a jump
 * lands on the deck too fast (fall damage past a 10 m drop); a hang from its edge and a let-go falls
 * short of the deck, to Hell; the hang, a turn and a vault land on it unhurt. A second jump or a
 * dash late in a fall breaks any fall: no box can take that away.
 */
export const DECK = { top: DEEP - 0.25, off: 6, wide: 8, long: 18 };
export const DECK_BOX = piece(
  'link',
  CX1 + DECK.off,
  DECK.top - 1,
  FOOT,
  CX1 + DECK.off + DECK.wide,
  DECK.top,
  FOOT + DECK.long,
  'z',
);

/**
 * The curtain: the facing chain's hanging links, a wall along the flank of the stair's lower flight,
 * 6 m over the landing. From that flight, low enough to step off unhurt, the deck is out of reach:
 * the way to it is the vault, or the anchor.
 */
export const CURTAIN = piece(
  'link',
  CX1,
  DEEP - 1,
  FOOT,
  CX1 + 1,
  LAND_TOP + 6,
  LANDING.min[2],
  'z',
);

/**
 * The walk round the sword's gap: a chain from the anchor along the stair's lane to level with the
 * guard, and a link across to the guard's flank, 2 m under its top: a pull-up. Longer than the
 * dash by 30 m, with the embers on it.
 */
export const ROUND = { z: [MID + GUARD.half - 6, MID + GUARD.half - 2] };
export const ROUND_BOXES = [
  piece('link', CX0, DEEP - 1, ROUND.z[0], CX1, DEEP, FOOT - 9, 'z'),
  piece('link', CX1, DEEP - 1, ROUND.z[0], GUARD.x[0], DEEP, ROUND.z[1], 'x'),
];

/** Geysers of embers on the walk round, x, z and radius: at its outer edge, a body's width left beside each. */
export const EMBERS = [
  [CX0 + 0.5, FOOT - 15, 0.6],
  [CX1 - 0.5, FOOT - 24, 0.6],
];

/** The chains' pieces, in the order they are written. */
export const CHAIN_PIECES = [
  LANDING,
  ...flights,
  ANCHOR,
  TONGUE,
  DECK_BOX,
  CURTAIN,
  ...ROUND_BOXES,
];

export const chains = (): Brush[] => CHAIN_PIECES.map(brushOf);
