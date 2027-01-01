// The insurgent city in deathmatch and survival (the user, 2027-01-01: "can we add it to the maps available?"):
// the uprising's city to the last brush, without its rules (WorldDef.revolt): no relay, no lives, no leader; the
// hall stands open and the masts are scenery. Its racks, its pick-ups and where one comes in (docs/UPRISING.md).
import type { Spawn, TeamDef, WorldDef } from '../world';
import { RELAYS, ROAD_LOW, SITE } from './data';
import type { Vec3 } from './data';
import { REVOLT } from './level';
import { PERCHES } from './perches';

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/**
 * The avenue's south end, where survival's humans start: a long street to see them come along, cars and the bus to
 * stand behind, the footbridge's stairs to the roofs. Of eleven places tried with bots alone, they lasted longest
 * here: about half a minute, against a quarter on the plaza or in the hall and 45 s on Highline (2027-01-01).
 */
const AVENUE: Spawn[] = [
  [-32.8, ROAD_LOW, 20.2, N],
  [-30.6, ROAD_LOW, 20.2, N],
  [-32.8, ROAD_LOW, 18, N],
  [-30.6, ROAD_LOW, 18, N],
  [-28.4, ROAD_LOW, 20.2, N],
  [-28.4, ROAD_LOW, 22.6, E],
  [-34, ROAD_LOW, 16, N],
  [-31.6, ROAD_LOW, 15.6, N],
];

/** Deathmatch's other places, beside the floors its bots can walk to (deathmatch/havens.ts): every quarter, on the ground and on the roofs. */
const CITY: Spawn[] = [
  // The plaza.
  [-1.5, 0, -2, S],
  [4.6, 0, 6.8, E],
  // The garrison.
  [-4, 0, 38, N],
  [4.6, 0, 40.4, N],
  [0, 0, 33, N],
  // West: the relay's court, the dens behind it, the avenue, the shops' roofs, the shop.
  [-42, 0, -1.6, E],
  [-41.6, 0, 16, N],
  [-41.6, 0, -15, S],
  [-30.8, ROAD_LOW, -16, S],
  [-42, 5.4, 9, E],
  [-42, 5.4, -16, E],
  [-22, 5.2, 18, N],
  [-14, 0, -3.1, W],
  // North: the market, its aisles' roofs, the houses at its ends.
  [-9.6, 0, -35.6, S],
  [9.4, 0, -30, S],
  [-20, 0, -33, N],
  [20, 0, -33, N],
  [-10, 4.8, -38, S],
  [10, 4.8, -27, S],
  [-30, 5.4, -29, E],
  [20, 5.8, -36.5, W],
  // East: the site's yard, its two floors, the sheds, the houses before it.
  [41, 0, -4.6, N],
  [40, 0, 18, N],
  [36, 0, 10.6, W],
  [33.6, SITE.first, -6, S],
  [33, SITE.second, -14, S],
  [15.2, 6, -14, S],
  [26.6, 5.2, 18.6, N],
  [22.4, 0, 21, W],
];

/** The west and the plaza. */
const red: TeamDef = {
  base: [-31.6, ROAD_LOW, 18.6],
  spawns: AVENUE,
  rack: [-32, ROAD_LOW, 23.7],
  // In the looted shop one runs through.
  blade: [-18.6, 0, -3.1],
  // At the west relay's court, and on the shops' roofs over it.
  rifle: [-38.8, 0, 1.2],
  rail: [-42, 5.4, 17.4],
  flak: [6.6, 0, 2.2],
  // At the end of the broken footbridge.
  rocket: [-35.2, 5, 16.1],
};
/** The garrison, the north and the east. */
const blue: TeamDef = {
  base: [0, 0, -8.8],
  spawns: CITY,
  rack: [0, 0, 36.4],
  // In the leader's lobby.
  blade: [0, 0, -12.9],
  rifle: [31, SITE.first, 4],
  rail: [31, SITE.second, -12],
  // Under the station's broken skylight, where its relay stands in an uprising.
  flak: [0, 0, -35.4],
  rocket: [29.6, 5.8, -22.6],
};

const lore =
  'The transmitters called, and nobody came to put the fires out. Shops, shutters and roofs belong to whoever is still standing, and the masts blink over it all.';

const city: WorldDef = {
  ...REVOLT,
  tag: 'A looted city by night',
  lore,
  teams: [red, blue],
  perches: PERCHES,
  masts: RELAYS.map(({ box, mast }) => ({
    foot: box[2],
    top: [(mast[0] + mast[1]) / 2, mast[3], (mast[4] + mast[5]) / 2] as Vec3,
  })),
  packs: [
    [-7, 0, 33],
    [10.6, 0, 2.5],
    [-42.8, 0, -3],
    [-12.6, 0, -36.5],
    [36.4, 0, -6],
    [-29, 5.4, -22],
    [-18.6, 5.2, 17],
    [22.6, 0, 11],
    [-10, 0, 27.8],
    [2.8, 0, -15.4],
    [15.2, 6, -9],
    [-9.6, 4.8, -33],
  ],
  ammo: [
    [7, 0, 33],
    [-10.6, 0, -4],
    [-37.3, 0, 5],
    [12.4, 0, -38.4],
    [25.6, SITE.first, -11],
    [24.6, 5.2, 17.6],
    [-21, 4.2, 7.4],
    [-32, 3.2, 8.85],
    [27, 0, 26.6],
    [9.6, 4.8, -35],
    [-15.6, 0, -33],
    [-26.3, 0, -16.6],
    [-41.4, 0, 23.2],
  ],
  cells: [
    [-20, 4.8, -13.4],
    [23, 5.8, -37.4],
    [8.6, 4, 16.6],
    [34, 7.2, -9],
    [-42, 5.4, -8],
  ],
  // At the back of a shop, of a market house and of a builders' shed.
  vests: [
    [-41.6, 0, 11.6],
    [-22, 0, -37.6],
    [41.6, 0, 16.4],
  ],
  // The power-ups, in sight and hard to reach: the double damage on the station's nave, over the lane behind the
  // tower; the super armour on the cinema's canopy, up the cars of the avenue.
  furies: [[0, 6.2, -27.2]],
  plates: [[-37.1, 4.1, -12.2]],
};
delete city.revolt;

/** The same definition in the two modes: one city to build, to draw and to keep. */
export const REVOLT_ARENA: WorldDef = city;
