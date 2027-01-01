// A looted shop seen through its broken glass: a shallow room, its shelves half emptied, what fell from them, a
// till on its counter, a lamp hanging by its wire.
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { DULL, LACQUER, LIGHT, NOTHING, dice, paint, scale, within } from '../kit';
import type { Dice, Rgb, Site, To } from '../kit';
import { burnt } from '../cars/car';
import { H } from './data';
import type { Bay, Front, Trade } from './data';
import { frontOf } from './frame';
import { mannequin } from './stuff';

const GOODS: readonly Rgb[] = [
  [0.45, 0.07, 0.05],
  [0.5, 0.36, 0.06],
  [0.08, 0.2, 0.36],
  [0.1, 0.3, 0.13],
  [0.5, 0.47, 0.4],
  [0.33, 0.16, 0.06],
  [0.35, 0.1, 0.3],
];

/** One thing on a shelf: a tin, a bottle, a box, a book, by the trade. */
export const good = (k: (rgb: Rgb) => Ink, trade: Trade, [x, y, z]: Vec3, d: Dice) => {
  const ink = k(scale(GOODS[Math.floor(d(0, GOODS.length))], d(0.6, 1.1)));
  if (trade === 'grocer' || trade === 'chemist' || trade === 'bar' || trade === 'noodles') {
    const tall = trade === 'bar' || d() > 0.6;
    const r = tall ? 0.04 : 0.055;
    swept(
      ink,
      ring(x, z, r, 7),
      tall
        ? [
            [0, y],
            [0, y + 0.17],
            [-0.026, y + 0.22],
            [-0.026, y + 0.3],
          ]
        : [
            [0, y],
            [0, y + 0.13],
          ],
      true,
    );
  } else if (trade === 'books') {
    const h = d(0.19, 0.27);
    slab(ink, [x - 0.02, y, z - 0.08], [x + 0.02, y + h, z + 0.08], 0.005);
  } else if (trade === 'bakery') {
    block(k([0.42, 0.22, 0.08]), [x - 0.11, y, z - 0.06], [x + 0.11, y + 0.09, z + 0.06], 0.045);
  } else {
    const w = d(0.08, 0.15);
    slab(ink, [x - w, y, z - 0.1], [x + w, y + d(0.09, 0.2), z + 0.1], 0.012);
  }
};

/** An old set, its glass smashed or still snowing. */
const screen = (k: (rgb: Rgb, layer?: number) => Ink, [x, y, z]: Vec3, on: boolean) => {
  block(
    k([0.05, 0.05, 0.055], LACQUER),
    [x - 0.3, y, z - 0.2],
    [x + 0.3, y + 0.46, z + 0.16],
    0.06,
  );
  const at = (a: number, b: number): Vec3 => [x + a * 0.22, y + 0.25 + b * 0.155, z + 0.165];
  facet(
    k(on ? [0.5, 0.75, 1.1] : [0.012, 0.014, 0.018], on ? LIGHT : LACQUER),
    [
      at(-0.85, -1),
      at(0.85, -1),
      at(1, -0.8),
      at(1, 0.8),
      at(0.85, 1),
      at(-0.85, 1),
      at(-1, 0.8),
      at(-1, -0.8),
    ],
    [x, y + 0.2, z],
  );
};

export const inside = (s: Site, it: Front, b: Bay, seed: number) => {
  if (b.state === 'shut') {
    return;
  }
  const d = dice(seed + 40);
  const to = frontOf(it);
  const { head, deep } = H;
  const black = b.state === 'burnt';
  const k = (rgb: Rgb, layer: number = DULL): Ink => ({
    ...(black ? paint(s.out, burnt(seed + 9)) : paint(s.out, rgb, layer)),
    to,
  });
  /** What is too small to be told from afar. */
  const small = s.coarse ? () => NOTHING : k;
  // A room with its lamp on is lit by nothing but its own colours.
  const lit = b.room && !black;
  const [x0, x1] = [b.a + 0.1, b.b - 0.1];
  const mid: Vec3 = [(x0 + x1) / 2, 1.5, -deep / 2];
  const wall = (rgb: Rgb, glow: number): Ink => ({
    ...(lit
      ? paint(s.out, ([, y]) => scale(rgb, glow * (0.28 + 0.24 * y)), LIGHT)
      : k(scale(rgb, 0.6))),
    to,
  });
  const tone: Rgb = black
    ? [0.01, 0.009, 0.008]
    : b.trade === 'radio'
      ? [0.1, 0.16, 0.26]
      : b.trade === 'cinema'
        ? [0.3, 0.07, 0.05]
        : [0.3, 0.2, 0.1];
  facet(
    wall(tone, 0.8),
    [
      [x0, 0, -deep],
      [x1, 0, -deep],
      [x1, head, -deep],
      [x0, head, -deep],
    ],
    [mid[0], 1, -9],
  );
  for (const x of [x0, x1]) {
    facet(
      wall(tone, 0.55),
      [
        [x, 0, 0],
        [x, 0, -deep],
        [x, head, -deep],
        [x, head, 0],
      ],
      [x + (x === x0 ? -9 : 9), 1, -1],
    );
  }
  facet(
    wall(scale(tone, 0.7), 0.7),
    [
      [x0, 0.012, 0],
      [x1, 0.012, 0],
      [x1, 0.012, -deep],
      [x0, 0.012, -deep],
    ],
    [mid[0], -9, -1],
  );
  facet(
    wall(tone, 0.3),
    [
      [x0, head, 0],
      [x1, head, 0],
      [x1, head, -deep],
      [x0, head, -deep],
    ],
    [mid[0], 9, -1],
  );
  if (lit) {
    // A tube of light hung askew by one wire.
    const c = mid[0] + d(-0.3, 0.3);
    const glow: Ink = {
      ...paint(s.out, b.trade === 'radio' ? [0.7, 1, 1.5] : [1.6, 1.15, 0.6], LIGHT),
      to,
    };
    rod(glow, [c - 0.55, head - 0.25, -0.8], [c + 0.5, head - 0.6, -0.75], 0.025, 6);
    rod(k([0.02, 0.02, 0.02]), [c - 0.5, head, -0.8], [c - 0.5, head - 0.26, -0.8], 0.008, 4);
  }
  // Shelves on the back wall, one of them come down at an end.
  const rack = k([0.2, 0.16, 0.12]);
  const fallen = Math.floor(d(0, 3));
  for (let i = 0; i < 3; i++) {
    const y = 0.75 + i * 0.55;
    const dip = i === fallen ? 0.34 : 0;
    const at = (x: number) => y - dip * ((x - x0) / (x1 - x0));
    const top = (x: number, o: number): Vec3 => [x, at(x), o];
    facet(
      rack,
      [top(x0, -deep), top(x1, -deep), top(x1, -deep + 0.36), top(x0, -deep + 0.36)],
      [mid[0], -9, -deep],
    );
    facet(
      rack,
      [
        top(x0, -deep + 0.36),
        top(x1, -deep + 0.36),
        [x1, at(x1) - 0.05, -deep + 0.36],
        [x0, at(x0) - 0.05, -deep + 0.36],
      ],
      [mid[0], y, -9],
    );
    for (let x = x0 + 0.15; x < x1 - 0.1; x += d(0.1, 0.32)) {
      if (!black && d() > (dip ? 0.75 : 0.5)) {
        if (b.trade === 'radio' && d() > 0.5) {
          screen(small, [x + 0.2, at(x), -deep + 0.2], d() > 0.55);
          x += 0.5;
        } else if (b.trade !== 'cinema') {
          good(small, b.trade, [x, at(x), -deep + 0.18], d);
        }
      }
    }
  }
  for (const x of [x0 + 0.03, x1 - 0.03]) {
    slab(rack, [x - 0.025, 0, -deep + 0.33], [x + 0.025, 2, -deep + 0.38], 0.008);
  }
  // The counter and its till, its drawer pulled out.
  const c = x0 + (x1 - x0) * d(0.3, 0.7);
  block(k([0.17, 0.1, 0.055]), [c - 0.65, 0, -1.15], [c + 0.65, 0.98, -0.72], 0.08);
  const till = k([0.13, 0.13, 0.14], LACQUER);
  block(till, [c - 0.2, 0.98, -1.1], [c + 0.2, 1.2, -0.8], 0.05);
  slab(till, [c - 0.18, 1, -0.82], [c + 0.18, 1.07, -0.58], 0.015);
  if (!s.coarse && (b.trade === 'clothes' || b.trade === 'shoes' || b.trade === 'jewels')) {
    mannequin(k([0.42, 0.36, 0.3]), ([x, y, z]) => [x + x0 + 0.5, y, z - 0.45], d(0, 6), false);
  }
  // What lies on the floor.
  for (let i = 0; i < 12; i++) {
    const at: Vec3 = [d(x0 + 0.15, x1 - 0.15), 0.02, d(-0.7, -0.2)];
    if (b.trade === 'cinema') {
      continue;
    }
    const tip: To = within(to, ([x, y, z]) => [x + at[0], z + at[1] + 0.05, y + at[2]]);
    good(rgb => ({ ...small(rgb), to: tip }), b.trade, [0, 0, 0], d);
  }
  if (b.trade === 'cinema') {
    // Its doors, ajar, and two frames whose pictures were torn off.
    const gold = k([0.42, 0.28, 0.08], LACQUER);
    for (const x of [x0 + 0.9, x1 - 0.9]) {
      tube(
        gold,
        [
          [x - 0.45, 0.9, -0.9],
          [x + 0.45, 0.9, -0.9],
          [x + 0.45, 2.3, -0.9],
          [x - 0.45, 2.3, -0.9],
          [x - 0.45, 0.9, -0.9],
        ],
        0.035,
        6,
      );
      facet(
        k([0.2, 0.17, 0.12]),
        [
          [x - 0.4, 0.95, -0.91],
          [x + 0.4, 0.95, -0.91],
          [x + 0.4, 1.9, -0.91],
          [x + 0.1, 1.6, -0.91],
          [x - 0.4, 2.1, -0.91],
        ],
        [x, 1.4, -2],
      );
    }
  }
};
