// The fort's buildings: footprints, storeys, openings, round corners and what roofs them, for the boxes
// (layout.ts) and for the walls the client draws on them (client/fort/house.ts). Numbers in data.ts.
import {
  BARRACKS,
  BRIDGE,
  CORNER,
  DOOR,
  HQ,
  LODGE,
  LOFT,
  MESS,
  RADIO,
  SHELTER,
  SLIT,
} from './data';
import type { Hole } from './data';
import type { Corner, Rect } from './round';
import type { TINT } from './tints';

export type Side = 'n' | 's' | 'w' | 'e';
export interface House extends Rect {
  name: 'barracks' | 'radio' | 'mess' | 'hq' | 'shelter' | 'lodge' | 'loft';
  /** The walls' thickness, inside the footprint. */
  t: number;
  tint: keyof typeof TINT;
  /** The heights the walls are cut at: a storey or the band of a floor between two. */
  ys: readonly number[];
  /** The roof's top, from the walls' (the last of `ys`). */
  top: number;
  /** The corners that stand free, rounded to CORNER.r. */
  round: readonly Corner[];
  /** The openings of each side, along x or z, their heights over the ground. */
  holes: Partial<Record<Side, Hole[]>>;
  /** What stands on the roof, drawn round: a barrel's rise, a shallow dome's. Nobody goes on it. */
  barrel?: number;
  dome?: number;
}

const door = (a: number, b: number, y = 0): Hole => [a, b, y, y + DOOR];
const slit = (a: number, b: number, y = 0): Hole => [a, b, y + SLIT[0], y + SLIT[1]];
const FREE: Corner[] = ['nw', 'ne', 'sw', 'se'];
const UP = HQ.floor;

export const HOUSES: House[] = [
  {
    name: 'barracks',
    ...BARRACKS,
    t: 0.4,
    tint: 'brick',
    ys: [0, BARRACKS.ceil],
    round: ['ne', 'se'],
    holes: {
      n: [door(-29, -27.2)],
      s: [door(-26, -24.2)],
      e: [door(3.8, 5.6), slit(10, 13), slit(14.2, 15.2)],
    },
  },
  {
    name: 'radio',
    ...RADIO,
    t: 0.4,
    tint: 'render',
    ys: [0, RADIO.ceil],
    round: ['ne', 'se'],
    holes: {
      n: [slit(-31, -28), door(-25, -23.2)],
      s: [door(-30, -28.2)],
      e: [door(-9, -7.2), slit(-16, -14)],
    },
  },
  {
    name: 'mess',
    ...MESS,
    t: 0.4,
    tint: 'brick',
    ys: [0, MESS.ceil],
    round: FREE,
    barrel: 1.7,
    holes: {
      n: [door(-7, -5.2), slit(-13, -10)],
      s: [slit(-9, -6)],
      w: [door(9.8, 11.6)],
      e: [slit(7.6, 10.6)],
    },
  },
  {
    name: 'hq',
    ...HQ,
    t: 0.5,
    tint: 'render',
    ys: [0, HQ.ceil, HQ.floor, HQ.ceil2],
    round: FREE,
    holes: {
      s: [door(18, 20), slit(11, 14), slit(24, 27), slit(12, 15, UP), slit(22, 25, UP)],
      w: [
        door(-28, -26.2),
        slit(-20.4, -18.6),
        door(BRIDGE.z0, BRIDGE.z1, UP),
        slit(-28.4, -25.4, UP),
      ],
      e: [slit(-20, -17), slit(-28, -25, UP)],
    },
  },
  {
    name: 'shelter',
    ...SHELTER,
    t: SHELTER.thick,
    tint: 'bunker',
    ys: [0, SHELTER.ceil],
    round: ['sw', 'se'],
    dome: 1.6,
    holes: {
      s: [door(-5, -3.2), slit(-1.6, 0)],
      w: [slit(-32, -29.6)],
      e: [slit(-32, -29.6)],
    },
  },
  {
    // The guard house by the gate: shut and solid, its window lit.
    name: 'lodge',
    ...LODGE,
    t: 0.4,
    tint: 'brick',
    ys: [0, LODGE.ceil],
    round: FREE,
    dome: 0.7,
    holes: {},
  },
  {
    // Over the barracks, astride the curtain wall: its window is a weak spot, its door on the roofs.
    // Rendered as the wall it stands on is grey: it is not picked out from afar.
    name: 'loft',
    ...LOFT,
    t: 0.4,
    tint: 'render',
    ys: [LOFT.y, LOFT.ceil],
    round: ['ne', 'se'],
    dome: 0.8,
    holes: {
      w: [[LOFT.win.z0, LOFT.win.z1, LOFT.win.lo, LOFT.win.hi]],
      e: [door(9.4, 11.2, LOFT.y)],
    },
  },
];
/** The walls between two rooms: along x or z, their middle line, from `a` to `b`, their heights, their doors. */
export interface Partition {
  along: 'x' | 'z';
  c: number;
  a: number;
  b: number;
  y: readonly [number, number];
  tint: House['tint'];
  doors: Hole[];
}
/** Their thickness. */
export const PARTITION_T = 0.3;
const HALL = { a: HQ.x0 + 0.5, b: HQ.x1 - 0.5, tint: 'render' } as const;
const MAPS = { a: HQ.z0 + 0.5, b: -22.15, tint: 'render' } as const;
export const PARTITIONS: Partition[] = [
  // The radio room and the store before it; the officer's building, below and above.
  {
    along: 'x',
    c: -12,
    a: RADIO.x0 + 0.4,
    b: RADIO.x1 - 0.4,
    y: [0, RADIO.ceil],
    tint: 'brick',
    doors: [door(-25, -23.4)],
  },
  { along: 'x', c: -22, ...HALL, y: [0, HQ.ceil], doors: [door(12, 13.6), door(22.5, 24.1)] },
  { along: 'z', c: 20, ...MAPS, y: [0, HQ.ceil], doors: [door(-27, -25.4)] },
  {
    along: 'x',
    c: -22,
    ...HALL,
    y: [UP, HQ.ceil2],
    doors: [door(14, 15.6, UP), door(21.5, 23.1, UP)],
  },
  { along: 'z', c: 20, ...MAPS, y: [UP, HQ.ceil2], doors: [door(-26, -24.4, UP)] },
];

export const houseOf = (name: House['name']): House => HOUSES.find(h => h.name === name)!;

/** The radius the buildings' corners are drawn to. */
export const CORNER_R = CORNER.r;
