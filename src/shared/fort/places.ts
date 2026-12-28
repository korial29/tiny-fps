// The infiltration's places in the fort (infiltration/types.ts FortDef): the start, the four ways in,
// the officer's posts and his shelter, the guards' rounds. Tested on the bots' mesh and with the real physics
// (fort.test.ts).
import type { FortDef, Searchlight } from '../infiltration/types';
import type { Spawn } from '../world';
import type { Vec3 } from './data';
import { BRIDGE, CRACKED, DEEP, HQ, LOFT, RADIO, SEWER, TOWERS, WALL } from './data';
import { lampAt, towerTo } from './towers';

/** Points at one height. */
const flat = (y: number, ...at: [number, number][]): Vec3[] => at.map(([x, z]) => [x, y, z]);

const UP = HQ.floor;

/** In the rocks to the south-west, facing the wall. */
export const START: Spawn = [-43, 0, 44.5, -0.6];

/** The searchlights' pools: their radius, and their ways over the floor, by tower (TOWERS.at). */
const POOL_R = 3;
const SWEEPS: Vec3[][] = [
  // From behind the gate over the yard's south to the lane before the crates.
  flat(0, [-5.6, 30], [-7.4, 23], [5, 21.6], [9, 14]),
  // From behind the cracked wall over the east yard to the way before the officer's building.
  flat(0, [30.2, 3], [25.4, -1.6], [20, -3], [13.4, -8]),
  // From the sewer's pit over the north yard to the shelter's front.
  flat(0, [-15, -30], [-15, -22.4], [-10.4, -19.6], [2.4, -19.8]),
];
const searchlights = TOWERS.at.map((t, k): Searchlight => {
  const [px, , pz] = towerTo(t)([0, TOWERS.top, 0]);
  const sweep = SWEEPS[k];
  const [mx, , mz] = sweep[Math.floor(sweep.length / 2)];
  return {
    at: lampAt(t),
    sweep,
    r: POOL_R,
    post: [px, TOWERS.top, pz, Math.atan2(px - mx, pz - mz)],
  };
});

export const PLACES: FortDef = {
  start: START,
  entries: [
    { name: 'gate', from: [0.6, 0, 37.5], to: [-5.6, 0, 29.6] },
    { name: 'wall', from: [36.4, 0, 0.2], to: [32.9, 0, 2.4] },
    { name: 'sewer', from: [-48.4, 0, -27.2], to: [-13.2, 0, -27.2] },
    { name: 'window', from: [-37.4, 0, 18], to: [-32.4, 4, 10.2] },
  ],
  weak: [
    // Through the whole of the east wall.
    { kind: 'wall', min: [WALL.half, 0, CRACKED.z0], max: [WALL.out, CRACKED.top, CRACKED.z1] },
    // In the loft's west wall.
    {
      kind: 'window',
      min: [LOFT.x0, LOFT.win.lo, LOFT.win.z0],
      max: [LOFT.x0 + 0.4, LOFT.win.hi, LOFT.win.z1],
    },
    // Across the tunnel, from its floor to its lid.
    {
      kind: 'grate',
      min: [SEWER.grate[0], -DEEP, SEWER.bore[0]],
      max: [SEWER.grate[1], -SEWER.lid, SEWER.bore[1]],
    },
  ],
  posts: [
    // His office, on the upper floor.
    [12.6, UP, -28.6, Math.PI],
    // The officers' mess.
    [-12.6, 0, 11, -Math.PI / 2],
    // The radio room.
    [-30.6, 0, -15.6, -Math.PI / 2],
  ],
  shelter: [-4, 0, -31.8],
  searchlights,
  rounds: [
    // Before the gate, on the player's side of it, his back to it: one goes round him by the road.
    { points: [[-6, 0, 37.6]], yaw: Math.PI / 2 + 0.4, always: true },
    // Outside the west wall, under the climb and by the ditch.
    { points: flat(0, [-38.6, 24], [-41.4, 11], [-38.4, -2], [-41.4, -21]), always: true },
    // Behind the gate, round the blast wall.
    { points: flat(0, [4.8, 24], [-6.4, 24], [-6.4, 31], [4.4, 31]) },
    // Round the mess.
    { points: flat(0, [-2.6, 16], [-18.4, 16], [-18.4, 2.4], [-2.6, 2.4]) },
    // The barracks' lane and the alley between the two roofs.
    { points: flat(0, [-20.6, 24], [-19.6, -2.6], [-31, -2.6]) },
    // Round the motor pool.
    { points: flat(0, [18.4, 29.4], [18.4, 16.4], [28.4, 16.4], [32, 29.8]) },
    // The east yard, past the cracked wall's crates.
    { points: flat(0, [28.6, 11.4], [28, 1.6], [18.4, -2], [18.4, 11.6]) },
    // Round the officer's building.
    { points: flat(0, [7, -11.6], [30.4, -11.2], [30.4, -32.4], [7, -32.4]) },
    // The shelter's front.
    { points: flat(0, [2.6, -24.4], [-10.6, -24], [-10.6, -19.4], [2.6, -19.4]) },
    // The north-west yard.
    { points: flat(0, [-20, -26.8], [-29.6, -23.6], [-29.6, -31.2], [-20, -31.4]) },
    // The bridge, from the officer's upper floor to the radio building's roof.
    {
      points: [
        ...flat(UP, [15, -16], [8, -16], [BRIDGE.x0 + 1, -16]),
        ...flat(RADIO.top, [-25, -15.4], [-28.2, -9.6]),
      ],
    },
    // The officer's building, below.
    { points: flat(0, [19, -15.6], [12.8, -19.4], [11.6, -24.4], [18.4, -25], [23.3, -19.6]) },
    // The yard's middle, round the emblem.
    { points: flat(0, [8, -9], [-8, -9], [-8, -1.6], [2.4, -1.6]) },
    // The barracks, through and back by the alley.
    { points: flat(0, [-28.1, -2], [-28.1, 8], [-25.1, 14], [-25.1, 22.6]) },
  ],
};

/** The garrison's spawns: where the rounds start, and before the officer's building. */
export const GARRISON: Spawn[] = [
  [19, 0, -11.4, Math.PI],
  [11, 0, -11.4, Math.PI],
  [27, 0, -11.4, Math.PI],
  ...PLACES.rounds
    .filter(r => r.points.length > 1 && r.points[0][1] === 0)
    .map(({ points: [[x, y, z]] }): Spawn => [x, y, z, 0]),
];

/** The player's: the start, and three more places in the same nook. */
export const RAIDERS: Spawn[] = [
  START,
  [-45.4, 0, 44.6, START[3]],
  [-43, 0, 47, START[3]],
  [-45.4, 0, 47, START[3]],
];
