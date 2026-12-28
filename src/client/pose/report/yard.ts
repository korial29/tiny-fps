// The yard pose-report runs its moves in: a floor at y = 0 and, each on its own stretch, what a
// move needs. The real physics (move()) runs on it, so a vault, a roll or a wall-run happens as in
// a match.
import { TEX } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { Brush, World } from '../../../shared/world';

type Box = [[number, number, number], [number, number, number]];
const box = ([min, max]: Box): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });

/** Where each move's obstacle stands. */
export const SPOTS = {
  /** A hurdle 1 m high and 0.3 m deep across the lane z = 0, its near face at x = 10. */
  hurdle: [
    [10, 0, -2],
    [10.3, 1, 2],
  ] as Box,
  /** A roof 5 m up (x 150 to 160, z -5 to 5): run off its east edge for a big drop. */
  roof: [
    [150, 0, -5],
    [160, 5, 5],
  ] as Box,
  /** A ledge 2 m high facing west (x 50 to 54, z 18 to 22): jump at it to hang and climb. */
  ledge: [
    [50, 0, 18],
    [54, 2, 22],
  ] as Box,
  /** A long wall 6 m high (x 100 to 101, z 30 to 90): run north beside it for a wall-run. */
  wall: [
    [100, 0, 30],
    [101, 6, 90],
  ] as Box,
};

/** A cave's ceiling (hang.ts): the wall it is come up, x 235, then 4.6 m over the floor, 5 past x = 212, a ridge hanging 0.25 m under it. */
const CAVE: Box[] = [
  [
    [235, 0, -62],
    [237, 8, -18],
  ],
  [
    [212, 4.6, -62],
    [235, 6, -18],
  ],
  [
    [198, 5, -62],
    [212, 6, -18],
  ],
  [
    [217, 4.35, -62],
    [217.8, 4.6, -18],
  ],
];

/** The yard, built once. */
export const yard: World = build({
  brushes: [
    box([
      [-300, -5, -100],
      [300, 0, 100],
    ]),
    ...Object.values(SPOTS).map(box),
    ...CAVE.map(box),
  ],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 40, 0]] },
    { base: [0, 0, 40], spawns: [[0, 0, 40, 0]] },
  ],
  floor: -50,
  // Lit as Highline is (src/shared/map.ts): the shots harness draws a played move here, and a dim
  // overhead sun left the runner black. Nothing else here reads the light.
  sun: { dir: [0.6, 0.64, 0.48], color: [2.6, 2.3, 1.8] },
  sky: [
    [0.04, 0.2, 0.72],
    [0.72, 0.86, 0.98],
  ],
});
