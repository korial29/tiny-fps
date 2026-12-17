// Seraphfall's fills (docs/SERAPH.md): boxes no mesh of their own is drawn over. Each sits under a
// part of a neighbour's mesh that reaches past that neighbour's box where a runner can stand on it or
// walk into it (client/seraph/reach.test.ts): what is seen is what is run on. They are no pieces of
// LAYOUT: the sculptor draws nothing for them, and they have no tint while the map is a grey box.
import type { Brush } from '../world';
import { box, ghost } from './boxes';
import { MID, STONE } from './constants';
import { FRAME, LEVEL, TORSO } from './frame';
import { COLLAR, LINTEL } from './wing';
import { SKULL } from './torso';

/** A fill from (x0, y0, z0) to (x1, y1, z1). */
const fill = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Brush =>
  ghost(box(x0, y0, z0, x1, y1, z1, STONE));

/**
 * How far the skull's flat top runs past its box toward each wing (client/seraph/skull.ts); toward
 * the crown it runs to 79.5, and its fill on to the wall past the crown, leaving no crack.
 */
const CRANIUM = { crown: FRAME.wide, half: 9 };
/** Where the back's slab ends behind (client/seraph/spine.ts): the last vertebra's ledge, and the slick ridge of the spine past it. */
const TAIL = { x: 22, ridge: 6 };

/** On the centre line: the skull's top round its box, the back's tail end and the spine's ridge. */
export const LINE_FILLS = (() => {
  const [z0, z1] = [MID - CRANIUM.half, MID + CRANIUM.half];
  const [k0, k1] = [MID - SKULL.half, MID + SKULL.half];
  const top = SKULL.top;
  const [bx] = TORSO.back;
  return [
    fill(SKULL.x[1], top - 1, z0, CRANIUM.crown, top, z1),
    fill(SKULL.x[0], top - 1, z0, SKULL.x[1], top, k0),
    fill(SKULL.x[0], top - 1, k1, SKULL.x[1], top, z1),
    fill(TAIL.x, LEVEL.high - 2.1, MID - 4, bx, LEVEL.high - 1.1, MID + 4),
    // The spine's ridge, a little over the back: slick, the ninja's chain would put him on it.
    { ...fill(TAIL.ridge, LEVEL.high - 1, MID - 2, bx, LEVEL.high + 0.2, MID + 2), slick: true },
  ];
})();

/**
 * Red's perch's rim: the coverts round its back and sides (client/seraph/perch.ts); its front is
 * the routes'. A generated Seraphfall's camp stands on it too (gen/seraph/).
 */
export const PERCH_RIM: Brush[] = [
  fill(19.5, 14, 192, 64.5, 15.9, 194.5),
  fill(19.5, 14, 176, 22, 15.9, 192),
  fill(62, 14, 176, 64.5, 15.9, 192),
];

/** Red's: the lintel's two heads, the lip of the back's flank and the perch's rim. */
export const fills = (): Brush[] => {
  const edge = MID + TORSO.half;
  const [l0, l1] = [LINTEL.min, LINTEL.max];
  return [
    // The collarbone's knuckled heads past each end of the lintel (client/seraph/rib.ts lintel()):
    // the one toward the tail bends out toward the perch, the other toward the body.
    fill(28.5, l0[1], COLLAR.lintel[0], l0[0], l1[1], COLLAR.lintel[1] + 1.5),
    fill(l1[0], l0[1], COLLAR.lintel[0] - 1.5, 50.8, l1[1], COLLAR.lintel[1]),
    // The lip of the flank rolled under the back's edge (client/seraph/back.ts flank()), either side of the Ribs' arcade.
    fill(28.9, LEVEL.high - 1.8, edge, 34.5, LEVEL.high - 0.8, edge + 2.4),
    fill(45.5, LEVEL.high - 1.8, edge, 57, LEVEL.high - 0.8, edge + 2.4),
    ...PERCH_RIM,
  ];
};
