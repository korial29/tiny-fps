// Seraphfall's ruins (docs/SERAPH.md, the user, 2026-12-15): a Gothic choir fallen with the seraph,
// its broken walls standing in a U round each camp, on the perch's back and its two sides; its front
// (z = PERCH.z[0]), where the three routes leave, stays open. Red's, written once; level.ts mirrors
// it for blue. Every wall is a box from the rim's fill up to the sill, which nobody reaches (a jump
// catches a ledge 2.2 m over the feet at most, frame.ts REACH): a runner runs along its inner face.
// The piers rise past it, a box each from the sill to their broken tops; a fallen block lies in a back
// corner. The client draws the windows, the rose and the tracery over them
// (client/seraph/ruins/).
import { piece } from './boxes';
import type { Piece } from './constants';
import { LEVEL, PERCH } from './frame';

/** The rim's fill the walls stand on (fill.ts), and the sill: the walls' top, 4 m over the perch. */
export const FOOT = LEVEL.perch - 0.1;
export const SILL = LEVEL.perch + 4;
/** How thick a wall is, metres. */
export const THICK = 1.8;

/**
 * The walls' lines, red's: the back's inner face on the perch's back edge, the sides' on the rim's
 * fill 0.7 m short of the perch's (2.3 m clear of the nearest spawn, 3.2 m of the rail gun's rack).
 */
export const WALLS = {
  back: { x: [PERCH.x[0] - 2.5, PERCH.x[1] + 2.5], z: [PERCH.z[1], PERCH.z[1] + THICK] },
  west: { x: [PERCH.x[0] - 2.5, PERCH.x[0] - 2.5 + THICK], z: [PERCH.z[0] + 3, PERCH.z[1]] },
  east: { x: [PERCH.x[1] + 2.5 - THICK, PERCH.x[1] + 2.5], z: [PERCH.z[0] + 3, PERCH.z[1]] },
};
export type Wall = keyof typeof WALLS;

/**
 * What stands of each wall, [from, to] along it. The back and the west whole; the east breached
 * twice, where the runners leap to the wing's arm (z 182) and land back from it (z 190, the limbs'
 * tests in stairs.test.ts).
 */
export const RUNS: { wall: Wall; at: number[] }[] = [
  { wall: 'back', at: WALLS.back.x },
  { wall: 'west', at: WALLS.west.z },
  { wall: 'east', at: [179, 180.4] },
  { wall: 'east', at: [184.2, 187.6] },
];

/**
 * The piers: on the back, the two corners, a pair either side of the rose behind the flag (x 40)
 * and one in each outer stretch; on each side, the front end and the middle. Each is [from, to]
 * along its wall and the height of its broken top over the perch.
 */
export const PIERS: { wall: Wall; at: number[]; top: number }[] = [
  { wall: 'back', at: [19.5, 21.5], top: 11.5 },
  { wall: 'back', at: [26.6, 28.2], top: 8.5 },
  { wall: 'back', at: [33, 34.8], top: 12 },
  { wall: 'back', at: [45.2, 47], top: 9.5 },
  { wall: 'back', at: [53.2, 54.8], top: 6 },
  { wall: 'back', at: [62.5, 64.5], top: 10 },
  { wall: 'west', at: [179, 180.6], top: 5.5 },
  { wall: 'west', at: [184.6, 186.2], top: 7.5 },
  { wall: 'east', at: [179, 180.4], top: 6.5 },
  { wall: 'east', at: [185.2, 186.8], top: 5 },
];

/** The fallen block in the back corner by the west wall, against both walls: x, z and its height over the perch. */
export const BLOCKS = [{ x: [WALLS.west.x[1], 23.7], z: [189.6, PERCH.z[1]], h: 0.8 }];

const wall = (w: Wall, y0: number, y1: number, at: number[]): Piece => {
  const { x, z } = WALLS[w];
  return w == 'back'
    ? piece('ruin', at[0], y0, z[0], at[1], y1, z[1], 'x')
    : piece('ruin', x[0], y0, at[0], x[1], y1, at[1], 'z');
};

/** Red's ruins: what stands of the three walls, the piers over them, the fallen block. */
export const RUIN_PIECES: Piece[] = [
  ...RUNS.map(r => wall(r.wall, FOOT, SILL, r.at)),
  ...PIERS.map(p => wall(p.wall, SILL, LEVEL.perch + p.top, p.at)),
  ...BLOCKS.map(b =>
    piece('ruin', b.x[0], LEVEL.perch, b.z[0], b.x[1], LEVEL.perch + b.h, b.z[1]),
  ),
];
