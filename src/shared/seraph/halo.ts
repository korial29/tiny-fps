// Seraphfall's Halo (docs/SERAPH.md, passage 8): the broken ring over the head and the crest on the
// skull it is reached from. On the centre line, written once: the arcs at either side are twins.
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { raised, WALL_STEPS } from './raise';
import { MID, type Piece, type Vec3 } from './constants';
import { FRAME, LEVEL } from './frame';
import { SKULL } from './torso';

/**
 * The crest: a wall along the skull's middle, run along from either side and kicked off toward the
 * ring. Its top is out of a hand's reach from anywhere, so nobody walks along it to the ring.
 */
export const CREST = { half: 0.5, top: LEVEL.halo + 3 };
export const CREST_BOX = piece(
  'halo',
  SKULL.x[0],
  SKULL.top,
  MID - CREST.half,
  SKULL.x[1],
  CREST.top,
  MID + CREST.half,
  'x',
);

/**
 * The ring: three arcs round the head, open toward the back. `off` is how far the side arcs' inner
 * faces stand from the centre line, `wide` an arc's width, `x` the side arcs' [tail end, crown].
 */
export const RING = { off: 10, wide: 2, x: [FRAME.head + 2, FRAME.crown] };
const side = (s: number): Piece => {
  const [a, b] = [MID + s * RING.off, MID + s * (RING.off + RING.wide)].sort((p, q) => p - q);
  return piece('halo', RING.x[0], LEVEL.halo - 1, a, RING.x[1], LEVEL.halo, b, 'x');
};
export const RING_BOXES = [
  side(1),
  side(-1),
  piece(
    'halo',
    RING.x[1] - RING.wide,
    LEVEL.halo - 1,
    MID - RING.off,
    RING.x[1],
    LEVEL.halo,
    MID + RING.off,
    'z',
  ),
];

/** The double damage: on the crown arc's middle. */
export const FURY: Vec3 = [RING.x[1] - RING.wide / 2, LEVEL.halo, MID];

/** The crest is slick: the ninja's chain would put him on its top. Its brushes are raised to its drawn arch (raise.ts). */
export const halo = (): Brush[] => [
  ...raised(CREST_BOX, WALL_STEPS.crest).map(b => ({ ...b, slick: true })),
  ...RING_BOXES.map(brushOf),
];
