// The bunker in Landfall's forest (the user, 2026-11-29): a hatch open in the glade the forest's
// paths lead to (beach/forest.ts), twice a man's height wide, a concrete stair down to a corridor, a dormitory and an armoury off it, and at
// its end the computer room. Its console's button is Tranquility's station mission (station.ts):
// pressed, a countdown; unless the other team presses it in time, a blinding flash kills that team,
// who lie STATION.OUT ticks before they are back. On the centre line, which is its own plane of
// symmetry: each camp reaches it by its own path. No DOM, no Node API.
import type { StationDef } from '../station';
import type { Brush } from '../world';
import { box, flip, ghost } from './boxes';
import { MID, STONE, type Vec3 } from './constants';
import { TEX } from '../types';

const { CONCRETE, TILE } = TEX;

/**
 * Metres, in the plan's frame: the bunker is written along x on the centre line, its stair going
 * down east, and turned a quarter into place (turn()), so that the stair goes down along z, from
 * the centre line into red's half, between the hatch's two leaves, which stand west and east (the
 * user, 2026-11-30: "the whole bunker and its stair the way the door opens"). In the plan its
 * footprint is x X0 to X1, z MID - Z to MID + Z; turned, it is the relief's hole (FOOT), on the
 * lattice's lines. The ground round it is level at ROOF (FLATS), the roof's top; the rooms are HIGH
 * under a roof as thick as the bunker is deep, the floors SLAB thick; the corridor's, the
 * dormitory's and the armoury's floor is at FLOOR, the computer room's at LOW, steps down at its
 * door. Each z either side of the centre line:
 * - the hatch over the stair: x HATCH[0] to HATCH[1], W wide each side; the stair from HATCH[0]
 *   to STAIR, STEPS. The hatch is long enough that a runner walks down under the ceiling's edge
 *   upright (bunker.walk.test.ts);
 * - the corridor from STAIR to ROOM[0], W each side;
 * - the dormitory and the armoury either side: x SIDE[0] to SIDE[1], z SIDE[2] to SIDE[3],
 *   their doorways DOOR[0] to DOOR[1] in the corridor's wall;
 * - the computer room: x ROOM[0] to ROOM[1], ROOM[2] each side, its console POST against the far
 *   wall.
 * AXIS is the world's x of the plan's centre line. The floors (FLOOR 1.2, LOW 0.2) stay over the
 * depth a runner swims from (physics/modes.ts wade(): 1.1 m under the water's 0).
 */
export const BUNKER = {
  X0: 146,
  X1: 190,
  Z: 12,
  ROOF: 6,
  SLAB: 0.5,
  HIGH: 2.7,
  FLOOR: 1.2,
  LOW: 0.2,
  HATCH: [150, 157.5],
  W: 2,
  STAIR: 158,
  STEPS: 24,
  SIDE: [159, 170, 2.3, 8],
  DOOR: [163, 164.6],
  ROOM: [178.3, 189, 8],
  /** The steps down into the computer room: how many, and the length they run inside it. */
  DOWN: [5, 1.5],
  AXIS: 152,
};

const { X0, X1, Z, ROOF, SLAB, HIGH, FLOOR, LOW, HATCH, W, STAIR, STEPS, SIDE, DOOR, ROOM, DOWN } =
  BUNKER;
/** The ceiling's height: the roof's underside. */
export const CEIL = FLOOR + HIGH;
/** One step of the stair: its run along x and its rise. */
export const STEP = [(STAIR - HATCH[0]) / STEPS, (ROOF - FLOOR) / STEPS];

/**
 * A point of the plan in the world, x and z: a quarter turn (no mirror: what is written on the
 * walls still reads), the top of the stair on the centre line, the plan's east toward red's camp.
 */
export const turn = (x: number, z: number): [number, number] => [
  BUNKER.AXIS - (z - MID),
  MID + (x - HATCH[0]),
];
/** A direction of the plan in the world, x and z. */
export const veer = (x: number, z: number): [number, number] => [-z, x];
/** A point of the world in the plan: turn()'s inverse. */
export const plan = (x: number, z: number): [number, number] => [
  HATCH[0] + (z - MID),
  MID + (BUNKER.AXIS - x),
];
/** A box of the plan in the world, x0, z0, x1, z1. */
const quad = (x0: number, z0: number, x1: number, z1: number): [number, number, number, number] => [
  ...turn(x0, z1),
  ...turn(x1, z0),
];
const turned = (b: Brush): Brush => {
  const [x0, z0, x1, z1] = quad(b.min[0], b.min[2], b.max[0], b.max[2]);
  return { ...b, min: [x0, b.min[1], z0], max: [x1, b.max[1], z1] };
};
/** The bunker's footprint in the world, x0, z0, x1, z1: the relief's hole. */
export const FOOT = quad(X0, MID - Z, X1, MID + Z);
/** The hatch's opening in the world, x0, z0, x1, z1. */
export const MOUTH = quad(HATCH[0], MID - W, HATCH[1], MID + W);

/**
 * The console in the computer room, in the plan: a desk on the centre line, its button at the
 * front (knob()), the terminal at its back, and the far wall's cabinets behind it.
 */
export const POST: [Vec3, Vec3] = [
  [ROOM[1] - 2.2, LOW, MID - 1.2],
  [ROOM[1] - 0.8, LOW + 0.78, MID + 1.2],
];

/**
 * The concrete's grey: the texture's white, burnt out under Landfall's sun where it falls down the
 * hatch, the bloom turning it red.
 */
export const GREY: Vec3 = [0.5, 0.5, 0.48];
/** A concrete box, its z given from the centre line. */
const slab = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Brush =>
  box(x0, y0, MID + z0, x1, y1, MID + z1, CONCRETE, GREY);
/** A floor's box: its top tiled, as the seventies laid them. */
const floor = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Brush => ({
  ...slab(x0, y0, z0, x1, y1, z1),
  top: TILE,
});

/** The roof's top as collided with: a hair under the clearing's sand drawn over it (client/shore/). */
const TOP = ROOF - 0.05;

/**
 * The bunker's brushes, drawn concrete; the sand of the clearing is drawn over its roof but at the
 * hatch (client/shore/). Everything between the rooms is solid, so nothing is open under the
 * roof but the rooms, and goes up through the roof to its top: a solid's top flush with the
 * ceiling's underside, the two facing apart, fought it when drawn. The north half is written and
 * mirrored, the centre's pieces once.
 */
const north: Brush[] = [
  // (The plan's words: west is the top of the stair, east the computer room.) Solid west of the stair, along it and the corridor to the dormitory, and past it.
  slab(X0, LOW - SLAB, 0, HATCH[0], TOP, Z),
  // The shaft's walls, under the sky: drawn by the scenery (client/bunker/shaft.ts), as the steps.
  ghost(slab(HATCH[0], FLOOR - SLAB, W, SIDE[0], TOP, Z)),
  slab(SIDE[0], FLOOR - SLAB, SIDE[3], SIDE[1], TOP, Z),
  slab(SIDE[1], FLOOR - SLAB, W, ROOM[0], TOP, Z),
  // The corridor's wall to the dormitory, round its doorway.
  slab(SIDE[0], FLOOR, W, DOOR[0], TOP, SIDE[2]),
  slab(DOOR[1], FLOOR, W, SIDE[1], TOP, SIDE[2]),
  // The dormitory's floor.
  floor(SIDE[0], FLOOR - SLAB, W, SIDE[1], FLOOR, SIDE[3]),
  // Solid beside the computer room and behind it.
  slab(ROOM[0], LOW - SLAB, ROOM[2], X1, TOP, Z),
];

export const bunker = (): [Brush[], StationDef] => {
  const [dx, rise] = STEP;
  const [n, run] = DOWN;
  const brushes = [
    ...north,
    ...north.map(flip),
    // The roof over the rest, west and east of the hatch.
    slab(X0, CEIL, -Z, HATCH[0], TOP, Z),
    slab(HATCH[1], CEIL, -Z, X1, TOP, Z),
    // The floors: under the stair and the corridor, and the computer room's.
    floor(HATCH[0], FLOOR - SLAB, -W, ROOM[0], FLOOR, W),
    floor(ROOM[0], LOW - SLAB, -ROOM[2], ROOM[1], LOW, ROOM[2]),
    // Solid east of the computer room.
    slab(ROOM[1], LOW - SLAB, -ROOM[2], X1, TOP, ROOM[2]),
    // The stair: each step from the floor to its tread, the first a rise under the roof's top, a
    // hair narrower than the shaft. Drawn by the scenery (client/bunker/shaft.ts): Landfall's
    // shader turned the textured brushes red where the sun falls down the hatch on them.
    ...Array.from({ length: STEPS - 1 }, (_, k) =>
      ghost(
        slab(
          HATCH[0] + dx * k,
          FLOOR,
          -W + 0.002,
          HATCH[0] + dx * (k + 1),
          TOP - rise * (k + 1),
          W - 0.002,
        ),
      ),
    ),
    // The steps down into the computer room, along its west side; the last is its floor. Ghosts
    // too, drawn by the scenery (client/bunker/shaft.ts): textured, they turned as red in here.
    ...Array.from({ length: n - 1 }, (_, k) =>
      ghost(
        slab(
          ROOM[0] + (run / n) * k,
          LOW,
          -W,
          ROOM[0] + (run / n) * (k + 1),
          FLOOR - ((FLOOR - LOW) / n) * (k + 1),
          W,
        ),
      ),
    ),
    // The console: a ghost with no tint, drawn as the computer's desk (client/bunker/).
    ghost({ min: POST[0], max: POST[1], top: STONE, side: STONE, fixture: true }),
  ];
  const hatch = MOUTH;
  const post = turned({ min: POST[0], max: POST[1], top: STONE, side: STONE });
  return [
    brushes.map(turned),
    {
      kind: 'bunker',
      hatch,
      post: [post.min, post.max],
      // Its user stands on the stair's side of the desk: toward -z.
      front: veer(-1, 0),
      deck: LOW,
      hall: [
        [FOOT[0], LOW - 1, hatch[1]],
        [FOOT[2], CEIL, FOOT[3]],
      ],
      // No satellite: the hull is the bunker's footprint round its axis, the "gun" the hatch.
      hull: [(FOOT[0] + FOOT[2]) / 2, LOW, (FOOT[1] + FOOT[3]) / 2, ROOF],
      gun: [(hatch[0] + hatch[2]) / 2, ROOF, (hatch[1] + hatch[3]) / 2],
    },
  ];
};
