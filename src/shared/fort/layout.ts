// The night fort's brushes (data.ts has the numbers): the ground with the sewer cut in it, the curtain
// wall, its drums and the rocks that close the strip outside, the buildings with their doors and slits,
// the bridge, the watchtowers, and the ghost boxes under what the client draws in their place (Brush.ghost).
import { TEX } from '../types';
import type { Brush } from '../world';
import {
  BREACH,
  BRIDGE,
  CORNER,
  CUPOLA,
  DEEP,
  DOOR,
  DRUMS,
  GATE,
  HQ,
  LODGE,
  PIERS,
  PROPS,
  RADIO,
  RIM,
  ROOFS,
  SEWER,
  SHED,
  TOWERS,
  WALL,
} from './data';
import { STRETCHES } from './curtain';
import type { Box, Hole, Kind, Vec3 } from './data';
import type { House, Side } from './houses';
import { houseOf } from './houses';
import type { Corner } from './round';
import { disc, plate, quarter, vault } from './round';
import { TINT } from './tints';
import { towerBoxes } from './towers';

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

/** Drawn by the client in its place. */
const ghost = (b: Brush): Brush => ({ ...b, ghost: true });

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
    out.push(...piece(at, a, y0, y1), ...piece(a, b, y0, lo), ...piece(a, b, hi, y1));
    at = b;
  }
  return [...out, ...piece(at, a1, y0, y1)];
};

const door = (a: number, b: number, y = 0): Hole => [a, b, y, y + DOOR];

/** A building's walls, a storey at a time, round at its free corners (houses.ts). */
const walls = (h: House, skin: Skin): Brush[] => {
  const { x0, x1, z0, z1, t, ys, round } = h;
  const { r, cuts } = CORNER;
  const inner = r - t;
  const is = (c: Corner) => round.includes(c);
  return ys.slice(1).flatMap((y1, k) => {
    const y0 = ys[k];
    const holes = (s: Side) => (h.holes[s] ?? []).filter(([, , lo]) => lo >= y0 && lo < y1);
    const from = (c: Corner) => (is(c) ? r : 0);
    const end = (c: Corner) => (is(c) ? r : t);
    const y = [y0, y1] as const;
    const out = [
      ...pierced('x', [z0, z0 + t], [x0 + from('nw'), x1 - from('ne')], y, skin, holes('n')),
      ...pierced('x', [z1 - t, z1], [x0 + from('sw'), x1 - from('se')], y, skin, holes('s')),
      ...pierced('z', [x0, x0 + t], [z0 + end('nw'), z1 - end('sw')], y, skin, holes('w')),
      ...pierced('z', [x1 - t, x1], [z0 + end('ne'), z1 - end('se')], y, skin, holes('e')),
    ];
    for (const c of round) {
      const [w, n] = [c[1] === 'w', c[0] === 'n'];
      const [cx, cz] = [w ? x0 + r : x1 - r, n ? z0 + r : z1 - r];
      for (const [u0, u1, v] of quarter(r, cuts)) {
        // The slice, less the room's own corner: over it, then beside it.
        for (const [a, b, lo] of [
          [u0, Math.min(u1, inner), inner],
          [Math.max(u0, inner), u1, 0],
        ]) {
          if (b > a + 1e-9 && v > lo + 1e-9) {
            out.push(
              box(
                [
                  w ? cx - b : cx + a,
                  w ? cx - a : cx + b,
                  y0,
                  y1,
                  n ? cz - v : cz + lo,
                  n ? cz - lo : cz + v,
                ],
                skin,
              ),
            );
          }
        }
      }
    }
    return out.map(ghost);
  });
};

/** A building's roof from its walls' top to its own, round at the same corners. */
const roofed = (h: House, skin: Skin): Brush[] =>
  plate(h, h.round, CORNER.r, CORNER.cuts, [h.ys.at(-1)!, h.top], b => ghost(box(b, skin)));

/** What nobody goes on: a roof's rounded top, drawn by the client. */
const crown =
  (skin: Skin) =>
  (b: Box): Brush =>
    bound(ghost(box(b, skin)));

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

/** The curtain wall, its gate, its breach and its low stretch, and the drums on it. */
const curtain: Brush[] = [
  ...STRETCHES.map(({ along, c, a, b, y }) =>
    box(along === 'x' ? [a, b, y, top, c - 0.5, c + 0.5] : [c - 0.5, c + 0.5, y, top, a, b], wall),
  ),
  ...DRUMS.at.flatMap(({ x, z, half: only }) => {
    const make = crown(wall);
    return only
      ? quarter(DRUMS.r, DRUMS.cuts).flatMap(([u0, u1, v]) =>
          // Off the wall's face, the wall itself being whole there.
          [1, -1].flatMap(e =>
            v > 0.5
              ? [
                  make([
                    x - v,
                    -W,
                    0,
                    DRUMS.top,
                    Math.min(z + e * u0, z + e * u1),
                    Math.max(z + e * u0, z + e * u1),
                  ]),
                ]
              : [],
          ),
        )
      : disc(x, z, DRUMS.r, DRUMS.cuts, [0, DRUMS.top], make);
  }),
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
  // Its free corners are drawn round.
  ...plate(
    { x0: ROOFS.x, x1: -W, z0: ROOFS.z0, z1: ROOFS.z1 },
    ['nw', 'sw'],
    CORNER.r,
    CORNER.cuts,
    [0, ROOFS.hut],
    b => ghost(box(b, brick)),
  ),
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

const barracks: Brush[] = [
  ...walls(houseOf('barracks'), brick),
  ...roofed(houseOf('barracks'), sheet),
];

const radio: Brush[] = [
  ...walls(houseOf('radio'), render),
  ...pierced('x', [-12.15, -11.85], [-33.6, -21.4], [0, RADIO.ceil], brick, [door(-25, -23.4)]),
  ...roofed(houseOf('radio'), sheet),
  // A parapet along the yard, either side of the bridge: a round walks this roof.
  ...(
    [
      [RADIO.z0 + CORNER.r, BRIDGE.z0 - 0.15],
      [BRIDGE.z1 + 0.15, RADIO.z1 - CORNER.r],
    ] as const
  ).map(([a, b]) => ghost(box([-21.2, -21, RADIO.top, RADIO.top + 1, a, b], render))),
];

/** A barrel's or a dome's boxes over a building's roof: a layer for each hand's breadth its edge comes in. */
const capped = (h: House, skin: Skin): Brush[] =>
  h.barrel
    ? vault(h, h.top, h.barrel, 4, crown(skin))
    : [0, 1, 2].map(i => {
        const inset = [0.5, 1.2, 2.2][i] * (h.name === 'lodge' ? 0.55 : 1);
        const rise = h.dome! / 3;
        return crown(skin)([
          h.x0 + inset,
          h.x1 - inset,
          h.top + rise * i,
          h.top + rise * (i + 1),
          h.round.includes('nw') ? h.z0 + inset : h.z0,
          h.z1 - inset,
        ]);
      });

const mess: Brush[] = [
  ...walls(houseOf('mess'), brick),
  ...roofed(houseOf('mess'), sheet).map(bound),
  ...capped(houseOf('mess'), sheet),
];

/** The guard house: solid. */
const lodge: Brush[] = [
  ...plate(LODGE, houseOf('lodge').round, CORNER.r, CORNER.cuts, [0, LODGE.top], crown(brick)),
  ...capped(houseOf('lodge'), bunker),
];

const { stair } = HQ;
/** Where its stair ends: the landing's edge. */
const LANDING = stair.z - stair.n * stair.tread;
const [hx0, hx1, hz0, hz1] = [HQ.x0 + 0.5, HQ.x1 - 0.5, HQ.z0 + 0.5, HQ.z1 - 0.5];
const quarters: Brush[] = [
  ...walls(houseOf('hq'), render),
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
  box([hx0, stair.x, HQ.ceil, HQ.floor, hz0, hz1], room),
  box([stair.x, hx1, HQ.ceil, HQ.floor, hz0, LANDING], room),
  box([stair.x, hx1, HQ.ceil, HQ.floor, stair.z, hz1], room),
  box(
    [stair.x - 0.12, stair.x, HQ.floor, HQ.floor + 1, LANDING + stair.tread, stair.z + 0.12],
    room,
  ),
  box([stair.x, hx1, HQ.floor, HQ.floor + 1, stair.z, stair.z + 0.12], room),
  ...pierced('x', [-22.15, -21.85], [hx0, hx1], [HQ.floor, HQ.ceil2], render, [
    door(14, 15.6, HQ.floor),
    door(21.5, 23.1, HQ.floor),
  ]),
  ...pierced('z', [19.85, 20.15], [hz0, -22.15], [HQ.floor, HQ.ceil2], render, [
    door(-26, -24.4, HQ.floor),
  ]),
  // Its roof, its curved parapet and the dome on it, the fort's landmark: nobody goes up there.
  ...roofed(houseOf('hq'), sheet).map(bound),
  ...disc(CUPOLA.x, CUPOLA.z, CUPOLA.r, CUPOLA.cuts, [HQ.top, CUPOLA.drum], crown(render)),
  ...[0.8, 1.6].map((inset, i) => {
    const [r, h] = [CUPOLA.r - inset, (CUPOLA.top - CUPOLA.drum) / 2];
    const y = CUPOLA.drum + h * i;
    return crown(sheet)([CUPOLA.x - r, CUPOLA.x + r, y, y + h, CUPOLA.z - r, CUPOLA.z + r]);
  }),
];

const shelter: Brush[] = [
  ...walls(houseOf('shelter'), bunker),
  ...roofed(houseOf('shelter'), bunker).map(bound),
  ...capped(houseOf('shelter'), bunker),
];

const bridge: Brush[] = [
  box([BRIDGE.x0, BRIDGE.x1, BRIDGE.under, BRIDGE.y, BRIDGE.z0, BRIDGE.z1], sheet),
  ...[
    [BRIDGE.z0 - 0.15, BRIDGE.z0],
    [BRIDGE.z1, BRIDGE.z1 + 0.15],
  ].map(([a, b]) => box([BRIDGE.x0, BRIDGE.x1, BRIDGE.under, BRIDGE.side, a, b], sheet)),
  ...PIERS.map(x => box([x - 0.25, x + 0.25, 0, BRIDGE.under, -16.25, -15.75], bunker)),
];

const towers: Brush[] = TOWERS.at.flatMap(t =>
  towerBoxes(
    t,
    b => ghost(box(b, wall)),
    b => box(b, bunker),
    crown(sheet),
  ),
);

const shed: Brush[] = [
  crown(sheet)([SHED.x0, SHED.x1, SHED.under, SHED.top, SHED.z0, SHED.z1]),
  ...vault(SHED, SHED.top, SHED.rise, 3, crown(sheet)),
  ...[SHED.z0, SHED.z1 - 0.3].flatMap(z =>
    [SHED.x0, 25.9, 31].map(x => ghost(box([x, x + 0.3, 0, SHED.under, z, z + 0.3], sheet))),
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
  ...towers,
  ...shed,
  ...lodge,
  ...props,
  step,
];
