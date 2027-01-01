// The shops' signs: shapes and no words. Tubes of light over each front, dead ones grey, and blades hung out over
// the pavement.
import type { Vec3 } from '../../mesh';
import { roundBox, swept, tube } from '../../shape/rounded';
import { rod } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, paint, scale } from '../kit';
import type { Rgb, Site, To } from '../kit';
import { lightUp } from '../wet/signs';
import { TRADES } from './data';
import type { Bay, Trade } from './data';

type P = readonly [number, number];
const arc = (x: number, y: number, r: number, a0: number, a1: number, n = 12, e = 1): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [x + r * Math.cos(a), y + r * e * Math.sin(a)] as const;
  });
const T = Math.PI * 2;

/** Each trade's drawing, strokes in a square from -1 to 1. */
const STROKES: Record<Trade, readonly (readonly P[])[]> = {
  // An apple and its leaf.
  grocer: [
    arc(0, -0.15, 0.68, Math.PI * 0.56, Math.PI * 2.44, 22, 0.95),
    [
      [0, 0.3],
      [0.05, 0.62],
      [0.16, 0.85],
    ],
    arc(0.36, 0.72, 0.24, 0, T, 10, 0.5),
  ],
  // A hanger.
  clothes: [
    [[0, 0.28], [0, 0.45], ...arc(0, 0.62, 0.17, -Math.PI / 2, Math.PI, 9)],
    [
      [0, 0.28],
      [0.95, -0.42],
      [0.86, -0.58],
      [-0.86, -0.58],
      [-0.95, -0.42],
      [0, 0.28],
    ],
  ],
  // A bolt in a ring.
  radio: [
    arc(0, 0, 0.88, 0, T, 24),
    [
      [0.22, 0.66],
      [-0.3, -0.05],
      [0.12, -0.05],
      [-0.18, -0.66],
    ],
  ],
  // A cross.
  chemist: [
    [
      [-0.28, 0.85],
      [0.28, 0.85],
      [0.28, 0.28],
      [0.85, 0.28],
      [0.85, -0.28],
      [0.28, -0.28],
      [0.28, -0.85],
      [-0.28, -0.85],
      [-0.28, -0.28],
      [-0.85, -0.28],
      [-0.85, 0.28],
      [-0.28, 0.28],
      [-0.28, 0.85],
    ],
  ],
  // A loaf.
  bakery: [
    [...arc(0, -0.1, 0.95, 0, Math.PI, 16, 0.72), [-0.85, -0.55], [0.85, -0.55], [0.95, -0.1]],
    [
      [-0.45, 0.02],
      [-0.25, 0.4],
    ],
    [
      [-0.02, 0.05],
      [0.18, 0.44],
    ],
    [
      [0.4, 0.02],
      [0.56, 0.3],
    ],
  ],
  // An open book.
  books: [
    [
      [0, -0.5],
      [0, 0.45],
      ...arc(-0.45, 0.35, 0.45, 0.2, Math.PI - 0.1, 7, 0.45),
      [-0.95, -0.55],
      [-0.5, -0.38],
      [0, -0.5],
    ],
    [
      [0, 0.45],
      ...arc(0.45, 0.35, 0.45, Math.PI - 0.2, 0.1, 7, 0.45),
      [0.95, -0.55],
      [0.5, -0.38],
      [0, -0.5],
    ],
  ],
  // A heeled shoe.
  shoes: [
    [
      [-0.85, 0.6],
      [-0.9, 0.05],
      [-0.8, -0.6],
      [-0.6, -0.6],
      [-0.52, -0.1],
      [0.1, -0.5],
      [0.9, -0.55],
      [0.86, -0.3],
      [0.3, -0.05],
      [-0.25, 0.3],
      [-0.85, 0.6],
    ],
  ],
  // A bowl, its steam, two sticks.
  noodles: [
    [...arc(0, 0, 0.85, Math.PI, T, 14), [-0.85, 0]],
    [
      [-0.25, 0.2],
      [-0.12, 0.42],
      [-0.3, 0.64],
      [-0.16, 0.88],
    ],
    [
      [0.15, 0.2],
      [0.28, 0.42],
      [0.1, 0.64],
      [0.24, 0.88],
    ],
    [
      [0.45, 0.02],
      [0.95, 0.75],
    ],
  ],
  // A glass and its olive.
  bar: [
    [
      [-0.8, 0.75],
      [0.8, 0.75],
      [0, -0.1],
      [-0.8, 0.75],
    ],
    [
      [0, -0.1],
      [0, -0.8],
    ],
    [
      [-0.4, -0.82],
      [0.4, -0.82],
    ],
    arc(0.22, 0.45, 0.14, 0, T, 10),
  ],
  // A reel.
  cinema: [
    arc(0, 0, 0.9, 0, T, 26),
    ...[0, 1, 2, 3, 4].map(i =>
      arc(0.5 * Math.cos((i * T) / 5), 0.5 * Math.sin((i * T) / 5), 0.2, 0, T, 9),
    ),
    arc(0, 0, 0.1, 0, T, 7),
  ],
  // A cut stone.
  jewels: [
    [
      [-0.5, 0.6],
      [0.5, 0.6],
      [0.92, 0.18],
      [0, -0.8],
      [-0.92, 0.18],
      [-0.5, 0.6],
    ],
    [
      [-0.92, 0.18],
      [0.92, 0.18],
    ],
    [
      [-0.36, 0.18],
      [0, -0.8],
      [0.36, 0.18],
      [0, 0.6],
      [-0.36, 0.18],
    ],
  ],
  // Scissors.
  barber: [
    arc(-0.5, -0.58, 0.27, 0, T, 12),
    arc(0.5, -0.58, 0.27, 0, T, 12),
    [
      [-0.36, -0.36],
      [0.5, 0.88],
    ],
    [
      [0.36, -0.36],
      [-0.5, 0.88],
    ],
  ],
};

/** A trade's sign in tubes, its middle at (x, y), `r` half its size, `o` off the wall. */
export const neon = (
  s: Site,
  f: (k: Ink) => Ink,
  trade: Trade,
  x: number,
  y: number,
  r: number,
  o: number,
  /** Its tubes' layer when it is lit (wet/signs.ts), else undefined. */
  layer?: number,
) => {
  const rgb = TRADES[trade].neon;
  const k = f(
    layer === undefined ? paint(s.out, [0.24, 0.24, 0.25], LACQUER) : paint(s.out, rgb, layer),
  );
  for (const stroke of STROKES[trade]) {
    tube(
      k,
      stroke.map(([a, b]): Vec3 => [x + a * r, y + b * r, o]),
      r * (r > 0.5 ? 0.045 : 0.07),
      5,
    );
  }
};

/** Over a front: its drawing between two rows of tubes, one of them often gone. */
export const icon = (
  s: Site,
  f: (k: Ink) => Ink,
  b: Bay,
  x: number,
  y: number,
  o: number,
  seed: number,
) => {
  const lit = !!b.sign;
  const w = (b.b - b.a) / 2 - 0.3;
  const layer = lit
    ? lightUp(s.signs, [x, y, o + 0.1], TRADES[b.trade].neon, w / 2, f(paint(s.out, [0, 0, 0])).to)
    : undefined;
  neon(s, f, b.trade, x, y, 0.23, o + 0.03, layer);
  const rgb: Rgb = lit ? scale(TRADES[b.trade].neon, 0.8) : [0.2, 0.2, 0.21];
  const k = f(paint(s.out, rgb, layer ?? LACQUER));
  const dead = f(paint(s.out, [0.14, 0.14, 0.15], LACQUER));
  for (const e of [-1, 1]) {
    for (const [i, h] of [-0.13, 0, 0.13].entries()) {
      // A row ends short: broken by a stone.
      const gone = (seed * 7 + i * 3 + e) % 4 === 0;
      const end = gone ? 0.35 + 0.3 * ((seed * 13) % 5) * 0.2 : 1;
      rod(k, [x + e * 0.42, y + h, o], [x + e * (0.42 + (w - 0.42) * end), y + h, o], 0.014, 5);
      if (gone) {
        rod(
          dead,
          [x + e * (0.42 + (w - 0.42) * end), y + h, o],
          [x + e * w, y + h - 0.1, o],
          0.01,
          4,
        );
      }
    }
  }
};

/** A blade sign hung out over the pavement on two arms: a rounded case, its drawing on both faces, its rim lit. */
export const blade = (
  s: Site,
  to: To,
  at: number,
  y: number,
  trade: Trade,
  lit: boolean,
  big = 1,
) => {
  const f = (k: Ink): Ink => ({ ...k, to });
  const [half, tall, out] = [0.09, 0.62 * big, 0.18];
  const wide = 0.95 * big;
  // The case: a rounded plate standing out of the wall, drawn flat in (out, up) and given its thickness along the front.
  const plan = roundBox(out, out + wide, y - tall, y + tall, 0.16, 4);
  const shell = f(paint(s.out, scale(TRADES[trade].wood, 0.9), LACQUER));
  const turn: To = ([o, t, h]) => to([at + t, h, o]);
  swept(
    { ...shell, to: turn },
    plan,
    [
      [-0.05, -half],
      [0, -half + 0.05],
      [0, half - 0.05],
      [-0.05, half],
    ],
    true,
  );
  swept(
    { ...shell, to: ([o, t, h]) => to([at - t, h, o]) },
    plan,
    [
      [-0.05, half - 0.001],
      [-0.05, half],
    ],
    true,
  );
  const layer = lit
    ? lightUp(s.signs, [at, y, out + wide / 2], TRADES[trade].neon, 0.5 * big, to)
    : LACQUER;
  const glow = paint(s.out, lit ? TRADES[trade].neon : [0.2, 0.2, 0.2], layer);
  for (const e of [-1, 1]) {
    tube(
      { ...glow, to: turn },
      plan.map(([o, h, no, nh]): Vec3 => [o - no * 0.09, e * (half + 0.012), h - nh * 0.09]),
      0.016,
      5,
    );
    const r = 0.36 * big;
    for (const stroke of STROKES[trade]) {
      tube(
        { ...glow, to: turn },
        stroke.map(([a, b]): Vec3 => [out + wide / 2 + a * r, e * (half + 0.03), y + b * r]),
        0.02 * big,
        5,
      );
    }
  }
  const arm = f(paint(s.out, [0.16, 0.16, 0.17], CHROME));
  for (const h of [-0.4, 0.4]) {
    rod(arm, [at, y + h * tall, 0], [at, y + h * tall, out + 0.05], 0.03, 6);
  }
};
