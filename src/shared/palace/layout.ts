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
  SCREEN,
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
  // Dark and heavy (the user, 2026-12-19: not light grey).
  concrete: [0.42, 0.41, 0.42] as Vec3,
  // The bunker's glacis, darker still: armour, not a ramp (client/palace/bunker.ts).
  armour: [0.24, 0.23, 0.24] as Vec3,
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

/**
 * Three ghost boxes inscribed in the round plinth of radius r round (x, z): a middle one and one
 * either side of it on z, their corners on the circle.
 */
const round = (x: number, z: number, r: number, h: number): Brush[] => {
  const [a, b] = [r * Math.cos(Math.PI / 6), r * Math.sin(Math.PI / 6)];
  return [
    box([x - a, 0, z - b], [x + a, h, z + b], TEX.STONE, TEX.STONE, floor),
    box([x - b, 0, z - a], [x + b, h, z - b], TEX.STONE, TEX.STONE, floor),
    box([x - b, 0, z + b], [x + b, h, z + a], TEX.STONE, TEX.STONE, floor),
  ].map(g => ({ ...g, ghost: true }));
};

/** The east columns: the round plinth's boxes and the shaft's box. */
const columns: Brush[] = COLUMNS.at.flatMap(([x, z]) => [
  ...round(x, z, COLUMNS.plinth, COLUMNS.base),
  {
    ...box(
      [x - COLUMNS.shaft, COLUMNS.base, z - COLUMNS.shaft],
      [x + COLUMNS.shaft, COLUMNS.top, z + COLUMNS.shaft],
      TEX.METAL,
      TEX.METAL,
      dark,
    ),
    slick: true,
    // Drawn as a fluted column round its box (client/palace/hall.ts).
    ghost: true,
  },
]);

/**
 * A low block of cover over [x0, x1, z0, z1], drawn with round ends (client/palace/dress.ts):
 * ghosts, a middle box between the ends' centres across the whole width, and a box into each round
 * end 0.7 of its radius wide and deep, its corners on the circle.
 */
const low = ([x0, x1, z0, z1]: [number, number, number, number]): Brush[] => {
  const along = x1 - x0 >= z1 - z0;
  const r = (along ? z1 - z0 : x1 - x0) / 2;
  const [c, h] = [along ? (z0 + z1) / 2 : (x0 + x1) / 2, COVER.h];
  const [l0, l1] = along ? [x0, x1] : [z0, z1];
  const span = (a: number, b: number, w: number): Brush =>
    along
      ? box([a, 0, c - w], [b, h, c + w], TEX.STONE, TEX.STONE, floor)
      : box([c - w, 0, a], [c + w, h, b], TEX.STONE, TEX.STONE, floor);
  return [
    span(l0 + r, l1 - r, r),
    span(l0 + 0.3 * r, l0 + r, 0.7 * r),
    span(l1 - r, l1 - 0.3 * r, 0.7 * r),
  ].map(g => ({ ...g, ghost: true }));
};

/** The east guards' rostrum. */
const rostrum = box(
  [ROSTRUM.x, 0, ROSTRUM.z],
  [ROSTRUM.x + ROSTRUM.w, ROSTRUM.top, ROSTRUM.z + ROSTRUM.d],
  TEX.METAL,
  TEX.METAL,
  steel,
);

const {
  half: bx,
  front,
  back,
  wall,
  roof,
  brim,
  lip,
  setback,
  thick,
  slit,
  pier,
  door,
  doorH,
  hatch,
  glacis,
} = BUNKER;

/** The hatch's middle on z: over the Dictator's place in his bunker. */
const hz = SPOTS.bunker[2];

/** A block of the bunker's concrete. */
const block = (min: Vec3, max: Vec3): Brush => box(min, max, TEX.CONCRETE, TEX.CONCRETE, concrete);

/**
 * The glacis's steps under its drawn slope (client/palace/bunker.ts), each as far out as the slope
 * at its top: ghosts, the slope stands for them. Its front across the bunker, its east side from
 * glacis.from to the front (mirrored).
 */
const glacisSteps: Brush[] = glacis.steps.flatMap((y, i) => {
  const y0 = i ? glacis.steps[i - 1] : 0;
  const out = glacis.foot * (1 - y / slit[0]);
  return [
    block([-bx, y0, front], [bx, y, front + out]),
    ...pair(block([bx, y0, glacis.from], [bx + out, y, front])),
  ].map(b => ({ ...b, ghost: true }));
});

/**
 * The bunker: its front round the slit, its east wall round the door (mirrored), the slab round
 * the hatch, proud of the walls by its brim, and the glacis's steps.
 */
const bunker: Brush[] = [
  block([-bx, 0, front - thick], [bx, slit[0], front]),
  block([-bx, slit[1], front - thick], [bx, wall, front]),
  ...pair(block([pier, slit[0], front - thick], [bx, slit[1], front])),
  ...pair(block([bx - thick, 0, back], [bx, wall, door[0]])),
  ...pair(block([bx - thick, 0, door[1]], [bx, wall, front - thick])),
  ...pair(block([bx - thick, doorH, door[0]], [bx, wall, door[1]])),
  // The slab: either side of the hatch and before it (the hatch's back edge meets the setback),
  // short of the tower by the setback, whose lower step breaks the bunker from the tower.
  ...pair(block([hatch[0], wall, back + setback], [bx + brim, roof, front + lip])),
  block([-hatch[0], wall, hz + hatch[1]], [hatch[0], roof, front + lip]),
  block([-bx - brim, wall, back], [bx + brim, wall + 0.4, back + setback]),
  ...glacisSteps,
];

/** The throne's tower, from the bunker's back to the north wall: slick, out of reach. */
const tower: Brush = {
  ...box([-TOWER.half, 0, north], [TOWER.half, TOWER.top, back], TEX.METAL, TEX.METAL, dark),
  slick: true,
};

/** The throne's backdrop on the tower's top: slick, out of reach. */
const screen: Brush = {
  ...box(
    [-SCREEN.half, TOWER.top, SCREEN.z0],
    [SCREEN.half, SCREEN.top, SCREEN.z1],
    TEX.METAL,
    TEX.METAL,
    dark,
  ),
  slick: true,
};

/** Every brush of the palace, in a fixed order (the scenery reads them by these lists). */
export const BRUSHES: Brush[] = [
  ground,
  ...bounds,
  ...terrace,
  ...gallery.flatMap(pair),
  ...columns.flatMap(pair),
  ...COVER.middle.flatMap(low),
  ...COVER.east.flatMap(low).flatMap(pair),
  ...pair(rostrum),
  ...bunker,
  tower,
  screen,
];
