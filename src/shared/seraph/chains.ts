// Seraphfall's chains, red's (docs/SERAPH.md, passages 6 and 9): the stair of links under the
// wing, the deck beside it, the anchor and its tongue toward the sword's guard, and the walk round.
// Every box here touches the next: this is the route a body walks, drops and pulls itself up along.
import type { Brush } from '../world';
import { mine, piece } from './boxes';
import { MID } from './constants';
import { LANE, LEVEL, PERCH } from './frame';
import { GUARD } from './sword';

const [CX0, CX1] = LANE.chains;
const EDGE = PERCH.z[0];

/** The stair: `n` links of `long` metres, each `drop` under the one before, from the perch's edge. */
export const STAIR = { n: 10, long: 3, drop: 2 };
export const LINKS = Array.from({ length: STAIR.n }, (_, k): Brush => {
  const top = LEVEL.perch - (k + 1) * STAIR.drop;
  const z1 = EDGE - k * STAIR.long;
  return piece(mine, 'link', CX0, top - 1, z1 - STAIR.long, CX1, top, z1, 'z');
});
const FOOT = EDGE - STAIR.n * STAIR.long;
/** The floor under the stair: 2 m under the guard, so that the guard's edge is caught from a jump. */
export const DEEP = LEVEL.low - 2;

/**
 * The anchor: the floor the stair ends on, out to the Ribs' lane; and its tongue toward the guard,
 * which stops GUARD.gap short of it (passage 9).
 */
const TIP = MID + GUARD.half + GUARD.gap;
export const ANCHOR = piece(mine, 'link', CX0, DEEP - 1, FOOT - 9, GUARD.x[1], DEEP, FOOT, 'x');
export const TONGUE = piece(
  mine,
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
 * The facing chain (passage 6): a deck beside the stair's lower links, half a metre over the
 * anchor. Off the link `HANG` (its top 11.5 m over the deck) a walk off the side hurts; a hang
 * from its edge and a drop, or a vault from the next link down, does not.
 */
export const DECK = { top: DEEP + 0.5, wide: 8, links: 6 };
export const DECK_BOX = piece(
  mine,
  'link',
  CX1,
  DECK.top - 1,
  FOOT,
  CX1 + DECK.wide,
  DECK.top,
  FOOT + DECK.links * STAIR.long,
  'z',
);

/**
 * The walk round the sword's gap: a chain from the anchor along the stair's lane to level with the
 * guard, and a link across to the guard's flank, 2 m under its top: a pull-up. Longer than the
 * dash by 30 m, with the embers on it.
 */
export const ROUND = { z: [MID + GUARD.half - 6, MID + GUARD.half - 2] };
export const ROUND_BOXES = [
  piece(mine, 'link', CX0, DEEP - 1, ROUND.z[0], CX1, DEEP, FOOT - 9, 'z'),
  piece(mine, 'link', CX1, DEEP - 1, ROUND.z[0], GUARD.x[0], DEEP, ROUND.z[1], 'x'),
];

/** Geysers of embers on the walk round, x, z and radius: at its outer edge, a body's width left beside each. */
export const EMBERS = [
  [CX0 + 0.5, FOOT - 15, 0.6],
  [CX1 - 0.5, FOOT - 24, 0.6],
];

export const chains = (): Brush[] => [...LINKS, ANCHOR, TONGUE, DECK_BOX, ...ROUND_BOXES];
