// The palace's WorldDef (data.ts, layout.ts): its brushes, red's spawns on the terrace at the south
// door, the guards' (blue's) in the north corners either side of the tower, the racks, the pick-ups
// and the volcano's dusk.
import type { Spawn, TeamDef, WorldDef } from '../world';
import { GALLERY, KILL, ROSTRUM, TERRACE } from './data';
import type { Vec3 } from './data';
import { JUMPS } from './jumps';
import { BRUSHES, TINT } from './layout';

/** Facing north, toward the throne (yaw 0 faces -z), and south, toward red. */
const NORTH = 0;
const SOUTH = Math.PI;

const T = TERRACE.top;

/** Red: the player and his three bots, two rows on the terrace, the racks at its ends. */
const red: TeamDef = {
  base: [0, T, 32],
  spawns: [-6, -2, 2, 6]
    .map((x): Spawn => [x, T, 29.5, NORTH])
    .concat([
      [-4, T, 32, NORTH],
      [4, T, 32, NORTH],
    ]),
  rack: [-9.5, T, 28.5],
  blade: [-9.5, T, 31],
  rail: [-9.5, T, 33.5],
  rifle: [9.5, T, 28.5],
  flak: [9.5, T, 31],
  rocket: [9.5, T, 33.5],
};

/**
 * Blue: the Dictator and his guards, coming in by the north corners (the barracks' doors drawn in
 * the north wall, client/palace/), between the tower and the galleries.
 */
const blue: TeamDef = {
  base: [14, 0, -36],
  spawns: [
    [12, 0, -33, SOUTH],
    [-12, 0, -33, SOUTH],
    [16, 0, -33, SOUTH],
    [-16, 0, -33, SOUTH],
    [14, 0, -38, SOUTH],
    [-14, 0, -38, SOUTH],
    [10, 0, -38, SOUTH],
    [-10, 0, -38, SOUTH],
  ],
  rack: [-10, 0, -42],
  blade: [-14, 0, -42],
  rail: [-18, 0, -42],
  rifle: [10, 0, -42],
  flak: [14, 0, -42],
  rocket: [18, 0, -42],
};

/** A point and its mirror west. */
const both = (...ps: Vec3[]): Vec3[] =>
  ps.flatMap(([x, y, z]): Vec3[] => [
    [x, y, z],
    [-x, y, z],
  ]);

export const PALACE: WorldDef = {
  armor: true,
  name: 'The Palace',
  tag: "The Dictator's throne arena",
  lore: 'On the rim of his volcano the Dictator built his palace, and at its heart an arena where his crowd watches the ones who defy him die. He watches too, from his throne at the head of its great stair.',
  brushes: BRUSHES,
  // The red cloth of his banners and carpet, and the stair's stones, drawn on textures (client/palace/).
  tints: [TINT.red, TINT.worn, TINT.damp],
  teams: [red, blue],
  floor: KILL,
  // Health on the galleries' middles and by the columns; ammo on the rostrums and the terrace's
  // ends; armour at the galleries' north ends; the double damage in the middle of the floor.
  packs: both([GALLERY.x + 3, GALLERY.top, 0], [12, 0, 0]),
  ammo: both([ROSTRUM.x + ROSTRUM.w / 2, ROSTRUM.top, ROSTRUM.z + ROSTRUM.d / 2], [17, 0, 24]),
  vests: both([GALLERY.x + 3, GALLERY.top, GALLERY.north + 2]),
  furies: [[0, 0, 6]],
  // Its parkour lines, for the bots' mesh (jumps.ts).
  jumps: JUMPS,
  // A low sun through the volcano's smoke, from the west; an ash-dark zenith over a horizon lit by
  // the lava below, and a smoke-red haze.
  sun: { dir: [-0.61, 0.69, 0.39], color: [1.35, 0.98, 0.7] },
  sky: [
    [0.26, 0.16, 0.2],
    [0.78, 0.36, 0.18],
  ],
  fog: [0.36, 0.14, 0.09, 0.0018],
  scenery: 'palace',
};
