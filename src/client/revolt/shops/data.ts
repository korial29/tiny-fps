// The shopping street's fronts (client/revolt/shops/): which trade is behind each window, what the night left of
// it. The boxes they are drawn in are shared/revolt/data.ts's. Metres.
import type { Box } from '../../../shared/revolt/data';
import { DENS, FRONTS, HOUSES, SHOP } from '../../../shared/revolt/data';
import { AWNINGS } from '../../../shared/revolt/solids';
import type { Wall } from '../../../shared/revolt/wall';
import type { Rgb } from '../kit';

export type Trade =
  | 'grocer'
  | 'clothes'
  | 'radio'
  | 'chemist'
  | 'bakery'
  | 'books'
  | 'shoes'
  | 'noodles'
  | 'bar'
  | 'cinema'
  | 'jewels'
  | 'barber';
/** What is left of a front: bars bent, the shutter torn up half way, boarded with planks, burnt out, its shutter down. */
export type State = 'bars' | 'torn' | 'boards' | 'burnt' | 'shut';

export interface Bay {
  /** From `a` to `b` along the front. */
  a: number;
  b: number;
  trade: Trade;
  state: State;
  /** Whether its sign still burns, and its room. */
  sign?: boolean;
  room?: boolean;
}
/** A front: the box it is on, the axis it faces along and its sign, the heights of its roof, its bays. */
export interface Front {
  box: Box;
  face: readonly [0 | 2, 1 | -1];
  bays: readonly Bay[];
}

/** A shopfront's heights: the riser under its glass, the glass's head, its sign's top; how deep the room is drawn. */
export const H = { riser: 0.5, head: 2.75, fascia: 3.45, deep: 1.9 };

/** A trade's colours: its front's joinery, its cloth and its sign. */
export const TRADES: Record<Trade, { wood: Rgb; cloth: Rgb; neon: Rgb }> = {
  grocer: { wood: [0.05, 0.15, 0.08], cloth: [0.08, 0.3, 0.12], neon: [0.35, 1.7, 0.4] },
  clothes: { wood: [0.1, 0.06, 0.12], cloth: [0.4, 0.06, 0.2], neon: [1.8, 0.25, 0.95] },
  radio: { wood: [0.05, 0.08, 0.16], cloth: [0.06, 0.12, 0.34], neon: [0.25, 0.8, 1.9] },
  chemist: { wood: [0.1, 0.17, 0.15], cloth: [0.1, 0.34, 0.25], neon: [0.25, 1.8, 0.75] },
  bakery: { wood: [0.2, 0.1, 0.045], cloth: [0.45, 0.24, 0.07], neon: [1.9, 1, 0.3] },
  books: { wood: [0.15, 0.045, 0.035], cloth: [0.28, 0.07, 0.05], neon: [1.8, 0.7, 0.25] },
  shoes: { wood: [0.13, 0.12, 0.1], cloth: [0.35, 0.3, 0.22], neon: [1.5, 1.4, 1.1] },
  noodles: { wood: [0.25, 0.04, 0.03], cloth: [0.5, 0.05, 0.035], neon: [1.9, 0.3, 0.2] },
  bar: { wood: [0.04, 0.045, 0.08], cloth: [0.1, 0.07, 0.3], neon: [0.9, 0.35, 1.9] },
  cinema: { wood: [0.17, 0.03, 0.035], cloth: [0.4, 0.04, 0.05], neon: [1.9, 0.5, 0.2] },
  jewels: { wood: [0.06, 0.055, 0.05], cloth: [0.1, 0.1, 0.12], neon: [0.5, 1.5, 1.8] },
  barber: { wood: [0.06, 0.1, 0.18], cloth: [0.3, 0.32, 0.36], neon: [1.5, 1.5, 1.6] },
};

const { w1, w3, sw1, sw2, n1, n2, se1, se2, e1, e2 } = HOUSES;
const [south, north] = FRONTS;
const boxOf = (n: number): Box => {
  const { x0, x1, y, top, z0, z1 } = DENS[n];
  return [x0, x1, y, top, z0, z1];
};
const whole: Box = [SHOP.x0, SHOP.x1, 0, SHOP.top, SHOP.z0, SHOP.z1];
const bay = (a: number, b: number, trade: Trade, state: State, more: Partial<Bay> = {}): Bay => ({
  a,
  b,
  trade,
  state,
  ...more,
});

export const SHOPFRONTS: readonly Front[] = [
  // The avenue's west side: north of the relay's court the cinema among them, south of it a row.
  {
    box: north,
    face: [0, 1],
    bays: [
      bay(-19.3, -15.9, 'chemist', 'shut', { sign: true }),
      bay(-15.4, -9, 'cinema', 'bars', { sign: true, room: true }),
      bay(-8.6, -4.8, 'radio', 'torn', { sign: true, room: true }),
    ],
  },
  {
    box: south,
    face: [0, 1],
    bays: [
      bay(6.3, 9.9, 'bar', 'bars', { sign: true }),
      bay(10.3, 13.1, 'noodles', 'bars', { sign: true, room: true }),
      bay(13.5, 16.5, 'books', 'burnt'),
      bay(16.9, 19.7, 'barber', 'torn', { room: true }),
    ],
  },
  // Its east side.
  {
    box: w3,
    face: [0, -1],
    bays: [
      bay(-16.7, -13.7, 'jewels', 'bars', { sign: true }),
      bay(-13.3, -10.3, 'shoes', 'torn', { room: true }),
    ],
  },
  {
    box: w1,
    face: [0, -1],
    bays: [
      bay(4.3, 7.4, 'grocer', 'torn', { sign: true, room: true }),
      bay(7.8, 10.7, 'bakery', 'burnt'),
    ],
  },
  {
    box: sw2,
    face: [0, -1],
    bays: [bay(13.8, 16.6, 'shoes', 'shut'), bay(17.4, 19.7, 'radio', 'bars', { room: true })],
  },
  // The south street's, which the garrison's gate looks on.
  {
    box: sw1,
    face: [2, 1],
    bays: [
      bay(-13.7, -10.3, 'grocer', 'boards'),
      bay(-9.9, -7, 'bakery', 'bars', { sign: true, room: true }),
      bay(-6.6, -3.8, 'books', 'torn', { room: true }),
    ],
  },
  {
    box: sw2,
    face: [2, 1],
    bays: [bay(-24.7, -21.2, 'bar', 'shut', { sign: true }), bay(-20.8, -17.3, 'clothes', 'burnt')],
  },
  {
    box: se1,
    face: [2, 1],
    bays: [
      bay(3.8, 6.7, 'noodles', 'torn', { sign: true, room: true }),
      bay(7.1, 10.3, 'chemist', 'bars', { sign: true }),
      bay(10.7, 13.7, 'barber', 'shut'),
    ],
  },
  {
    box: se2,
    face: [2, 1],
    bays: [
      bay(17.3, 20.9, 'jewels', 'boards'),
      bay(21.3, 24.4, 'shoes', 'bars', { sign: true }),
      bay(24.8, 27.7, 'grocer', 'shut'),
    ],
  },
  // The square's corner.
  {
    box: w1,
    face: [0, 1],
    bays: [bay(4.3, 7.4, 'books', 'shut'), bay(7.8, 10.7, 'noodles', 'boards')],
  },
  // North: the avenue's head, the station's street.
  {
    box: n1,
    face: [2, 1],
    bays: [
      bay(-31.6, -28.3, 'jewels', 'bars', { sign: true }),
      bay(-27.8, -24.6, 'radio', 'shut'),
      bay(-24, -20.9, 'bakery', 'torn', { sign: true, room: true }),
    ],
  },
  {
    box: n1,
    face: [0, 1],
    bays: [
      bay(-30.5, -27.4, 'grocer', 'torn', { room: true }),
      bay(-26.9, -23.9, 'noodles', 'bars', { sign: true }),
      bay(-23.4, -20.1, 'books', 'boards'),
    ],
  },
  {
    box: n2,
    face: [2, 1],
    bays: [
      bay(18.1, 21.1, 'chemist', 'torn', { sign: true, room: true }),
      bay(21.6, 24.7, 'clothes', 'burnt'),
      bay(25.2, 28.1, 'shoes', 'shut'),
      bay(28.6, 31.6, 'barber', 'bars', { room: true }),
    ],
  },
  // East: the square's far side, and the site's lane.
  {
    box: e1,
    face: [0, -1],
    bays: [
      bay(4.4, 7.4, 'chemist', 'burnt'),
      bay(7.8, 10.7, 'bakery', 'bars', { sign: true, room: true }),
    ],
  },
  { box: e1, face: [0, 1], bays: [bay(5.2, 8.6, 'grocer', 'shut')] },
  {
    box: e2,
    face: [0, -1],
    bays: [
      bay(-15.9, -12.6, 'shoes', 'shut'),
      bay(-12, -8.7, 'bar', 'bars', { sign: true }),
      bay(-4.3, -0.6, 'clothes', 'torn', { sign: true, room: true }),
    ],
  },
  {
    box: e2,
    face: [0, 1],
    bays: [
      bay(-15.6, -12.5, 'radio', 'boards'),
      bay(-4, -0.6, 'noodles', 'torn', { sign: true, room: true }),
    ],
  },
];

/** The wall a front is of, as solids.ts names it. */
export const planeOf = ({ box: [x0, x1, , , z0, z1], face: [axis, e] }: Front): Wall =>
  axis === 0 ? (e > 0 ? ['e', x1] : ['w', x0]) : e > 0 ? ['s', z1] : ['n', z0];
/** Whether an awning hangs over a bay. */
export const shaded = (it: Front, b: Bay) =>
  AWNINGS.some(([w, a]) => a === b.a && w.join() === planeOf(it).join());

/** The shop run through: its two fronts are open, its sign over each. */
export const THROUGH = { box: whole, trade: 'clothes' as Trade };
/**
 * The low houses whose walls and roofs are drawn here: their walls' cloth, and the sides nobody sees, built
 * against a neighbour.
 */
export const LOW: readonly {
  box: Box;
  wall: 'brick' | 'concrete' | 'tile';
  open?: true;
  blind?: readonly Side[];
}[] = [
  { box: north, wall: 'tile', blind: ['w'] },
  { box: south, wall: 'brick', blind: ['w'] },
  { box: w1, wall: 'brick' },
  { box: whole, wall: 'concrete', open: true },
  { box: w3, wall: 'tile' },
  { box: sw1, wall: 'concrete' },
  { box: sw2, wall: 'brick' },
  { box: se1, wall: 'tile' },
  { box: se2, wall: 'brick' },
  // The dens behind the avenue's west shops: their doors on the relay's court.
  { box: [-44, -40, 0, 5.4, 6, 20], wall: 'brick', open: true, blind: ['w', 'e'] },
  { box: [-44, -40, 0, 5.4, -19.5, -4.5], wall: 'tile', open: true, blind: ['w', 'e', 'n'] },
  { box: n1, wall: 'brick', blind: ['w', 'n'] },
  { box: n2, wall: 'concrete', blind: ['e', 'n'] },
  { box: e1, wall: 'brick' },
  { box: e2, wall: 'tile' },
  // The dens by the station, and the site's two huts.
  { box: boxOf(2), wall: 'tile', open: true, blind: ['w', 'n', 's'] },
  { box: boxOf(3), wall: 'brick', open: true, blind: ['e', 'n', 's'] },
  { box: boxOf(4), wall: 'concrete', open: true, blind: ['e'] },
  { box: boxOf(5), wall: 'concrete', open: true, blind: ['e'] },
];
export type Side = 'n' | 's' | 'w' | 'e';
