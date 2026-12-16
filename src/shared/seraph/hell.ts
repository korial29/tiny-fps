// Seraphfall's Hell, red's (docs/SERAPH.md "Hell"): the crust of basalt under the wing that a fall
// lands on instead of killing, the stair hewn up from it to the Chains, and the islets of rock that
// float between Hell and the body, each with a pickup and off every route. The river of lava along
// the centre line is the one gap in the crust, and whoever falls in it dies (WorldDef.floor): it
// keeps Hell from being a fourth way between the camps.
import type { Brush } from '../world';
import { brushOf, on, piece } from './boxes';
import { DEEP } from './chains';
import { MID, type Piece, type Vec3 } from './constants';
import { FRAME, LANE, LEVEL, WING } from './frame';
import { flight } from './stairs';

/** Half the river's width, either side of the centre line: wider than a dash and a second jump carry, from islet to islet too. */
export const RIVER = 15;

/** The crust under red's wing, from the river's bank to the wall past the perch. */
export const CRUST = piece(
  'crust',
  0,
  LEVEL.crust - 1,
  MID + RIVER,
  FRAME.wide,
  LEVEL.crust,
  WING.edge,
);

/**
 * The stair from the crust up to the walk round, run as the others (stairs.ts): off the round
 * chain's flank toward the tail, between the two hangers that end by it (z 122 and 141.5) and
 * 2 m clear of the embers. Each step is a block of rock down to the crust.
 */
export const CRAG = { z: [133, 137], rise: 0.4, tread: 0.5 };
export const CRAGS = flight(
  'crag',
  'x',
  -1,
  LANE.chains[0],
  CRAG.z,
  DEEP,
  [Math.round((DEEP - LEVEL.crust) / CRAG.rise) - 1, CRAG.rise, CRAG.tread],
  LEVEL.crust,
);

/** An islet's top: a square box `half` metres either side of (x, z), a metre thick. */
const islet = (x: number, z: number, half: number, top: number): Piece =>
  piece('islet', x - half, top - 1, z - half, x + half, top, z + half);

/**
 * The islets, red's: small ones (4 m) carry health or ammo, large ones (8 m) armour or a gun. How
 * each is reached is flown in hell.test.ts and written as legs in routes/seraph.ts (ISLETS).
 */
export const ISLETS = {
  /** 3.5 m east of the tongue and 0.5 m over it: a sprint jump. Health. */
  ember: islet(48.5, 134, 2, -5.5),
  /** 3 m west of the walk round and 0.5 m under it: a sprint jump. Ammo. */
  cinder: islet(21, 116, 2, -6.5),
  /** Over the river, 1.5 m off red's bank and 1.5 m over the crust: a jump and a second jump. Health. */
  brand: islet(54, MID + RIVER - 3.5, 2, LEVEL.crust + 1.5),
  /** 3 m past the ember and 0.5 m over it: a sprint jump. Armour. */
  anvil: islet(57.5, 136.5, 4, -5),
  /**
   * 5 m west of the anchor and 0.5 m under it: a sprint jump and a second jump. The flak shotgun's rack; in a
   * ranked room (conquest) a super armour (WorldDef.rankPlates).
   */
  forge: islet(17, 146, 4, -6.5),
};

/** What the islets carry, red's: points on their tops. */
export const HELL: { packs: Vec3[]; ammo: Vec3[]; vests: Vec3[]; flak: Vec3 } = {
  packs: [on(ISLETS.ember), on(ISLETS.brand)],
  ammo: [on(ISLETS.cinder)],
  vests: [on(ISLETS.anvil)],
  flak: on(ISLETS.forge),
};

/** Hell's pieces, in the order they are written. */
export const HELL_PIECES = [CRUST, ...CRAGS, ...Object.values(ISLETS)];

export const hell = (): Brush[] => HELL_PIECES.map(brushOf);
