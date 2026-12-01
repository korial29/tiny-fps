// Seraphfall's heart (docs/SERAPH.md, passage 7): the vertebrae up from the sword's guard, and the
// basin under the chest. On the centre line, written once.
// The basin is dry: WorldDef.water makes every body under its level swim, wherever it is
// (physics/modes.ts, wade), and the Chains route is 12 m under the basin. See the plan's "As built".
import type { Brush } from '../world';
import { line, piece } from './boxes';
import { MID, type Vec3 } from './constants';
import { LEVEL, TORSO } from './frame';
import { GUARD } from './sword';

/**
 * The climb from the guard: `n` vertebrae `deep` metres each along x, each `rise` over the one
 * before, `half` wide either side of the line. The first stands clear of the blade by a hanging
 * body's width.
 */
export const SPINE = { x: GUARD.x[1] - 1.5, n: 4, deep: 1.5, rise: 2, half: 2 };
export const VERTEBRAE = Array.from({ length: SPINE.n }, (_, k): Brush => {
  const x = SPINE.x + k * SPINE.deep;
  const top = LEVEL.low + (k + 1) * SPINE.rise;
  // On the guard while over it, then hung beside it, each from 5 m under its top.
  const foot = x < GUARD.x[1] ? LEVEL.low : top - 5;
  return piece(line, 'vertebra', x, foot, MID - SPINE.half, x + SPINE.deep, top, MID + SPINE.half);
});

/**
 * The basin: its floor a pull-up over the last vertebra, 2 m under where the ichor's surface would
 * be; a rim 1.2 m over that surface, open on the line toward the vertebrae (`gate` half-wide).
 */
const X0 = SPINE.x + SPINE.n * SPINE.deep;
export const BASIN = {
  x: [X0, X0 + 11.5],
  half: 6,
  floor: LEVEL.ichor - 2,
  rim: LEVEL.ichor + 1.2,
  gate: 2,
};
const [BX0, BX1] = BASIN.x;
export const BASIN_FLOOR = piece(
  line,
  'heart',
  BX0,
  BASIN.floor - 1,
  MID - BASIN.half,
  BX1,
  BASIN.floor,
  MID + BASIN.half,
);
const rim = (x0: number, z0: number, x1: number, z1: number): Brush =>
  piece(line, 'heart', x0, BASIN.floor, z0, x1, BASIN.rim, z1);
export const RIM = [
  rim(BX0, MID - BASIN.half, BX1, MID - BASIN.half + 1),
  rim(BX0, MID + BASIN.half - 1, BX1, MID + BASIN.half),
  rim(BX1 - 1, MID - BASIN.half + 1, BX1, MID + BASIN.half - 1),
  // Toward the sternum, either side of the gate: the way out is a jump off this rim to the sternum's edge.
  rim(BX0, MID - BASIN.half + 1, BX0 + 1, MID - BASIN.gate),
  rim(BX0, MID + BASIN.gate, BX0 + 1, MID + BASIN.half - 1),
];
/** The sternum's edge over the basin's rim, x: TORSO.sternum's head end. */
export const ARCH = TORSO.sternum[1];

/** The armour in the basin, on the line. */
export const VEST: Vec3 = [(BX0 + BX1) / 2 + 1, BASIN.floor, MID];

export const heart = (): Brush[] => [...VERTEBRAE, BASIN_FLOOR, ...RIM];
