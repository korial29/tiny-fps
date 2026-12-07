// The numbers of the moon's base (moonbase.ts builds its brushes from them): red's dome with the
// hall in it, the modules, the tubes, their doors and the lab kit. No DOM, no Node API.
import { bx } from './boxes';
import type { Vec3 } from './boxes';

/** The drawn dome (client/moonbase.ts): a drum of radius R up to y 5, then a shell to the apex at y 17. */
export const R = 22.4;
/** Height bands of the ghost collision of the dome: the first is its wall, up past a double jump from a module top; the others its roof. */
export const BANDS = [0, 10.5, 13.5, 15.5, 17];
/**
 * The half sides (x, z) of the boxes that cover a circle, as shares of its radius: four, stepped,
 * the first two crossed with the last two (a union of axis-aligned boxes: its corners stick out of
 * the circle by up to 17 %, the ghosts are not drawn).
 */
export const AROUND = [
  [1, 0.39],
  [0.93, 0.71],
  [0.71, 0.93],
  [0.39, 1],
];

/** How thick the walls of the modules and the tubes are. */
export const WALL = 0.4;
/**
 * Headroom of a tube and of a doorway. A tube wall this high gets no red from vision.ts (over a
 * grab of 2.45 m, under a wall to run on of 2.5 m) and its top is a metre under the tube's (the
 * rail cell up there, test/pickups.ts).
 */
export const HEAD = 2.48;
/**
 * How high a module is inside, under a roof slab a metre thick: the wall over a tube's roof then
 * ends half a metre above it, no ledge for vision.ts to band.
 */
export const ROOM = 4;
/** The highest step of the base's stairs (moonbase.ts stairs()), metres. */
export const RISE = 0.46;

/** Red's dome (its centre: x, z), modules and tubes (each from its module to where they meet at the dome's wall, the second across the end of the first): what the scenery draws on. */
export const DOME = [80, 236];
export const MODULES = [bx(111, 0, 222, 125, 5, 230), bx(96, 0, 196, 110, 5, 204)];
export const TUBES = [bx(102, 0, 223.2, 111, 3.5, 227.2), bx(98, 0, 204, 102, 3.5, 227.2)];

/**
 * The hall in the dome: the boxes of these half sides (x, z) and the same turned a quarter, about
 * the dome's centre. It fits under the first band of the roof, its walls stand inside the drawn
 * shell up to 8 m and the eyes stay inside it at the top of a double jump from the mezzanine.
 */
export const HALL = [
  [19.8, 6.7],
  [16, 13.5],
];
/** The mouths in the hall's wall (x and z of the middle from the centre, half width, height, depth): the door toward the flag, the tubes. */
export const MOUTHS = [
  [0, -HALL[0][0], 2, 3, 2.8],
  [HALL[1][0], -10.8, 2, 3.5, 2],
];

/**
 * The automatic doors of red's half (doors.ts), each the box its panels fill when shut: in the
 * middle of the dome's door, then in the wall of each module's airlock.
 */
export const DOORS = [
  bx(
    DOME[0] - MOUTHS[0][2],
    0,
    DOME[1] - HALL[0][0] - 1.55,
    DOME[0] + MOUTHS[0][2],
    MOUTHS[0][3],
    DOME[1] - HALL[0][0] - 1.25,
  ),
  bx(116.8, 0, MODULES[0].max[2] - 0.3, 119.2, HEAD, MODULES[0].max[2] - 0.1),
  bx(101.8, 0, MODULES[1].min[2] + 0.1, 104.2, HEAD, MODULES[1].min[2] + 0.3),
];

/**
 * How far the outer corners of the dome wall's slices stick out of the drawn drum. A runner along
 * the wall meets each slice's corner this far out of the one it is on: well under PLAYER_R, it
 * slides round it.
 */
export const SNUG = 0.3;

/** The kinds of lab kit client/moonbase.ts draws. */
export const KIND = {
  BENCH: 0,
  CONSOLE: 1,
  RACKS: 2,
  SCOPE: 3,
  ANALYSER: 4,
  PLANTS: 5,
  LOCKERS: 6,
  SUIT: 7,
};
const { BENCH, CONSOLE, RACKS, SCOPE, ANALYSER, PLANTS, LOCKERS, SUIT } = KIND;
/**
 * The lab kit in red's half: kind, x0, z0, x1, z1, y0, y1, and the way its front looks (0 +x, 1
 * +z, 2 -x, 3 -z). Its box is a ghost, drawn by client/moonbase.ts as the hall's fittings are.
 * Each stands flush on a wall or more than a body away from it (no crack to stick in), what stands
 * under the mezzanine leaves a body room on top or reaches up to it, and none stands by the middle
 * of a module's wall: vision.ts would band its top as a ledge.
 */
export const KIT = [
  // The hall: a lab bench under the west deck and a round control station by it, server racks up
  // to the east deck, a telescope and a sample analyser on the north deck.
  [BENCH, 60.2, 230.5, 61.2, 241.5, 0, 0.95, 0],
  [CONSOLE, 64.25, 234.5, 67.25, 237.5, 0, 1, 0],
  [RACKS, 98.8, 229.3, 99.8, 234.3, 0, 3.1, 2],
  [RACKS, 98.8, 237.7, 99.8, 242.7, 0, 3.1, 2],
  [SCOPE, 68.9, 250.8, 70.1, 252, 3.5, 4.5, 3],
  [ANALYSER, 89.4, 250.8, 91.4, 252, 3.5, 4.8, 3],
  // The first module: two greenhouse racks, off the doors.
  [PLANTS, 115, 222.4, 121, 223.2, 0, 2, 1],
  [PLANTS, 123.8, 226.4, 124.6, 229.6, 0, 2, 2],
  // The second: lockers, and a spacesuit on its stand by the airlock.
  [LOCKERS, 96.4, 200.4, 97, 203.6, 0, 2.1, 0],
  [SUIT, 108.6, 197.4, 109.6, 198.4, 0, 2, 2],
];

/** The orange paint of the modules' crates and of the west long jump's spur (moon.ts). */
export const ORANGE: Vec3 = [1, 0.42, 0.08];
