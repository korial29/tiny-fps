// The ways up the insurgent city's walls (the user, 2027-01-01: "improve the parkour side, we can't climb on some
// scenery or buildings"): fire escapes where a wall had nothing to take hold of, and the builders' tower under the
// station's broken skylight. Each is a jump, a grab and a second one to the roof. Drawn by client/revolt/street/escapes.ts.
import type { Box } from './data';
import { on } from './wall';
import type { Wall } from './wall';

/** A landing on a wall: from, to, its deck's top; the end its ladder to the roof is at, which has no rail. */
export interface Escape {
  wall: Wall;
  a: number;
  b: number;
  y: number;
  roof: number;
  open: 'a' | 'b';
}
export const ESCAPES: readonly Escape[] = [
  // Out of the west relay's court, on both its sides.
  { wall: ['n', 6], a: -41, b: -38.1, y: 3.1, roof: 5.4, open: 'b' },
  { wall: ['s', -4.5], a: -41, b: -38.1, y: 3.1, roof: 5.4, open: 'b' },
  // Behind the leader's tower, from the north lane to the second row.
  { wall: ['e', -12], a: -16.9, b: -14, y: 2.78, roof: 4.8, open: 'a' },
  // The building site's lane.
  { wall: ['e', 18.5], a: -10.6, b: -7.5, y: 3.3, roof: 6, open: 'b' },
  // The shops' back lane, by the south street.
  { wall: ['n', 13.5], a: 6.5, b: 9.4, y: 2.75, roof: 4, open: 'a' },
  { wall: ['n', 13.5], a: -7.4, b: -4.5, y: 2.75, roof: 4, open: 'b' },
];
/** How far out a landing stands, its plate, as deep as a hand needs to hold on (physics/probe.ts); its rail over it, and how much of its front the ladder's end leaves open. */
export const LANDING = { out: 1.15, thick: 0.26, rail: 1, bar: 0.05, gap: 1.4 };
const { out, thick, rail, bar, gap } = LANDING;
/** Where along its wall its lamp hangs: by the end one climbs at. */
export const lampOf = ({ a, b, open }: Escape) => (open === 'a' ? a + gap - 0.16 : b - gap + 0.16);
const escapes = ESCAPES.flatMap(({ wall, a, b, y, open }): Box[] => {
  const top = y + rail;
  const [r0, r1] = open === 'a' ? [a + gap, b] : [a, b - gap];
  const end = open === 'a' ? [b - 2 * bar, b] : [a, a + 2 * bar];
  return [
    on(wall, a, b, y - thick, y, 0, out),
    on(wall, r0, r1, top - 0.1, top, out - 2 * bar, out),
    on(wall, end[0], end[1], top - 0.1, top, 0, out - 2 * bar),
  ];
});

/** Under the skylight: crates, then a deck on four poles whose end is at the nave's roof. */
export const SCAFFOLD = {
  crates: [-0.3, 1, 0, 1.45, -32.2, -30.6],
  deck: [1, 2.4, 3.28, 3.54, -32.2, -30.6],
} satisfies Record<string, Box>;
const POLE = 0.05;
const [s0, s1, , , s4, s5] = SCAFFOLD.deck;
export const POLES: Box[] = [s0 + POLE, s1 - POLE].flatMap(x =>
  [s4 + POLE, s5 - POLE].map((z): Box => [
    x - POLE,
    x + POLE,
    0,
    SCAFFOLD.deck[2],
    z - POLE,
    z + POLE,
  ]),
);

export const CLIMBS: Box[] = [...escapes, ...Object.values(SCAFFOLD), ...POLES];
