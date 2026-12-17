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
 * Metres. The bunker runs along x on the centre line, its stair going down east, toward the volcano,
 * from a top that faces the beach (the user, 2026-12-14: both teams' paths come into the glade west
 * of it, from either side, so each turns straight onto the stair; from 2026-11-30 it ran along z into
 * red's half, and red had to go round the hatch). Its footprint, x X0 to X1, z MID - Z to MID + Z,
 * is the relief's hole (FOOT), on the lattice's lines. The ground round it is level at ROOF
 * (FLATS), the roof's top; the rooms are HIGH under a roof as thick as the bunker is deep, the
 * floors SLAB thick; the corridor's, the dormitory's and the armoury's floor is at FLOOR, the
 * computer room's at LOW, steps down at its door. Each z either side of the centre line:
 * - the hatch over the stair: x HATCH[0] to HATCH[1], W wide each side; the stair from HATCH[0]
 *   to STAIR, STEPS. The hatch is long enough that a runner walks down under the ceiling's edge
 *   upright (bunker.walk.test.ts);
 * - the corridor from STAIR to ROOM[0], W each side;
 * - the dormitory and the armoury either side: x SIDE[0] to SIDE[1], z SIDE[2] to SIDE[3],
 *   their doorways DOOR[0] to DOOR[1] in the corridor's wall;
 * - the computer room: x ROOM[0] to ROOM[1], ROOM[2] each side, its console POST against the far
 *   wall.
 * The floors (FLOOR 1.2, LOW 0.2) stay over the depth a runner swims from (physics/modes.ts
 * wade(): 1.1 m under the water's 0).
 */
export const BUNKER = {
  X0: 148,
  X1: 192,
  Z: 12,
  ROOF: 6,
  SLAB: 0.5,
  HIGH: 2.7,
  FLOOR: 1.2,
  LOW: 0.2,
  HATCH: [152, 159.5],
  W: 2,
  STAIR: 160,
  STEPS: 24,
  SIDE: [161, 172, 2.3, 8],
  DOOR: [165, 166.6],
  ROOM: [180.3, 191, 8],
  /** The steps down into the computer room: how many, and the length they run inside it. */
  DOWN: [5, 1.5],
};

const { X0, X1, Z, ROOF, SLAB, HIGH, FLOOR, LOW, HATCH, W, STAIR, STEPS, SIDE, DOOR, ROOM, DOWN } =
  BUNKER;
/** The ceiling's height: the roof's underside. */
export const CEIL = FLOOR + HIGH;
/** One step of the stair: its run along x and its rise. */
export const STEP = [(STAIR - HATCH[0]) / STEPS, (ROOF - FLOOR) / STEPS];

type Quad = [x0: number, z0: number, x1: number, z1: number];
/** The bunker's footprint: the relief's hole. */
export const FOOT: Quad = [X0, MID - Z, X1, MID + Z];
/** The hatch's opening. */
export const MOUTH: Quad = [HATCH[0], MID - W, HATCH[1], MID + W];

/**
 * The console in the computer room: a desk on the centre line, its button at the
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

/** The tape cabinets' height along the computer room's east wall (client/bunker/terminal.ts). */
export const CABINETS = 2.3;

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
  // Solid west of the stair, along it and the corridor to the dormitory, and past it.
  slab(X0, LOW - SLAB, 0, HATCH[0], TOP, Z),
  // The shaft's walls, under the sky: drawn by the scenery (client/bunker/shaft.ts), as the steps.
  ghost(slab(HATCH[0], FLOOR - SLAB, W, SIDE[0], TOP, Z)),
  slab(SIDE[0], FLOOR - SLAB, SIDE[3], SIDE[1], TOP, Z),
  slab(SIDE[1], FLOOR - SLAB, W, ROOM[0], TOP, Z),
  // The corridor's wall to the dormitory, round its doorway.
  slab(SIDE[0], FLOOR, W, DOOR[0], TOP, SIDE[2]),
  slab(DOOR[1], FLOOR, W, SIDE[1], TOP, SIDE[2]),
  // The dormitory's floor, its roof and the roof over its doorway.
  floor(SIDE[0], FLOOR - SLAB, W, SIDE[1], FLOOR, SIDE[3]),
  slab(SIDE[0], CEIL, SIDE[2], SIDE[1], TOP, SIDE[3]),
  slab(DOOR[0], CEIL, W, DOOR[1], TOP, SIDE[2]),
  // The shaft's wall goes up to TOP as a ghost; the roof east of the hatch covered it too.
  slab(HATCH[1], CEIL, W, SIDE[0], TOP, Z),
  // Solid beside the computer room and behind it.
  slab(ROOM[0], LOW - SLAB, ROOM[2], X1, TOP, Z),
];

export const bunker = (): [Brush[], StationDef] => {
  const [dx, rise] = STEP;
  const [n, run] = DOWN;
  const brushes = [
    ...north,
    ...north.map(flip),
    // The roof over the rooms only: over the corridor from the hatch, and the computer room. West
    // of the hatch and round the rooms the solid already goes up to TOP; a roof there too lay
    // 2.05 m inside it (map report overlaps, 2026-12-17: the user asked them closed).
    slab(HATCH[1], CEIL, -W, ROOM[0], TOP, W),
    slab(ROOM[0], CEIL, -ROOM[2], ROOM[1], TOP, ROOM[2]),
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
    // The tape cabinets along the east wall (client/bunker/terminal.ts, 0.7 m deep, CABINETS high),
    // from the console's back: the 0.8 m slot behind the desk was a crack a body fell in (map
    // report, 2026-12-17). Wall to wall, so no slot is left at their ends either.
    ghost(slab(POST[1][0], LOW, -ROOM[2], ROOM[1], LOW + CABINETS, ROOM[2])),
  ];
  return [
    brushes,
    {
      kind: 'bunker',
      hatch: MOUTH,
      post: POST,
      deck: LOW,
      hall: [
        [HATCH[0], LOW - 1, FOOT[1]],
        [FOOT[2], CEIL, FOOT[3]],
      ],
      // No satellite: the hull is the bunker's footprint round its axis, the "gun" the hatch.
      hull: [(X0 + X1) / 2, LOW, MID, ROOF],
      gun: [(HATCH[0] + HATCH[1]) / 2, ROOF, MID],
    },
  ];
};
