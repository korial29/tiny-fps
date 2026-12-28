// The jails' brushes (data.ts has the numbers): the rock and the palace with the rooms cut in them, the yard's
// walls and what stands in it, the armoury, the ramparts, the court and the terrace, the shuttle. A blockout: every
// box is drawn as it is, plain, in the night fort's tints (fort/tints.ts), whose pieces it borrows.
import { TINT } from '../fort/tints';
import { towerBoxes } from '../fort/towers';
import { TEX } from '../types';
import type { Brush } from '../world';
import { carve } from './carve';
import {
  AIR,
  ARMOURY,
  CAGE,
  COVER,
  FLOOR,
  FOOT,
  HEAD,
  LODGE,
  PALACE,
  PARAPET,
  PIERS,
  RAMPARTS,
  ROCK,
  ROOFS,
  SHUTTLE,
  SIDE,
  STAIR,
  STORES,
  TOWERS,
  TURRET,
  UP,
  YARD,
} from './data';
import type { Box, Vec3 } from './data';

/** The Dictator's red, the one tint of its own. */
export const RED: Vec3 = [0.62, 0.12, 0.1];

/** A surface: its top's and its sides' textures, its tint. */
type Skin = readonly [top: number, side: number, tint: Vec3];
const SKIN = {
  rock: [TEX.STONE, TEX.BRICK, TINT.bunker],
  palace: [TEX.CONCRETE, TEX.CONCRETE, TINT.wall],
  wall: [TEX.CONCRETE, TEX.CONCRETE, TINT.wall],
  store: [TEX.CONCRETE, TEX.BRICK, TINT.brick],
  rampart: [TEX.STONE, TEX.CONCRETE, TINT.yard],
  court: [TEX.STONE, TEX.ROCK, TINT.earth],
  steel: [TEX.METAL, TEX.METAL, TINT.iron],
  cover: [TEX.WOOD, TEX.WOOD, TINT.wood],
  stone: [TEX.CONCRETE, TEX.CONCRETE, TINT.render],
  step: [TEX.CONCRETE, TEX.CONCRETE, TINT.render],
  red: [TEX.PAINT, TEX.PAINT, RED],
  hull: [TEX.PAINT, TEX.PAINT, TINT.render],
} satisfies Record<string, Skin>;

const box = ([x0, x1, y0, y1, z0, z1]: Box, [top, side, tint]: Skin): Brush => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  top,
  side,
  tint,
});
/** What no body gets over and nothing holds on. */
const bound = (b: Brush): Brush => ({ ...b, sheer: true, slick: true });

const airs: Box[] = Object.values(AIR);

/** The rock under the yard and the palace, then the palace's mass over the jails: his towers stand on it. */
const mass: Brush[] = [
  ...carve([-SIDE, SIDE, FOOT, 0, ROCK.z0, ROCK.z1], airs).map(b => box(b, SKIN.rock)),
  ...carve([-SIDE, SIDE, 0, PALACE.top, PALACE.z0, ROCK.z1], airs).map(b =>
    bound(box(b, SKIN.palace)),
  ),
  ...(
    [
      [-14, 14, PALACE.top, 24, 20, 44],
      [-30, -22, PALACE.top, 28, 16, 24],
      [22, 30, PALACE.top, 28, 16, 24],
    ] as Box[]
  ).map(b => bound(box(b, SKIN.palace))),
];

const stair: Brush[] = Array.from({ length: STAIR.n }, (_, k) =>
  box(
    [
      STAIR.x0,
      STAIR.x1,
      FLOOR.block,
      // The last one is the yard's own floor, to the bit.
      k === STAIR.n - 1 ? 0 : FLOOR.block + STAIR.rise * (k + 1),
      STAIR.z - STAIR.tread * (k + 1),
      STAIR.z - STAIR.tread * k,
    ],
    SKIN.step,
  ),
);

const guardroom = AIR.guardroom;
const cage: Brush[] = carve(
  [CAGE.x0, CAGE.x1, guardroom[2], guardroom[3], CAGE.z0, CAGE.z1],
  [[CAGE.x0, CAGE.x1, guardroom[2], guardroom[2] + CAGE.h, CAGE.gap[0], CAGE.gap[1]]],
).map(b => box(b, SKIN.steel));

const [, , , ytop, yz0, yz1] = YARD;
const way: Box = [ARMOURY.exit[0], ARMOURY.exit[1], 0, ARMOURY.lintel, ROCK.z0, yz0];
const yardWalls: Brush[] = carve([-SIDE, SIDE, 0, ytop, ROCK.z0, yz1], [YARD, way]).map(b =>
  bound(box(b, SKIN.wall)),
);

/** A closed house: its walls and its roof, which nobody gets on. */
const house = (out: Box, holes: readonly Box[], skin: Skin): Brush[] =>
  carve(out, holes).map(b => bound(box(b, skin)));

/** The stores: solid, a parapet along the yard that hides who goes crouched behind it. */
const stores: Brush[] = STORES.flatMap(([x0, x1]) => [
  box([x0, x1, 0, ROOFS.top, ROOFS.z0, PALACE.z0], SKIN.store),
  box([x0, x1, ROOFS.top, ROOFS.top + ROOFS.rail, ROOFS.z0, ROOFS.z0 + ROOFS.thick], SKIN.store),
]);

const [az0, az1] = ARMOURY.door;
const [px0, px1] = ARMOURY.part;
const armoury: Brush[] = [
  ...house(
    [...ARMOURY.out],
    [[...ARMOURY.in], [ARMOURY.in[1], ARMOURY.out[1], 0, ARMOURY.lintel, az0, az1]],
    SKIN.red,
  ),
  ...carve(
    [px0, px1, 0, ARMOURY.in[3], ARMOURY.in[4], ARMOURY.in[5]],
    [[px0, px1, 0, ARMOURY.lintel, az0, az1]],
  ).map(b => box(b, SKIN.steel)),
];

const towers: Brush[] = TOWERS.flatMap(t =>
  towerBoxes(
    t,
    b => box(b, SKIN.wall),
    b => box(b, SKIN.step),
    b => bound(box(b, SKIN.steel)),
  ),
);

const { t, h } = PARAPET;
const [S, N, T] = [ROCK.z0, -53, FLOOR.terrace];
const ramparts: Brush[] = [
  ...RAMPARTS.map(b => box(b, b[3] === FLOOR.court ? SKIN.court : SKIN.rampart)),
  ...PIERS.map(b => box(b, SKIN.stone)),
  ...Array.from({ length: UP.n }, (_, k) =>
    box(
      [
        UP.x + UP.tread * k,
        UP.x + UP.tread * (k + 1),
        FLOOR.court,
        FLOOR.court + UP.rise * (k + 1),
        UP.z0,
        UP.z1,
      ],
      SKIN.step,
    ),
  ),
  ...(
    [
      [-SIDE - t, -SIDE, FOOT, h, N - t, S],
      [-SIDE, 8, FOOT, h, N - t, N],
      [8, SIDE + t, FOOT, T + h, N - t, N],
      [SIDE, SIDE + t, FOOT, T + h, N, S],
    ] as Box[]
  ).map(b => bound(box(b, SKIN.wall))),
  ...house(TURRET.out, [TURRET.in, TURRET.door], SKIN.red),
  box(TURRET.wall, SKIN.wall),
  ...house(LODGE.out, [LODGE.in, LODGE.door], SKIN.red),
  box(LODGE.wall, SKIN.wall),
];

const { hull, hold, ramp, wings } = SHUTTLE;
const shuttle: Brush[] = [
  ...carve(hull, [hold]).map(b => bound(box(b, SKIN.hull))),
  ...[1, 2].map(k =>
    box(
      [
        ramp.x0,
        ramp.x1,
        T,
        T + ramp.rise * k,
        ramp.z0 + ramp.tread * (2 - k),
        ramp.z0 + ramp.tread * (3 - k),
      ],
      SKIN.steel,
    ),
  ),
  ...wings.map(b => bound(box(b, SKIN.hull))),
];

/** Every brush of the jails, in a fixed order. */
export const BRUSHES: Brush[] = [
  ...mass,
  ...stair,
  ...cage,
  ...yardWalls,
  ...house(HEAD.out, [HEAD.in, HEAD.door], SKIN.wall),
  ...stores,
  ...armoury,
  ...towers,
  ...ramparts,
  ...shuttle,
  ...COVER.jail.map(b => box(b, SKIN.cover)),
  ...COVER.yard.map(b => box(b, SKIN.cover)),
  ...COVER.armoury.map(b => box(b, SKIN.steel)),
  ...COVER.flight.map(b => box(b, SKIN.stone)),
];
