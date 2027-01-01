// The uprising's places in the insurgent city (uprising/types.ts RevoltDef): the garrison's start, the three
// relays with their rebels' spawns (in the dens, out of sight of the ways in) and posts, the leader's hall.
import type { Relay, RevoltDef } from '../uprising/types';
import type { Spawn } from '../world';
import { HALL, RELAYS, SITE, TERRACE } from './data';
import type { Den, Vec3 } from './data';

const [S, W, E] = [Math.PI, Math.PI / 2, -Math.PI / 2];

/** In each den, two spawns away from its door, facing it. */
const SPAWNS: Record<Den['quarter'], Spawn[]> = {
  west: [
    [-35.6, TERRACE, 10, W],
    [-35.6, TERRACE, 14, W],
    [-30, TERRACE, -8, W],
    [-30, TERRACE, -13, W],
  ],
  north: [
    [-24.5, 0, -33, 0],
    [-20, 0, -33, 0],
    [24.5, 0, -33, 0],
    [20, 0, -33, 0],
  ],
  east: [
    [40.7, 0, -2.4, 0],
    [40.7, 0, -5, 0],
    [38.4, 0, 16.2, E],
    [38.4, 0, 18.8, E],
  ],
};

/** On the floor by the relay, and on the roofs over the ways to it. */
const POSTS: Record<Den['quarter'], Spawn[]> = {
  west: [
    [-33, TERRACE, 1.6, E],
    [-29.5, 5.6, 9, S],
    [-34, 6.4, -6.5, S],
    [-18, 5.2, -5.2, E],
  ],
  north: [
    [-6, 0, -27, S],
    [3, 0, -30.5, S],
    [-10, 4.8, -26.4, S],
    [20, 5.8, -21, S],
  ],
  east: [
    [34.5, SITE.first, 5.5, S],
    [26, SITE.first, 3, W],
    [29, SITE.second, -4.4, S],
    [25, 5.2, 18, W],
  ],
};

const relay = ({
  quarter,
  box: [x0, x1, y0, y1, z0, z1],
  mast,
}: (typeof RELAYS)[number]): Relay => ({
  box: { kind: 'wall', min: [x0, y0, z0], max: [x1, y1, z1] },
  mast: [(mast[0] + mast[1]) / 2, mast[3], (mast[4] + mast[5]) / 2],
  spawns: SPAWNS[quarter],
  posts: POSTS[quarter],
});

export const START: Spawn = [0, 0, 38, 0];
/** The player's: the start, and three more behind the same wall. */
export const SOLDIERS: Spawn[] = [START, [-3, 0, 40, 0], [3, 0, 40, 0], [0, 0, 42, 0]];

export const PLACES: RevoltDef = {
  start: START,
  relays: RELAYS.map(relay),
  gate: {
    kind: 'wall',
    min: [-HALL.gate, 0, HALL.z1 - HALL.t],
    max: [HALL.gate, HALL.lintel, HALL.z1],
  },
  leader: [0, 0, -14, S],
  square: [0, 0, -2],
};

/** Health and ammunition: in the garrison, on the square's two sides, in each quarter, on the roofs' far corners. */
export const PACKS: Vec3[] = [
  [-7, 0, 33],
  [10.6, 0, 2.5],
  [-42.5, TERRACE, 0],
  [-12.6, 0, -36],
  [36.4, 0, -6],
  [-29, 5.4, -22],
];
export const AMMO: Vec3[] = [
  [7, 0, 33],
  [-10.6, 0, -4],
  [-32.5, TERRACE, 5],
  [12.4, 0, -38.4],
  [25.6, SITE.first, -11],
  [24.6, 5.2, 17.6],
];
