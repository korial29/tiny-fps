// Seraphfall's heart (docs/SERAPH.md, passage 7): the stairs up from the sword's guard, and from the
// basin under the chest to the sternum. On the centre line, written once.
// The basin is dry: WorldDef.water makes every body under its level swim, wherever it is
// (physics/modes.ts, wade), and the Chains route is 12 m under the basin. See the plan's "As built".
import type { Brush } from '../world';
import { brushOf, piece } from './boxes';
import { MID, type Piece, type Vec3 } from './constants';
import { LEVEL, TORSO } from './frame';
import { flight } from './stairs';
import { GUARD } from './sword';

/**
 * The spine's stair from the guard to the basin: a flight up from either end of the guard, beside it
 * (`side`, x), to a landing on the line at the basin's gate. `n` steps of `rise` by `tread`, from a
 * pad flush with the guard.
 */
export const SPINE = {
  side: [GUARD.x[1], GUARD.x[1] + 3],
  x: GUARD.x[1] + 4.5,
  n: 19,
  rise: 0.5,
  tread: 0.65,
  pad: 2.5,
};
const STEP = [SPINE.n, SPINE.rise, SPINE.tread];
const GATE = 2;
const TOP = LEVEL.low + (SPINE.n + 1) * SPINE.rise;
const spine = [
  piece('bone', GUARD.x[1], TOP - 1, MID - GATE, SPINE.x, TOP, MID + GATE),
  ...([1, -1] as const).flatMap(s => {
    const foot = MID + s * (GATE + SPINE.n * SPINE.tread);
    const [z0, z1] = s > 0 ? [foot, foot + SPINE.pad] : [foot - SPINE.pad, foot];
    return [
      ...flight('vertebra', 'z', s, MID + s * GATE, SPINE.side, TOP, STEP),
      piece('bone', SPINE.side[0], LEVEL.low - 1, z0, SPINE.side[1], LEVEL.low, z1),
    ];
  }),
];

/**
 * The basin: its floor level with the stair's landing, 2 m under where the ichor's surface would
 * be; a rim 1.2 m over that surface, open on the line toward the vertebrae (`gate` half-wide).
 */
const X0 = SPINE.x;
export const BASIN = {
  x: [X0, X0 + 11.5],
  half: 6,
  floor: LEVEL.ichor - 2,
  rim: LEVEL.ichor + 1.2,
  gate: GATE,
};
const [BX0, BX1] = BASIN.x;
export const BASIN_FLOOR = piece(
  'heart',
  BX0,
  BASIN.floor - 1,
  MID - BASIN.half,
  BX1,
  BASIN.floor,
  MID + BASIN.half,
);
const rim = (x0: number, z0: number, x1: number, z1: number): Piece =>
  piece('heart', x0, BASIN.floor, z0, x1, BASIN.rim, z1);
export const RIM = [
  rim(BX0, MID - BASIN.half, BX1, MID - BASIN.half + 1),
  rim(BX0, MID + BASIN.half - 1, BX1, MID + BASIN.half),
  rim(BX1 - 1, MID - BASIN.half + 1, BX1, MID + BASIN.half - 1),
  // Toward the sternum, either side of the gate.
  rim(BX0, MID - BASIN.half + 1, BX0 + 1, MID - BASIN.gate),
  rim(BX0, MID + BASIN.gate, BX0 + 1, MID + BASIN.half - 1),
];
/** The heart's stair: a flight up from the basin to the sternum's edge along either wall, over the rim, `wide` across. */
export const SINEW = { n: 11, rise: 0.5, tread: 0.75, wide: 2.5 };
const sinew = [1, -1].flatMap(s => {
  const wall = MID + s * (BASIN.half - 1);
  const side = s > 0 ? [wall - SINEW.wide, wall] : [wall, wall + SINEW.wide];
  const step = [SINEW.n, SINEW.rise, SINEW.tread];
  return flight('sinew', 'x', 1, TORSO.sternum[1], side, LEVEL.mid, step);
});

/** The armour in the basin, on the line. */
export const VEST: Vec3 = [(BX0 + BX1) / 2 + 1, BASIN.floor, MID];

/** The heart's pieces, in the order they are written. */
export const HEART_PIECES = [...spine, BASIN_FLOOR, ...RIM, ...sinew];

export const heart = (): Brush[] => HEART_PIECES.map(brushOf);
