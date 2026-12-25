// The palace's brushes (data.ts has the numbers): the floor and its bounding walls, red's terrace,
// the galleries, the columns and the low cover, the guards' rostrums, the great stair and the throne's
// tower. What is east of the middle is written once and mirrored west (x to -x).
import { TEX } from '../types';
import type { Brush } from '../world';
import {
  BOUND_TOP,
  COLUMNS,
  COVER,
  GALLERY,
  HALL,
  OBELISK,
  PARAPET,
  ROSTRUM,
  SCREEN,
  STAIR,
  TERRACE,
  TOWER,
} from './data';
import type { Vec3 } from './data';

/**
 * The ambient tints of the palace's surfaces (Brush.tint): his cold steel and pale stone, the
 * great stair's old stone, a darker steel for the tower, and red paint, the Dictator's colour.
 */
export const TINT = {
  steel: [0.78, 0.8, 0.86] as Vec3,
  dark: [0.5, 0.52, 0.6] as Vec3,
  floor: [1, 0.96, 0.9] as Vec3,
  // The great stair's stone (the user, 2026-12-25): older than the palace round it, warm and dark,
  // in three tones from block to block (client/palace/stair.ts).
  old: [2.1, 1.8, 1.5] as Vec3,
  worn: [2.4, 2.08, 1.74] as Vec3,
  damp: [1.75, 1.48, 1.26] as Vec3,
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
const { steel, dark, floor } = TINT;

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

/** A block of the stair's old stone: a ghost, its courses are drawn by client/palace/stair.ts. */
const old = (min: Vec3, max: Vec3): Brush => ({
  ...box(min, max, TEX.STONE, TEX.STONE, TINT.old),
  ghost: true,
});

const { half: sx, front, back, top, n, rise, tread, flight, cheek, plinth } = STAIR;

/** One tier of the east obelisk: a box `r` half wide from y0 to y1, no floor and no hold. */
const tier = (r: number, y0: number, y1: number): Brush => ({
  ...old([OBELISK.x - r, y0, OBELISK.z - r], [OBELISK.x + r, y1, OBELISK.z + r]),
  sheer: true,
  slick: true,
});

/** The great stair: its steps, its landing, and on each side its shoulder, its plinth, its obelisk. */
const stair: Brush[] = [
  ...Array.from({ length: n }, (_, k) =>
    old([-flight, 0, front - (k + 1) * tread], [flight, (k + 1) * rise, front - k * tread]),
  ),
  old([-sx, 0, back], [sx, top, front - n * tread]),
  ...[
    old([flight, 0, front - n * tread], [sx, top, cheek]),
    old([flight, 0, cheek], [sx, plinth, front]),
    tier(OBELISK.foot, plinth, plinth + OBELISK.low),
    tier((OBELISK.r0 + OBELISK.r1) / 2, plinth + OBELISK.low, OBELISK.neck),
  ].flatMap(pair),
];

/** The throne's tower, from the stair's back to the north wall: slick, out of reach. */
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
  ...stair,
  tower,
  screen,
];
