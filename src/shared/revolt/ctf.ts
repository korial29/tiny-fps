// The insurgent city in capture the flag (the user, 2027-01-01: "the map isn't available in CTF"): the city as it
// stands, not mirrored. Red holds the west relay's court, blue the building site's yard. The balance is in where
// things stand: the same times by each way for both sides (ctf.test.ts, docs/UPRISING.md).
import { TEX } from '../types';
import type { Brush, Spawn, TeamDef, WorldDef } from '../world';
import { REVOLT_ARENA } from './arena';

import { SITE } from './data';
import type { Box, Vec3 } from './data';
import { CLOTHS, DOWN, FLAGS, NOSE, OVER, STEPS_UP, YARD } from './bases';
import { RUN_JUMPS, across, hop } from './routes';

const [N, S, E] = [0, Math.PI, -Math.PI / 2];

/**
 * Each side's start, in the closed rooms that open on its yard: red's in the two dens, blue's in the builders' shed and
 * behind the digger. Nobody sees one from the other side's way in.
 */
const RED: Spawn[] = [
  [-42.6, 0, 8, N],
  [-41.2, 0, 9.6, N],
  [-42.6, 0, 11.2, N],
  [-41.2, 0, 12.4, N],
  [-41.4, 0, -6.4, S],
  [-42.7, 0, -7.8, S],
  [-41.4, 0, -9.2, S],
  [-42.7, 0, -10.6, S],
];
const BLUE: Spawn[] = [
  [42.6, 0, 16, N],
  [41.2, 0, 16, N],
  [39.8, 0, 16.2, E],
  [38.4, 0, 16.2, E],
  [42, 0, 18.2, N],
  [40.2, 0, 18.6, N],
  [42.6, 0, 3.8, S],
  [38.5, 0, 18.6, E],
];

const red: TeamDef = {
  base: FLAGS[0],
  spawns: RED,
  rack: [-41, 0, 4.1],
  blade: [-25.9, 0, 9.5],
  rifle: [-38.2, 0, 5.2],
  flak: [-18.6, 0, -3.1],
  rail: [-42, 5.4, 17.4],
  rocket: [-35.2, 5, 16.1],
};
const blue: TeamDef = {
  base: FLAGS[1],
  spawns: BLUE,
  rack: [38, 0, 4.6],
  blade: [25.7, 0, 9],
  rifle: [36.9, 0, 11.2],
  flak: [20.8, 0, -3],
  rail: [31, SITE.first, 4],
  rocket: [30.9, 2.6, 18.9],
};

/**
 * The ways between the flags, each a point after another from red's to blue's: the square, the avenue and the south
 * street, the station, the roofs. A side's bots spread over them by where they cross the city's middle (LANES).
 */
export const WAYS = {
  square: [
    [-36.6, 0, 1.8],
    [-26.1, 0, 2.6],
    [-9.6, 0, 3.4],
    [-5, 0, 3],
    [0, 0, -2.4],
    [6, 0, 2.6],
    [10.6, 0, 3.4],
    [20, 0, 2.6],
    [36.2, 0, 9.6],
  ],
  street: [
    [-36.6, 0, 1.8],
    [-26.1, 0, 5.3],
    [-26.1, 0, 12.9],
    [-23.3, 0, 20.9],
    [0, -0.1, 23.6],
    [23, 0, 21],
    [28.8, 0, 21],
    [36.2, 0, 11],
  ],
  station: [
    [-36.6, 0, 1.8],
    [-31.6, -0.1, -11.8],
    [-23.4, 0, -18.8],
    [-16, 0, -18.4],
    [-12, 0, -24],
    [0, 0, -34.4],
    [12, 0, -24],
    [19.6, 0, -18.4],
    [36.4, 0, 1],
  ],
  roofs: [
    [-21, 5.2, 18],
    [-10.8, 4, 18.5],
    [0, 4, 16.2],
    [10.8, 4, 18.5],
    [21, 5.2, 18],
  ],
} satisfies Record<string, Vec3[]>;

/** Where each way crosses the city's middle, in the order of WAYS. */
export const LANES: Box[][] = [
  [[-4, 4, 0, 3.4, -17, 17.2]],
  [[-4, 4, -0.1, 3.4, 17.2, 44]],
  [[-4, 4, 0, 3.4, -48, -17]],
  [[-4, 4, 3.5, 8, -48, 30]],
];

/**
 * Where a man put down comes back: of the havens (deathmatch/havens.ts) 25 to 50 m from his flag, sixteen a side in
 * every quarter of his half, on the ground and on the roofs. Chosen for the same mean times to both flags: 6.2 s to
 * his own and 9.1 s to the other's at a marine's pace; with every haven, blue came back 0.8 s nearer its own.
 */
const CAMPS: [Vec3[], Vec3[]] = [
  [
    [-30, 5.4, -25.02],
    [-27.2, 5.4, -28.5],
    [-27.2, 5.4, -21.73],
    [-21.52, 5.4, -35.77],
    [-21.52, 5.4, -25.25],
    [-20.77, 5.2, 16.75],
    [-14.3, 0, -18.48],
    [-14.3, 4.8, -11.38],
    [-14.2, 0, 28.54],
    [-13.57, 5.2, -3],
    [-11.97, 4, 16.75],
    [-10.69, 0, 27.33],
    [-9.85, -0.1, 23.77],
    [-5.57, 4, 16.75],
    [-5, 0, 27.1],
    [0, 0, -7.58],
  ],
  [
    [-1.15, 0, 20.68],
    [-0.41, -0.1, 23.55],
    [0.3, 0, 34.33],
    [7, 0, 11.55],
    [8.75, 4, 16.75],
    [9.9, 0, -29.52],
    [10.09, 0, 34.45],
    [12.93, -0.1, 23.7],
    [14.3, 0, -18.48],
    [15.25, 6, -8],
    [15.31, 1.4, -22.48],
    [15.75, 4.2, -27.9],
    [15.75, 2.8, -25.08],
    [21.75, 0, -36],
    [21.8, 5.8, -25.25],
    [26, 5.8, -15.72],
  ],
];

/** A skin of what is drawn in full by the client's chunk: crates' wood, lit as they are. */
const skin = ([x0, x1, y0, y1, z0, z1]: Box): Brush => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  top: TEX.WOOD,
  side: TEX.WOOD,
  ghost: true,
});
/** No hand holds on a sheet. */
const yard: Brush[] = [...YARD.map(skin), ...CLOTHS.map(b => ({ ...skin(b), slick: true }))];

/** The mixer under the site's first floor: its tops leave a body no room to walk off, so nobody gets on it. */
const mixer = ({ min, max }: Brush): boolean =>
  min[0] >= 25.7 && max[0] <= 26.9 && min[2] >= -12.5 && max[2] <= -11.1 && max[1] < 1.6;

export const REVOLT_CTF: WorldDef = {
  ...REVOLT_ARENA,
  brushes: [...REVOLT_ARENA.brushes.map(b => (mixer(b) ? { ...b, sheer: true } : b)), ...yard],
  teams: [red, blue],
  lanes: LANES,
  // The links a bot takes more gladly for its way: the car to the station's street, the container to the roofs.
  routes: [[], [], NOSE.map(hop), [...STEPS_UP.slice(2), ...DOWN].map(hop)],
  camps: CAMPS,
  jumps: [...RUN_JUMPS, ...STEPS_UP.slice(0, 2).map(hop), across(OVER)],
  // As many close to each flag, and as far: the double damage waits half way, in the middle of the roofs' bridge (at its west end the fight for it fell on red's men coming back), the super armour
  // in the leader's hall.
  ammo: [
    ...REVOLT_ARENA.ammo!.filter(
      ([x, , z]) => !(x === -41.4 && z === 23.2) && !(x === -37.3 && z === 5),
    ),
    [-39, 0, -3.7],
    [43.2, 0, 1.4],
  ],
  // The arena's, but the one at red's flag: further up its court, as blue's is from its own.
  packs: REVOLT_ARENA.packs!.map(([x, y, z]): Vec3 =>
    x === -42.8 && z === -3 ? [-42.6, 0, -4] : [x, y, z],
  ),
  cells: [
    [-20, 4.8, -13.4],
    [23, 5.8, -37.4],
    [0, 6.2, -27.2],
    [38.6, 3.2, 18.7],
    [-42, 5.4, -8],
  ],
  furies: [[0, 4, 16.2]],
  plates: [[-2.8, 0, -15.4]],
};
