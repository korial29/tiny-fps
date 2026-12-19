// The palace's brushes (data.ts has the numbers): the floor and its bounding walls, red's terrace,
// the galleries, the columns and the low cover, the guards' rostrums, the bunker and the throne's
// tower. What is east of the middle is written once and mirrored west (x to -x).
import { TEX } from '../types';
import type { Brush } from '../world';
import {
  BOUND_TOP,
  BUNKER,
  COLUMNS,
  COVER,
  GALLERY,
  HALL,
  PARAPET,
  ROSTRUM,
  TERRACE,
  SPOTS,
  TOWER,
} from './data';
import type { Vec3 } from './data';

/**
 * The ambient tints of the palace's surfaces (Brush.tint): his cold steel and pale stone, the
 * bunker's grey concrete, a darker steel for the tower, and red paint, the Dictator's colour.
 */
export const TINT = {
  steel: [0.78, 0.8, 0.86] as Vec3,
  dark: [0.5, 0.52, 0.6] as Vec3,
  floor: [1, 0.96, 0.9] as Vec3,
  concrete: [0.78, 0.77, 0.76] as Vec3,
  red: [0.72, 0.07, 0.05] as Vec3,
};

/** A box from its corners, its top and side textures, its tint. */
const box = (min: Vec3, max: Vec3, top: number, side: number, tint?: Vec3): Brush => ({
  min,
  max,
  top,
  side,
  ...(tint ? { tint } : {}),
});

/** The brush across x = 0. */
const mirror = (b: Brush): Brush => ({
  ...b,
  min: [-b.max[0], b.min[1], b.min[2]],
  max: [-b.min[0], b.max[1], b.max[2]],
});

/** A brush and its mirror west. */
const pair = (b: Brush): Brush[] => [b, mirror(b)];

const { half, north, south } = HALL;
const { steel, dark, floor, concrete } = TINT;

/** The floor, one slab under the whole hall. */
const ground = box([-half, -1, north], [half, 0, south], TEX.TILE, TEX.STONE, floor);

/** The walls round the hall, sheer: nobody gets over, nor holds on (Brush.sheer, slick). */
const bounds: Brush[] = [
  ...pair(box([half, -1, north - 1], [half + 1, BOUND_TOP, south + 1], TEX.METAL, TEX.METAL, dark)),
  box([-half, -1, north - 1], [half, BOUND_TOP, north], TEX.METAL, TEX.METAL, dark),
  box([-half, -1, south], [half, BOUND_TOP, south + 1], TEX.METAL, TEX.METAL, dark),
].map(b => ({ ...b, sheer: true, slick: true }));

/** Red's terrace by the south wall and its two steps down to the floor. */
const terrace: Brush[] = [
  box(
    [-TERRACE.half, 0, TERRACE.z],
    [TERRACE.half, TERRACE.top, south],
    TEX.TILE,
    TEX.STONE,
    floor,
  ),
  ...[1, 2].map(k =>
    box(
      [-TERRACE.half, 0, TERRACE.z - k],
      [TERRACE.half, TERRACE.top - k * TERRACE.step, TERRACE.z - k + 1],
      TEX.TILE,
      TEX.STONE,
      floor,
    ),
  ),
];

/** The east gallery: its walk, its stairs down at the south end, and its parapet's blocks. */
const gallery: Brush[] = [
  box(
    [GALLERY.x, 0, GALLERY.north],
    [half, GALLERY.top, GALLERY.south],
    TEX.TILE,
    TEX.METAL,
    steel,
  ),
  ...[1, 2, 3, 4].map(k =>
    box(
      [GALLERY.x, 0, GALLERY.south + k - 1],
      [half, GALLERY.top - k * GALLERY.step, GALLERY.south + k],
      TEX.TILE,
      TEX.METAL,
      steel,
    ),
  ),
  ...PARAPET.runs.map(([z0, z1]) =>
    box(
      [GALLERY.x, GALLERY.top, z0],
      [GALLERY.x + PARAPET.depth, GALLERY.top + PARAPET.h, z1],
      TEX.METAL,
      TEX.METAL,
      steel,
    ),
  ),
];

/** The east columns: a plinth and the shaft's box. */
const columns: Brush[] = COLUMNS.at.flatMap(([x, z]) => [
  box(
    [x - COLUMNS.plinth, 0, z - COLUMNS.plinth],
    [x + COLUMNS.plinth, COLUMNS.base, z + COLUMNS.plinth],
    TEX.STONE,
    TEX.STONE,
    floor,
  ),
  {
    ...box(
      [x - COLUMNS.shaft, COLUMNS.base, z - COLUMNS.shaft],
      [x + COLUMNS.shaft, COLUMNS.top, z + COLUMNS.shaft],
      TEX.METAL,
      TEX.METAL,
      dark,
    ),
    slick: true,
    // Drawn as a round column round its box (client/palace/hall.ts).
    ghost: true,
  },
]);

/** A low block of cover, [x0, x1, z0, z1]. */
const low = ([x0, x1, z0, z1]: [number, number, number, number]): Brush =>
  box([x0, 0, z0], [x1, COVER.h, z1], TEX.STONE, TEX.STONE, floor);

/** The east guards' rostrum. */
const rostrum = box(
  [ROSTRUM.x, 0, ROSTRUM.z],
  [ROSTRUM.x + ROSTRUM.w, ROSTRUM.top, ROSTRUM.z + ROSTRUM.d],
  TEX.METAL,
  TEX.METAL,
  steel,
);

const { half: bx, front, back, wall, roof, thick, slit, pier, door, doorH, hatch } = BUNKER;

/** The hatch's middle on z: over the Dictator's place in his bunker. */
const hz = SPOTS.bunker[2];

/** The bunker: its front round the slit, its east wall round the door (mirrored), its roof round the hatch. */
const bunker: Brush[] = [
  box([-bx, 0, front - thick], [bx, slit[0], front], TEX.CONCRETE, TEX.CONCRETE, concrete),
  box([-bx, slit[1], front - thick], [bx, wall, front], TEX.CONCRETE, TEX.CONCRETE, concrete),
  ...pair(
    box([pier, slit[0], front - thick], [bx, slit[1], front], TEX.CONCRETE, TEX.CONCRETE, concrete),
  ),
  ...pair(box([bx - thick, 0, back], [bx, wall, door[0]], TEX.CONCRETE, TEX.CONCRETE, concrete)),
  ...pair(
    box([bx - thick, 0, door[1]], [bx, wall, front - thick], TEX.CONCRETE, TEX.CONCRETE, concrete),
  ),
  ...pair(
    box([bx - thick, doorH, door[0]], [bx, wall, door[1]], TEX.CONCRETE, TEX.CONCRETE, concrete),
  ),
  // The roof: either side of the hatch, then before and behind it.
  ...pair(box([hatch[0], wall, back], [bx, roof, front], TEX.CONCRETE, TEX.CONCRETE, concrete)),
  box(
    [-hatch[0], wall, back],
    [hatch[0], roof, hz - hatch[1]],
    TEX.CONCRETE,
    TEX.CONCRETE,
    concrete,
  ),
  box(
    [-hatch[0], wall, hz + hatch[1]],
    [hatch[0], roof, front],
    TEX.CONCRETE,
    TEX.CONCRETE,
    concrete,
  ),
];

/** The throne's tower, from the bunker's back to the north wall: slick, out of reach. */
const tower: Brush = {
  ...box([-TOWER.half, 0, north], [TOWER.half, TOWER.top, back], TEX.METAL, TEX.METAL, dark),
  slick: true,
};

/** Every brush of the palace, in a fixed order (the scenery reads them by these lists). */
export const BRUSHES: Brush[] = [
  ground,
  ...bounds,
  ...terrace,
  ...gallery.flatMap(pair),
  ...columns.flatMap(pair),
  ...COVER.middle.map(low),
  ...COVER.east.map(low).flatMap(pair),
  ...pair(rostrum),
  ...bunker,
  tower,
];
