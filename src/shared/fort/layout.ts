// The night fort's brushes (data.ts has the numbers): the ground with the sewer cut in it, the curtain
// wall and the rocks that close the strip outside, the buildings with their doors and slits, the bridge,
// the towers, and the ghost boxes under what the client draws in their place (Brush.ghost).
import { TEX } from '../types';
import type { Brush } from '../world';
import {
  BARRACKS,
  BREACH,
  BRIDGE,
  DEEP,
  DOOR,
  GATE,
  HQ,
  LODGE,
  MESS,
  PIERS,
  PROPS,
  RADIO,
  RIM,
  ROOFS,
  SEWER,
  SHED,
  SHELTER,
  SLIT,
  TOWERS,
  WALL,
} from './data';
import type { Box, Hole, Kind, Vec3 } from './data';
import { TINT } from './tints';

/** A surface: its top's and its sides' textures, its tint. */
type Skin = readonly [top: number, side: number, tint: Vec3];
const SKIN = {
  yard: [TEX.STONE, TEX.CONCRETE, TINT.yard],
  earth: [TEX.STONE, TEX.ROCK, TINT.earth],
  wall: [TEX.CONCRETE, TEX.CONCRETE, TINT.wall],
  bunker: [TEX.CONCRETE, TEX.CONCRETE, TINT.bunker],
  brick: [TEX.BRICK, TEX.BRICK, TINT.brick],
  render: [TEX.CONCRETE, TEX.CONCRETE, TINT.render],
  sheet: [TEX.METAL, TEX.METAL, TINT.iron],
  room: [TEX.WOOD, TEX.WOOD, TINT.room],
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

/**
 * A wall from `y0` to `y1`, along x (its thickness on z from `t0` to `t1`) or along z, from `a0` to `a1`, with
 * openings: a full piece between two of them, and one under and one over each.
 */
const pierced = (
  along: 'x' | 'z',
  [t0, t1]: readonly [number, number],
  [a0, a1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  skin: Skin,
  holes: Hole[] = [],
): Brush[] => {
  const piece = (a: number, b: number, lo: number, hi: number) =>
    b > a && hi > lo
      ? [box(along === 'x' ? [a, b, lo, hi, t0, t1] : [t0, t1, lo, hi, a, b], skin)]
      : [];
  const out: Brush[] = [];
  let at = a0;
  for (const [a, b, lo, hi] of [...holes].sort((p, q) => p[0] - q[0])) {
    out.push(...piece(at, a, y0, y1), ...piece(a, b, y0, y0 + lo), ...piece(a, b, y0 + hi, y1));
    at = b;
  }
  return [...out, ...piece(at, a1, y0, y1)];
};

const door = (a: number, b: number): Hole => [a, b, 0, DOOR];
const slit = (a: number, b: number): Hole => [a, b, SLIT[0], SLIT[1]];

/** Four walls `t` thick inside the footprint, from `y0` to `y1`, each with its openings. */
const shell = (
  { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number },
  t: number,
  ys: readonly [number, number],
  skin: Skin,
  { n = [], s = [], w = [], e = [] }: { n?: Hole[]; s?: Hole[]; w?: Hole[]; e?: Hole[] },
): Brush[] => [
  ...pierced('x', [z0, z0 + t], [x0, x1], ys, skin, n),
  ...pierced('x', [z1 - t, z1], [x0, x1], ys, skin, s),
  ...pierced('z', [x0, x0 + t], [z0 + t, z1 - t], ys, skin, w),
  ...pierced('z', [x1 - t, x1], [z0 + t, z1 - t], ys, skin, e),
];

const { far, north } = RIM;
const { half, out: W, top } = WALL;

/** Stairs down along x from the ground at `x` going `way`, over [z0, z1]: three steps under it. */
const down = (x: number, way: 1 | -1, z0: number, z1: number, skin: Skin): Brush[] =>
  [1, 2, 3].map(k => {
    const [a, b] = [x + way * SEWER.tread * (k - 1), x + way * SEWER.tread * k];
    return box([Math.min(a, b), Math.max(a, b), -DEEP, (-DEEP * k) / 4, z0, z1], skin);
  });

const { z0: s0, z1: s1, ditch, tunnel, bore, pit, lid } = SEWER;
const { yard, earth, wall, bunker, brick, render, sheet, room } = SKIN;

/** The ground: the earth outside, the yard, and the sewer cut in both. */
const ground: Brush[] = [
  // Outside: west (north and south of the ditch), south, east.
  box([-far, -W, -3, 0, north - 1, s0], earth),
  box([-far, ditch[0], -3, 0, s0, s1], earth),
  box([-far, -W, -3, 0, s1, W], earth),
  box([-far, far, -3, 0, W, far], earth),
  box([W, far, -3, 0, RIM.east - 1, W], earth),
  // The yard, north and south of the sewer.
  box([-W, W, -3, 0, -W, s0], yard),
  box([pit[1], W, -3, 0, s0, s1], yard),
  box([-W, W, -3, 0, s1, W], yard),
  // The sewer's floor from end to end, and its stairs.
  box([ditch[0], pit[1], -3, -DEEP, s0, s1], bunker),
  ...down(ditch[0], 1, s0, s1, bunker),
  ...down(pit[1], -1, s0, s1, bunker),
  // Either side of the tunnel, and its lid: earth outside the wall, the yard inside.
  ...(
    [
      [tunnel[0], -W, earth],
      [-W, tunnel[1], yard],
    ] as const
  ).flatMap(([a, b, skin]) => [
    box([a, b, -DEEP, 0, s0, bore[0]], skin),
    box([a, b, -DEEP, 0, bore[1], s1], skin),
    box([a, b, -lid, 0, bore[0], bore[1]], skin),
  ]),
];

/** The curtain wall, its gate, its breach and its low stretch. */
const curtain: Brush[] = [
  box([-W, W, 0, top, -W, -half], wall),
  box([-W, GATE.x0, 0, top, half, W], wall),
  box([GATE.x0, GATE.x1, GATE.lintel, top, half, W], wall),
  box([GATE.x1, W, 0, top, half, W], wall),
  box([-W, -half, 0, top, -half, ROOFS.z0], wall),
  box([-W, -half, 0, top, ROOFS.z1, half], wall),
  box([half, W, 0, top, -half, BREACH.z0], wall),
  box([half, W, 0, top, BREACH.z1, half], wall),
].map(bound);

/** The rocks round the strip outside: drawn by the client (client/fort/land.ts). */
const rim: Brush[] = (
  [
    [-far - 1, -far, -3, RIM.top, north - 1, far + 1],
    [-far, far, -3, RIM.top, far, far + 1],
    [far, far + 1, -3, RIM.top, RIM.east - 1, far + 1],
    [-far, -W, 0, RIM.top, north - 1, north],
    [W, far, 0, RIM.top, RIM.east - 1, RIM.east],
  ] as Box[]
).map(b => ({ ...bound(box(b, earth)), ghost: true }));

/** The gate's shut leaf, the low stretch of the wall, the pump house. */
const ways: Brush[] = [
  { ...box([GATE.x0, GATE.leaf, 0, GATE.lintel, half + 0.3, half + 0.6], sheet), slick: true },
  box([-W, -half, 0, ROOFS.low, ROOFS.z0, ROOFS.z1], wall),
  box([ROOFS.x, -W, 0, ROOFS.hut, ROOFS.z0, ROOFS.z1], brick),
];

const { sill, z0: b0, z1: b1 } = BREACH;
/** The breach's rubble: a step up from either side to its sill. */
const rubble: Brush[] = (
  [
    [half - 1, W + 1, 0, sill, b0, b1],
    [half - 1.9, half - 1, 0, sill / 2, b0, b1],
    [W + 1, W + 1.9, 0, sill / 2, b0, b1],
  ] as Box[]
).map(b => ({ ...box(b, bunker), ghost: true }));

/** A building of one floor: its walls, its roof over them. */
const barracks: Brush[] = [
  ...shell(BARRACKS, 0.4, [0, BARRACKS.ceil], brick, {
    n: [door(-29, -27.2)],
    s: [door(-26, -24.2)],
    e: [door(3.8, 5.6), slit(10, 13), slit(14.2, 15.2)],
  }),
  box([-34, -22, BARRACKS.ceil, BARRACKS.top, 0, 20], sheet),
];

const radio: Brush[] = [
  ...shell(RADIO, 0.4, [0, RADIO.ceil], sheet, {
    n: [slit(-31, -28), door(-25, -23.2)],
    s: [door(-30, -28.2)],
    e: [door(-9, -7.2), slit(-16, -14)],
  }),
  ...pierced('x', [-12.15, -11.85], [-33.6, -21.4], [0, RADIO.ceil], brick, [door(-25, -23.4)]),
  box([-34, -21, RADIO.ceil, RADIO.top, -19, -5], sheet),
  // A parapet along the yard, either side of the bridge: a round walks this roof.
  box([-21.15, -21, RADIO.top, RADIO.top + 1, -19, BRIDGE.z0 - 0.15], sheet),
  box([-21.15, -21, RADIO.top, RADIO.top + 1, BRIDGE.z1 + 0.15, -5], sheet),
];

const mess: Brush[] = [
  ...shell(MESS, 0.4, [0, MESS.ceil], brick, {
    n: [door(-7, -5.2), slit(-13, -10)],
    s: [slit(-9, -6)],
    w: [door(9.8, 11.6)],
    e: [slit(7.6, 10.6)],
  }),
  box([-16, -4, MESS.ceil, MESS.top, 4, 14], sheet),
];

const { stair } = HQ;
/** Where its stair ends: the landing's edge. */
const LANDING = stair.z - stair.n * stair.tread;
const [hx0, hx1, hz0] = [HQ.x0 + 0.5, HQ.x1 - 0.5, HQ.z0 + 0.5];
const quarters: Brush[] = [
  ...shell(HQ, 0.5, [0, HQ.ceil], render, {
    s: [door(18, 20), slit(11, 14), slit(24, 27)],
    w: [door(-28, -26.2), slit(-20.4, -18.6)],
    e: [slit(-20, -17)],
  }),
  ...pierced('x', [-22.15, -21.85], [hx0, hx1], [0, HQ.ceil], render, [
    door(12, 13.6),
    door(22.5, 24.1),
  ]),
  ...pierced('z', [19.85, 20.15], [hz0, -22.15], [0, HQ.ceil], render, [door(-27, -25.4)]),
  ...Array.from({ length: stair.n }, (_, k) =>
    box(
      [
        stair.x,
        hx1,
        0,
        stair.rise * (k + 1),
        stair.z - stair.tread * (k + 1),
        stair.z - stair.tread * k,
      ],
      room,
    ),
  ),
  // The upper floor round the stair's well, and the rails of the well.
  box([HQ.x0, stair.x, HQ.ceil, HQ.floor, HQ.z0, HQ.z1], room),
  box([stair.x, HQ.x1, HQ.ceil, HQ.floor, HQ.z0, LANDING], room),
  box([stair.x, HQ.x1, HQ.ceil, HQ.floor, stair.z, HQ.z1], room),
  box([hx1, HQ.x1, HQ.ceil, HQ.floor, LANDING, stair.z], render),
  box(
    [stair.x - 0.12, stair.x, HQ.floor, HQ.floor + 1, LANDING + stair.tread, stair.z + 0.12],
    room,
  ),
  box([stair.x, hx1, HQ.floor, HQ.floor + 1, stair.z, stair.z + 0.12], room),
  ...shell(HQ, 0.5, [HQ.floor, HQ.ceil2], render, {
    s: [slit(12, 15), slit(22, 25)],
    w: [door(BRIDGE.z0, BRIDGE.z1), slit(-28.4, -25.4)],
    e: [slit(-28, -25)],
  }),
  ...pierced('x', [-22.15, -21.85], [hx0, hx1], [HQ.floor, HQ.ceil2], render, [
    door(14, 15.6),
    door(21.5, 23.1),
  ]),
  ...pierced('z', [19.85, 20.15], [hz0, -22.15], [HQ.floor, HQ.ceil2], render, [door(-26, -24.4)]),
  box([HQ.x0, HQ.x1, HQ.ceil2, HQ.top, HQ.z0, HQ.z1], sheet),
];

const shelter: Brush[] = [
  ...shell(SHELTER, SHELTER.thick, [0, SHELTER.ceil], bunker, {
    s: [door(-5, -3.2), slit(-1.6, 0)],
    w: [slit(-32, -29.6)],
    e: [slit(-32, -29.6)],
  }),
  box([SHELTER.x0, SHELTER.x1, SHELTER.ceil, SHELTER.top, SHELTER.z0, SHELTER.z1], bunker),
];

const bridge: Brush[] = [
  box([BRIDGE.x0, BRIDGE.x1, BRIDGE.under, BRIDGE.y, BRIDGE.z0, BRIDGE.z1], sheet),
  ...[
    [BRIDGE.z0 - 0.15, BRIDGE.z0],
    [BRIDGE.z1, BRIDGE.z1 + 0.15],
  ].map(([a, b]) => box([BRIDGE.x0, BRIDGE.x1, BRIDGE.under, BRIDGE.side, a, b], sheet)),
  ...PIERS.map(x => box([x - 0.25, x + 0.25, 0, BRIDGE.under, -16.25, -15.75], bunker)),
];

/** A tower on [x0, x1] by [z0, z1] and its stairs down to the east, against the wall on `side`'s z. */
const tower = (
  [x0, x1, z0, z1]: readonly [number, number, number, number],
  side: 'n' | 's',
): Brush[] => {
  const { top: y, n, tread, w, rail, roof } = TOWERS;
  const [a, b] = side === 'n' ? [z0, z0 + w] : [z1 - w, z1];
  /** The parapet's side on the yard, and the one beside the stairs' head. */
  const [f0, f1] = side === 'n' ? [z1 - 0.3, z1] : [z0, z0 + 0.3];
  const [g0, g1] = side === 'n' ? [b, z1 - 0.3] : [z0 + 0.3, a];
  return [
    box([x0, x1, 0, y, z0, z1], wall),
    ...Array.from({ length: n - 1 }, (_, k) =>
      box([x1 + tread * k, x1 + tread * (k + 1), 0, y - (y / n) * (k + 1), a, b], bunker),
    ),
    box([x0, x1, y, y + rail, f0, f1], wall),
    box([x1 - 0.3, x1, y, y + rail, g0, g1], wall),
    ...(side === 's' ? [box([x0, x0 + 0.3, y, y + rail, z0 + 0.3, z1], wall)] : []),
    // Its roof, on posts the client draws.
    bound({ ...box([x0 - 0.3, x1 + 0.3, roof, roof + 0.2, z0, z1], sheet) }),
  ];
};

const shed: Brush[] = [
  box([SHED.x0, SHED.x1, SHED.under, SHED.top, SHED.z0, SHED.z1], sheet),
  ...[SHED.z0, SHED.z1 - 0.3].flatMap(z =>
    [SHED.x0, 25.9, 31].map(x => box([x, x + 0.3, 0, SHED.under, z, z + 0.3], sheet)),
  ),
];

/** What each kind of prop is to the ear and the eye of a shot: its texture and its tint. */
const PROP: Record<Kind, Skin> = {
  rock: [TEX.ROCK, TEX.ROCK, TINT.rock],
  truck: [TEX.PAINT, TEX.PAINT, TINT.olive],
  container: [TEX.METAL, TEX.METAL, TINT.rust],
  crate: [TEX.WOOD, TEX.WOOD, TINT.wood],
  bags: [TEX.FABRIC, TEX.FABRIC, TINT.sack],
  drums: [TEX.PAINT, TEX.PAINT, TINT.rust],
  tank: [TEX.PAINT, TEX.PAINT, TINT.olive],
  machine: [TEX.METAL, TEX.METAL, TINT.iron],
  block: [TEX.CONCRETE, TEX.CONCRETE, TINT.bunker],
  bunk: [TEX.METAL, TEX.METAL, TINT.iron],
  table: [TEX.WOOD, TEX.WOOD, TINT.wood],
  rubble: [TEX.CONCRETE, TEX.CONCRETE, TINT.bunker],
};

const props: Brush[] = PROPS.map(({ kind, box: b }) => ({ ...box(b, PROP[kind]), ghost: true }));
/** The crate beside the pump house. */
const step: Brush = {
  ...box([ROOFS.x - 1.8, ROOFS.x, 0, ROOFS.crate, 9.4, 11.2], PROP.crate),
  ghost: true,
};

/** Every brush of the fort, in a fixed order. */
export const BRUSHES: Brush[] = [
  ...ground,
  ...curtain,
  ...rim,
  ...ways,
  ...rubble,
  ...barracks,
  ...radio,
  ...mess,
  ...quarters,
  ...shelter,
  ...bridge,
  ...tower(TOWERS.south, 's'),
  ...tower(TOWERS.north, 'n'),
  ...shed,
  box(LODGE, brick),
  ...props,
  step,
];
