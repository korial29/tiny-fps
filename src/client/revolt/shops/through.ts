// The clothes shop one runs through from the avenue to the square (shared/revolt/data.ts SHOP): two smashed
// fronts, its floor of boards, its rails of clothes, its mirrors, its lamps; what stops a body are its boxes.
import { FITTINGS, SHOP } from '../../../shared/revolt/data';
import { BLADES, DUMMIES } from '../../../shared/revolt/solids';
import { TEX } from '../../../shared/types';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, laid, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint, pose, within } from '../kit';
import type { Dice, Rgb, Site } from '../kit';
import { THROUGH, TRADES } from './data';
import { frontOf } from './frame';
import { worn } from './front';
import { blade, neon } from './signs';
import { lightUp } from '../wet/signs';
import { carton, cloth, glass, mannequin } from './stuff';

const CLOTHS: readonly Rgb[] = [
  [0.38, 0.05, 0.07],
  [0.07, 0.12, 0.3],
  [0.42, 0.37, 0.26],
  [0.06, 0.22, 0.18],
  [0.4, 0.22, 0.05],
  [0.11, 0.1, 0.12],
  [0.32, 0.14, 0.3],
];

/** A coat or a dress on its hanger, seen edge on along a rail. */
const garment = (s: Site, x: number, y: number, z: number, d: Dice) => {
  const k = paint(s.out, worn(CLOTHS[Math.floor(d(0, CLOTHS.length))], 4));
  const [long, lean] = [d(0.55, 0.95), d(-0.08, 0.08)];
  sheet(k, 10, 4, (i, j) => {
    const a = (2 * Math.PI * i) / 10;
    const t = j / 4;
    const w = 0.06 + 0.17 * Math.min(1, t * 3) + 0.03 * t;
    return [
      x + lean * t + (0.022 + 0.035 * t) * Math.sin(a) + 0.012 * Math.sin(a * 3 + x * 9),
      y - 0.05 - long * t,
      z + w * Math.cos(a),
    ];
  });
  tube(
    paint(s.out, [0.2, 0.2, 0.2], CHROME),
    [
      [x, y - 0.06, z],
      [x, y, z],
      [x + 0.02, y + 0.03, z],
      [x, y + 0.045, z],
    ],
    0.005,
    4,
  );
};

/** A rail over a low platform, its clothes half gone, one end fallen in some. */
const rail = (s: Site, [x0, x1, , y1, z0, z1]: readonly number[], d: Dice) => {
  const z = (z0 + z1) / 2;
  const steel = paint(s.out, [0.35, 0.35, 0.37], CHROME);
  block(paint(s.out, worn([0.2, 0.13, 0.07], 6), LACQUER), [x0, 0, z0], [x1, 0.3, z1], 0.08);
  for (const x of [x0 + 0.03, x1 - 0.03]) {
    tube(
      steel,
      [
        [x, 0.3, z],
        [x, y1 - 0.06, z],
        [x + (x < (x0 + x1) / 2 ? 0.06 : -0.06), y1, z],
      ],
      0.022,
      7,
    );
  }
  rod(steel, [x0 + 0.15, y1, z], [x1 - 0.15, y1, z], 0.02, 7);
  for (let x = x0 + 0.12; x < x1 - 0.1; x += d(0.07, 0.26)) {
    garment(s, x, y1, z, d);
  }
  for (let i = 0; i < 4; i++) {
    const at = pose([d(x0 + 0.2, x1 - 0.2), 0.3, z], d(0, 6));
    const k: Ink = { ...paint(s.out, CLOTHS[Math.floor(d(0, CLOTHS.length))]), to: at };
    block(k, [-0.16, 0, -0.12], [0.16, 0.08, 0.12], 0.035);
  }
};

const front = (s: Site, e: 1 | -1) => {
  const { t, top, sill, head, door, windows, z0, z1 } = SHOP;
  const to = frontOf({ box: THROUGH.box, face: [0, e], bays: [] });
  const f = (k: Ink): Ink => ({ ...k, to });
  const { wood, neon: hue } = TRADES[THROUGH.trade];
  const joinery = f(paint(s.out, worn(wood, 12 + e), LACQUER));
  const stone = f(s.of(ARCH.PODIUM, 'hall', 0.85));
  const wall = f(s.of(ARCH.WALL, 'west', 0.95));
  const ends = [z0, ...windows[0], ...door, ...windows[1], z1];
  // The piers between the openings, turned; the sills, the head over them all.
  for (const i of [0, 2, 4, 6]) {
    block(
      { ...stone },
      [ends[i] - (i ? 0.02 : 0), 0, -t],
      [ends[i + 1] + (i < 6 ? 0.02 : 0), head, 0],
      0.1,
      0.02,
      3,
    );
  }
  for (const [a, b] of windows) {
    block(stone, [a, 0, -t], [b, sill, 0], 0.03);
    slab(joinery, [a, sill - 0.05, -t + 0.02], [b, sill, 0.05], 0.02);
    // Glass left in the corners.
    const k = f(paint(s.out, [0.12, 0.16, 0.17], LACQUER));
    const d = dice(a * 3 + e);
    for (let z = a; z < b - 0.1; z += 0.17) {
      for (const [y, w] of [
        [sill, 1],
        [head, -1],
      ]) {
        const tip: Vec3 = [z + d(0, 0.17), y + w * d(0.06, 0.36), -0.2];
        for (const o of [-9, 9]) {
          facet(k, [[z, y, -0.2], [z + 0.17, y, -0.2], tip], [z, y, o]);
        }
      }
    }
  }
  slab(wall, [z0, head, -t], [z1, top - 0.44, 0], 0.03);
  slab(joinery, [z0 + 0.4, head - 0.02, -0.1], [z1 - 0.4, head + 0.62, 0.12], 0.05);
  slab(stone, [z0 + 0.3, head + 0.62, -0.1], [z1 - 0.3, head + 0.76, 0.24], 0.05);
  const mid = (door[0] + door[1]) / 2;
  const layer = lightUp(s.signs, [mid, head + 0.3, 0.25], hue, 1.2, to);
  neon(s, f, THROUGH.trade, mid, head + 0.3, 0.26, 0.16, e < 0 ? layer : undefined);
  const line = f(paint(s.out, [hue[0] * 0.8, hue[1] * 0.8, hue[2] * 0.8], layer));
  for (const [a, b] of [
    [z0 + 0.6, door[0] + 0.5],
    [door[1] - 0.4, z1 - 0.9],
  ]) {
    rod(line, [a, head + 0.3, 0.15], [b, head + 0.3, 0.15], 0.018, 5);
  }
  // A leaf of its door torn off, flat on the pavement where it fell.
  const leaf = f(paint(s.out, worn(wood, 15), LACQUER));
  tube(
    leaf,
    [
      [door[1] + 0.06, 0.06, 0.06],
      [door[1] + 0.3, 2.2, 0.08],
      [door[1] - 0.45, 2.3, 0.1],
      [door[1] - 0.7, 0.16, 0.08],
      [door[1] + 0.06, 0.06, 0.06],
    ].map(([a, b, c]): Vec3 => [a - 0.5, c, 0.25 + b]),
    0.045,
    6,
  );
};

export const through = (s: Site) => {
  const { x0, x1, z0, z1, t, ceil } = SHOP;
  front(s, 1);
  front(s, -1);
  // BLADES' last two: one over each of its fronts.
  for (const [i, e] of [-1, 1].entries()) {
    const [, at, y, big] = BLADES[BLADES.length - 2 + i];
    const to = frontOf({ box: THROUGH.box, face: [0, e as 1 | -1], bays: [] });
    blade(s, to, at, y, 'clothes', e < 0, big);
  }
  const d = dice(501);
  // Its floor, its walls papered, its ceiling.
  const [a, b] = [x0 + t, x1 - t];
  for (let x = a; x < b - 0.1; x += 1.53) {
    laid(
      s.of(TEX.WOOD, 'plank', 0.8),
      [
        [x, z0 + t],
        [x + 1.53, z0 + t],
        [x + 1.53, z1 - t],
        [x, z1 - t],
      ],
      0.008,
    );
  }
  const paper = paint(s.out, worn([0.3, 0.23, 0.2], 3));
  const wain = paint(s.out, worn([0.13, 0.075, 0.05], 5), LACQUER);
  for (const [z, e] of [
    [z0 + t, 1],
    [z1 - t, -1],
  ]) {
    for (let x = a; x < b - 0.1; x += 1.02) {
      facet(
        paper,
        [
          [x, 1, z],
          [x + 1.02, 1, z],
          [x + 1.02, ceil, z],
          [x, ceil, z],
        ],
        [x, 2, z - e],
      );
    }
    slab(wain, [a, 0, Math.min(z, z + e * 0.03)], [b, 1, Math.max(z, z + e * 0.03)], 0.01);
    slab(wain, [a, 0.98, Math.min(z, z + e * 0.07)], [b, 1.05, Math.max(z, z + e * 0.07)], 0.02);
    // Mirrors in round frames, cracked.
    for (const x of [-21.4, -16.4]) {
      const at = (i: number, r: number): Vec3 => {
        const q = (i * Math.PI) / 12;
        return [x + 0.48 * r * Math.cos(q), 1.95 + 0.72 * r * Math.sin(q), z + e * 0.03];
      };
      facet(
        paint(s.out, [0.2, 0.22, 0.25], CHROME),
        Array.from({ length: 24 }, (_, i) => at(i, 1)),
        [x, 2, z - e],
      );
      tube(
        paint(s.out, [0.42, 0.28, 0.08], LACQUER),
        Array.from({ length: 25 }, (_, i) => at(i, 1.03)),
        0.035,
        6,
      );
      const crack = paint(s.out, [0.02, 0.02, 0.02]);
      for (let i = 0; i < 6; i++) {
        const p = at(i * 4 + 1, 0.95);
        rod(crack, [x + 0.1, 2.1, z + e * 0.034], [p[0], p[1], z + e * 0.034], 0.005, 3);
      }
    }
  }
  const roofing = paint(s.out, [0.13, 0.12, 0.11]);
  laidDown(roofing, a, b, z0 + t, z1 - t, ceil - 0.004);
  // Pendant lamps: two still burning.
  for (const [x, z, on] of [
    [-22.2, -3, 1],
    [-18.6, -3.2, 0],
    [-15, -2.8, 1],
  ] as const) {
    rod(paint(s.out, [0.02, 0.02, 0.02]), [x, ceil, z], [x, 2.75, z], 0.01, 4);
    const shade = paint(s.out, [0.32, 0.22, 0.08], LACQUER);
    for (const flip of [true, false]) {
      sheet(
        shade,
        14,
        4,
        (i, j) => {
          const q = (2 * Math.PI * i) / 14;
          const r = 0.05 + 0.2 * Math.sin((j * Math.PI) / 8);
          return [x + r * Math.cos(q), 2.76 - 0.05 * j, z + r * Math.sin(q)];
        },
        { flip },
      );
    }
    block(
      paint(s.out, on ? [2, 1.5, 0.8] : [0.3, 0.3, 0.28], on ? LIGHT : LACQUER),
      [x - 0.07, 2.52, z - 0.07],
      [x + 0.07, 2.64, z + 0.07],
      0.068,
    );
  }
  const [r1, r2, r3, counter] = FITTINGS;
  [r1, r2, r3].forEach(r => rail(s, r, d));
  const [c0, c1, , cy, k0, k1] = counter;
  block(
    paint(s.out, worn([0.16, 0.09, 0.05], 9), LACQUER),
    [c0, 0, k0],
    [c1, cy - 0.05, k1],
    0.16,
    0.02,
    4,
  );
  block(
    s.of(ARCH.PODIUM, 'hall', 0.9),
    [c0 - 0.03, cy - 0.05, k0 - 0.03],
    [c1 + 0.03, cy, k1 + 0.03],
    0.18,
    0.02,
    4,
  );
  const till = paint(s.out, [0.13, 0.13, 0.14], LACQUER);
  block(till, [-18.2, cy, 0], [-17.7, cy + 0.26, 0.4], 0.05);
  slab(till, [-18.16, cy + 0.02, -0.28], [-17.74, cy + 0.09, 0.05], 0.015);
  // On the floor: clothes, boxes, glass, two figures, one down.
  for (let i = 0; i < 12; i++) {
    cloth(s, [d(a + 0.6, b - 0.6), 0.01, d(-4.6, -1.5)], CLOTHS[i % CLOTHS.length], d);
  }
  const plaster = paint(s.out, [0.44, 0.38, 0.32], LACQUER);
  DUMMIES.forEach(([x, z, yaw, arm], i) => mannequin(plaster, pose([x, 0, z], yaw), arm, i === 0));
  mannequin(
    plaster,
    within(pose([-19.9, 0.13, -4.9], 1.1), ([x, y, z]) => [x, z, y]),
    0,
    true,
  );
  carton(s, pose([-14.2, 0.01, -1], 0.5), 0.26, 0.34, 0.2, d);
  carton(s, pose([-23.7, 0.01, -5.9], 1.2), 0.22, 0.26, 0.28, d);
  glass(s, [x0 - 1.1, z0 + 0.6], [x0 + 1, z1 - 0.6], 70, 91);
  glass(s, [x1 - 1, z0 + 0.6], [x1 + 1, z1 - 0.6], 60, 92);
};

/** A ceiling, in strips. */
const laidDown = (k: Ink, a: number, b: number, c: number, e: number, y: number) =>
  facet(
    k,
    [
      [a, y, c],
      [b, y, c],
      [b, y, e],
      [a, y, e],
    ],
    [a, y + 9, c],
  );
